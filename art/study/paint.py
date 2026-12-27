"""Turns renders into the pictures of the three looks.

python3.13 art/study/paint.py <cache> <out> [name or pattern...]      (the Python that comes with Blender)

With --plain at the end, only the first set is made again.

Two sets come out of one render:
  plain/  the light of every source as it is, and a drawing (lines, strokes, accent) for charcoal
  oil/    the same light, laid on with brush strokes, and the relief of the paint

Every pass of a picture gets the same strokes in the same places. Only the colour of the paint
differs, so the candles can still flicker on their own in a painted picture.
"""

import concurrent.futures
import fnmatch
import json
import pathlib
import subprocess
import sys
import tempfile

import numpy as np

from jobs import CHANGES

PASSES = {"now": ["still", "a", "a2", "b", "b2", "fire"], "before": ["still", "a"], "later": ["still"]}
# How bright a picture is made, like the exposure of a camera.
GAIN = {
    "now": {"room": 1.5, "door": 2.6, "cabinet": 2.8, "clock": 2.6},
    "before": {"room": 0.8, "door": 0.8, "cabinet": 0.8, "clock": 1.1},
    "later": {"room": 0.95, "door": 0.95, "cabinet": 0.85, "clock": 1.5},
}
TYPICAL = {"still": 1, "a": 0.5, "a2": 0.5, "b": 0.5, "b2": 0.5, "fire": 1}


# Small image tools


def blur(x, sigma):
    """Three box blurs are as good as a Gaussian, and fast at any size."""
    if sigma < 0.3:
        return x
    r = max(1, int(round((np.sqrt(4 * sigma * sigma + 1) - 1) / 2)))
    for _ in range(3):
        for axis in (0, 1):
            pad = [(0, 0)] * x.ndim
            pad[axis] = (r + 1, r)
            c = np.cumsum(np.pad(x, pad, mode="edge"), axis=axis, dtype=np.float64)
            n = x.shape[axis]
            hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
            lo = np.take(c, np.arange(0, n), axis=axis)
            x = ((hi - lo) / (2 * r + 1)).astype(np.float32)
    return x


def around(x, r, pick):
    """The largest or smallest value within r pixels to each side."""
    for axis in (0, 1):
        pad = [(0, 0)] * x.ndim
        pad[axis] = (r, r)
        windows = np.lib.stride_tricks.sliding_window_view(np.pad(x, pad, mode="edge"), 2 * r + 1, axis=axis)
        x = pick(windows, axis=-1)
    return x


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grey(x):
    return x @ np.array([0.2126, 0.7152, 0.0722], np.float32)


def film(x):
    return np.clip((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0, 1) ** (1 / 2.2)


def encode(x):
    """Light of any strength into 0-1. The shader turns it back."""
    x = np.maximum(x, 0)
    return np.sqrt(x / (1 + x))


def field(h, w, scale, seed):
    """Smooth random numbers, about -1 to 1, that do not depend on where the picture is cut."""
    rng = np.random.default_rng(seed)
    small = rng.standard_normal((1080 // scale + 4, 1920 // scale + 4)).astype(np.float32)
    y, x = np.arange(h) / scale, np.arange(w) / scale
    y0, x0 = y.astype(int), x.astype(int)
    fy, fx = [(f * f * (3 - 2 * f)).astype(np.float32) for f in (y - y0, x - x0)]
    fy = fy[:, None]
    top = small[y0][:, x0] * (1 - fx) + small[y0][:, x0 + 1] * fx
    low = small[y0 + 1][:, x0] * (1 - fx) + small[y0 + 1][:, x0 + 1] * fx
    return top * (1 - fy) + low * fy


# Paint


def brush(rng, length=128, width=48):
    """The mark of a hog-hair brush: ridges along it, dry at the end, ragged at the sides."""
    v = np.linspace(-1, 1, width)[:, None]
    u = np.linspace(0, 1, length)[None, :]
    hairs = blur(rng.standard_normal((width, 1)).astype(np.float32), 0.8)
    hairs = hairs / (np.abs(hairs).max() + 1e-6)
    streak = blur(rng.standard_normal((width, length)).astype(np.float32), 1.0)
    streak = np.cumsum(streak, axis=1)
    streak = (streak - streak.mean()) / (streak.std() + 1e-6)
    height = 0.55 + 0.3 * hairs + 0.07 * streak
    load = 1 - smooth(u, 0.55, 1.0) * 0.75
    rim = 1 - np.abs(v + 0.05 * np.sin(u * 7 + rng.uniform(0, 6))) ** 5
    start = smooth(u, 0.0, 0.05)
    cover = rim * start * (load + 0.35 * hairs)
    # Paint is pushed to the sides and to the end of a stroke.
    ridge = 0.35 * smooth(np.abs(v), 0.62, 0.9) + 0.3 * smooth(u, 0.0, 0.06) * (1 - smooth(u, 0.06, 0.16))
    return (cover > 0.32), (height + ridge).astype(np.float32)


BRUSHES = None
LAYERS = [
    # half width, length / width, step / width, how much detail there must be
    (30.0, 3.4, 0.62, 0.0),
    (15.0, 3.6, 0.6, 0.010),
    (7.5, 3.8, 0.62, 0.016),
    (3.8, 3.8, 0.66, 0.024),
    (1.9, 4.0, 0.72, 0.036),
]


def strokes(guide, box):
    """Decides where every stroke goes. Returns a map of stroke numbers and the relief, at twice the size."""
    global BRUSHES
    if BRUSHES is None:
        BRUSHES = [brush(np.random.default_rng(100 + i)) for i in range(12)]
    x0, y0, x1, y1 = box
    h, w = y1 - y0, x1 - x0
    ids = np.zeros((h * 2, w * 2), np.int32)
    relief = np.zeros((h * 2, w * 2), np.float32)
    gy, gx = np.gradient(blur(guide, 1.2))
    centres, sizes = [], []
    drift = field(*guide.shape, 150, 7) * 1.1 + 0.75
    before = blur(guide, 40)
    for n, (r, stretch, step, need) in enumerate(LAYERS):
        s = max(r * 0.55, 1.5)
        jxx, jyy, jxy = blur(gx * gx, s), blur(gy * gy, s), blur(gx * gy, s)
        angle = 0.5 * np.arctan2(2 * jxy, jxx - jyy) + np.pi / 2
        strength = np.sqrt((jxx - jyy) ** 2 + 4 * jxy**2) / (jxx + jyy + 2e-6)
        sure = strength * smooth(np.sqrt(jxx + jyy), 0.0007, 0.004)
        # Where the picture says nothing, the hand follows its own habit.
        c = np.cos(2 * angle) * sure + np.cos(2 * drift) * (1 - sure) * 0.5
        d = np.sin(2 * angle) * sure + np.sin(2 * drift) * (1 - sure) * 0.5
        angle = 0.5 * np.arctan2(d, c)
        now = blur(guide, r * 0.45)
        detail = blur(np.abs(guide - before), r * 0.6) if n else None
        before = now
        pitch = r * 2 * step
        rows, columns = int(1080 / pitch) + 3, int(1920 / pitch) + 3
        rng = np.random.default_rng(1000 + n)
        jitter = rng.uniform(-0.5, 0.5, (rows, columns, 2))
        chance, pick, turn, long = [rng.random((rows, columns)) for _ in range(4)]
        order = rng.permutation(rows * columns)
        cy = (np.arange(rows)[:, None] + jitter[..., 0]) * pitch
        cx = (np.arange(columns)[None, :] + jitter[..., 1]) * pitch
        reach = r * stretch * 1.3
        iy, ix = np.clip(cy.astype(int), 0, 1079), np.clip(cx.astype(int), 0, 1919)
        ok = (cy > y0 - reach) & (cy < y1 + reach) & (cx > x0 - reach) & (cx < x1 + reach) & (cy < 1080 + r) & (cx < 1920 + r)
        if detail is not None:
            ok &= detail[iy, ix] > need * (0.6 + 0.8 * chance)
        ok = ok.ravel()[order]
        for k in order[ok]:
            i, j = divmod(int(k), columns)
            py, px = iy[i, j], ix[i, j]
            a = angle[py, px] + (turn[i, j] - 0.5) * (0.5 - 0.38 * sure[py, px])
            half = r * stretch * (0.55 + 0.45 * sure[py, px]) * (0.75 + 0.5 * long[i, j])
            cover, height = BRUSHES[int(pick[i, j] * 12)]
            co, si = np.cos(a), np.sin(a)
            ex, ey = abs(co) * half + abs(si) * r, abs(si) * half + abs(co) * r
            ax, bx = max(int((cx[i, j] - ex - x0) * 2), 0), min(int((cx[i, j] + ex - x0) * 2) + 2, w * 2)
            ay, by = max(int((cy[i, j] - ey - y0) * 2), 0), min(int((cy[i, j] + ey - y0) * 2) + 2, h * 2)
            if ax >= bx or ay >= by:
                continue
            qx = (np.arange(ax, bx) + 0.5) / 2 + x0 - cx[i, j]
            qy = ((np.arange(ay, by) + 0.5) / 2 + y0 - cy[i, j])[:, None]
            u = qx * co + qy * si
            v = -qx * si + qy * co + (u * u) * (0.35 * (long[i, j] - 0.5) / half)
            iu = ((u / half + 1) * 63.9).astype(np.int32)
            iv = ((v / r + 1) * 23.9).astype(np.int32)
            inside = (iu >= 0) & (iu < 128) & (iv >= 0) & (iv < 48)
            iu[~inside] = 0
            iv[~inside] = 0
            inside &= cover[iv, iu]
            centres.append((py, px))
            ids[ay:by, ax:bx][inside] = len(centres)
            # Thin strokes lie on top of what is there, and leave less paint.
            under = relief[ay:by, ax:bx]
            under[inside] = under[inside] * 0.35 + height[iv, iu][inside] * (0.35 + 0.65 * min(r / 15, 1))
        sizes += [r] * (len(centres) - len(sizes))
    return ids, relief, np.array(centres, np.int32), np.array(sizes, np.float32)


def half_size(x):
    return (x[0::2, 0::2] + x[1::2, 0::2] + x[0::2, 1::2] + x[1::2, 1::2]) / 4


def paint(passes, guide, box, marks):
    ids, relief, centres, sizes = strokes(guide, box)
    x0, y0, x1, y1 = box
    rng_index = (centres[:, 0] * 7919 + centres[:, 1] * 104729) % 65536
    table = np.random.default_rng(5).normal(0, 1, (65536, 3)).astype(np.float32)
    # Paint is never mixed quite the same twice.
    hand = table[rng_index]
    mix = 1 + 0.05 * hand[:, :1] + 0.022 * hand
    out = []
    levels = sorted(set(sizes))
    # Small things that matter, like the hands of a clock, are drawn in with the finest brush.
    fine = blur(np.abs(guide - blur(guide, 2.2)), 1.4)[y0:y1, x0:x1, None]
    truth = 0.16 + 0.62 * smooth(fine, 0.022, 0.07)
    # So are writing, marks and keys, even where they are hard to see.
    truth = np.maximum(truth, 0.92 * smooth(blur(marks, 1.6), 0.08, 0.3)[..., None])
    for x in passes:
        colours = np.zeros((len(centres) + 1, 3), np.float32)
        for r in levels:
            chosen = sizes == r
            soft = blur(x, r * 0.42)
            colours[1:][chosen] = soft[centres[chosen, 0], centres[chosen, 1]]
        colours[1:] *= mix
        laid = encode(colours)[ids]
        # Where no brush has been, the thin first wash shows.
        bare = ids == 0
        wash = encode(blur(x, 9))[y0:y1, x0:x1].repeat(2, 0).repeat(2, 1)
        laid[bare] = wash[bare]
        laid = half_size(laid)
        exact = encode(x[y0:y1, x0:x1])
        # A stroke may be loose, but not lighter or darker than everything near it. That would be a stain.
        laid = np.clip(laid, around(exact, 6, np.min) - 0.03, around(exact, 6, np.max) + 0.03)
        out.append(laid * (1 - truth) + exact * truth)
    # The light falls on the ridges of the paint from the upper left.
    soft = blur(relief, 0.7)
    dy, dx = np.gradient(soft)
    shade = half_size(-(dx * 0.7 + dy * 0.9))
    return out, np.clip(0.5 + shade * 1.5, 0, 1)


# Drawing


def accents(z):
    """Rust, red lead and embers: what keeps its colour in a drawing."""
    return blur((z["accent"].astype(np.float32)[..., 0] > 0.5).astype(np.float32), 0.8)


def signs(z):
    """Writing, masons' marks and keys: thin things in another colour than what they are on."""
    colour = grey(z["colour"].astype(np.float32))
    marks = np.abs(np.log2((colour + 0.012) / (blur(colour, 5) + 0.012)))
    marks = blur(smooth(marks, 0.55, 1.1), 0.5)
    # A hedge or a rug is full of them. That is a pattern, not a sign.
    return marks * (1 - smooth(blur(marks, 9), 0.3, 0.5))


def drawing(z, light, box):
    """Red: ink lines, and above two thirds signs. Green: the direction of the strokes. Blue: what keeps its colour."""
    h, w = light.shape
    normal = z["normal"].astype(np.float32)
    depth = z["depth"].astype(np.float32)[..., 0]
    colour = grey(z["colour"].astype(np.float32))
    depth = np.minimum(depth, 30)
    shifted = lambda x, dy, dx: np.roll(np.roll(x, dy, 0), dx, 1)
    shade = blur(np.sqrt(np.maximum(colour, 0)), 0.6)
    line = np.zeros((h, w), np.float32)
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        fold = 1 - np.clip((normal * shifted(normal, dy, dx)).sum(-1), -1, 1)
        step = np.abs(shifted(depth, dy, dx) + shifted(depth, -dy, -dx) - 2 * depth) / depth
        edge = np.maximum(smooth(fold, 0.12, 0.55) * 0.75, smooth(step, 0.012, 0.05))
        tone = np.abs(shade - shifted(shade, dy, dx))
        line = np.maximum(line, np.maximum(edge, smooth(tone, 0.07, 0.22) * 0.8))
    line[0], line[-1], line[:, 0], line[:, -1] = 0, 0, 0, 0
    # Nobody draws every hair of a rug. Where lines crowd together, only a few are left.
    line *= 1 - 0.75 * smooth(blur(line, 7), 0.26, 0.5)
    # Drawn twice by a hand that is not quite steady, harder in some places than in others.
    yy, xx = np.mgrid[0:h, 0:w]
    full = lambda s, seed: field(1080, 1920, s, seed)[box[1] : box[3], box[0] : box[2]]
    drawn = np.zeros_like(line)
    for seed, force, amount in ((11, 1.0, 1.1), (23, 0.55, 2.6)):
        sy = np.clip(yy + np.round(full(70, seed) * amount + full(16, seed + 1) * 0.5).astype(int), 0, h - 1)
        sx = np.clip(xx + np.round(full(70, seed + 2) * amount + full(16, seed + 3) * 0.5).astype(int), 0, w - 1)
        press = np.clip(0.72 + 0.4 * full(48, seed + 4), 0.15, 1.1)
        drawn = np.maximum(drawn, blur(line[sy, sx], 0.55) * 1.6 * press * force)
    # Signs are clues. They are drawn with a steady hand, and the upper third of the scale is theirs,
    # so that the look can tell them from outlines and always make them stand out.
    drawn = np.maximum(np.clip(drawn, 0, 1) * 0.66, signs(z))
    # Strokes follow the way each surface faces. Only their direction is stored, as an angle from -1
    # to 3.5. The look draws the strokes themselves.
    face = blur(normal, 1.5)
    facing = 1.0 + 1.15 * face[..., 0] + 0.75 * face[..., 2] + 0.35 * face[..., 1] + full(260, 31) * 0.1
    stroke = np.clip((facing + 1) / 4.5, 0, 1).astype(np.float32)
    accent = accents(z)
    return np.stack([np.clip(drawn, 0, 1), stroke, np.clip(accent, 0, 1)], -1)


# Files


def write(rows, alpha, file, quality):
    """All passes of a picture below each other in one file."""
    file.parent.mkdir(parents=True, exist_ok=True)
    picture = np.concatenate([r if r.ndim == 3 else np.repeat(r[..., None], 3, -1) for r in rows], 0)
    rng = np.random.default_rng(3)
    picture = np.clip(picture * 255 + rng.uniform(0, 1, picture.shape[:2])[..., None], 0, 255).astype(np.uint8)
    kind, channels = "RGB", 3
    if alpha is not None:
        a = np.clip(np.concatenate([alpha] * len(rows), 0) * 255 + 0.5, 0, 255).astype(np.uint8)
        picture, kind, channels = np.concatenate([picture, a[..., None]], -1), "RGB_ALPHA", 4
    with tempfile.NamedTemporaryFile(suffix=".pam") as f:
        f.write(f"P7\nWIDTH {picture.shape[1]}\nHEIGHT {picture.shape[0]}\nDEPTH {channels}\nMAXVAL 255\nTUPLTYPE {kind}\nENDHDR\n".encode())
        f.write(np.ascontiguousarray(picture).tobytes())
        f.flush()
        subprocess.run(["cwebp", "-quiet", "-q", str(quality), "-m", "4", "-sharp_yuv", "-alpha_q", "80", f.name, "-o", str(file)], check=True)
    return file.stat().st_size


def nearness(z, file):
    """How near everything is, small and soft. The game moves near things more when the mouse moves."""
    depth = np.maximum(np.nan_to_num(z["depth"].astype(np.float32)[..., 0], posinf=100), 0.3)
    near = np.minimum(1.3 / depth, 1)[2::4, 2::4]
    # A little wider than the things themselves, so that their outlines move with them.
    near = blur(around(near, 2, np.max), 1.5)
    file.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".pgm") as f:
        f.write(f"P5\n{near.shape[1]} {near.shape[0]}\n255\n".encode())
        f.write((near * 255 + 0.5).astype(np.uint8).tobytes())
        f.flush()
        subprocess.run(["cwebp", "-quiet", "-q", "90", f.name, "-o", str(file)], check=True)


def load(cache, job):
    with np.load(cache / f"{job['name']}.npz") as z:
        return {k: z[k] for k in z}


def fitted(part, base, box):
    """Blender may round a cut-out one pixel wider. Finds the place where it matches the whole picture."""
    x0, y0, x1, y1 = box
    h, w = y1 - y0, x1 - x0
    real = part["depth"].shape[:2]
    if real == (h, w):
        return part
    if real[0] < h or real[1] < w:
        raise ValueError(f"Too small: {real} for {(h, w)}")
    whole = np.minimum(base["colour"][y0:y1, x0:x1].astype(np.float32), 1)
    places = [(dy, dx) for dy in range(real[0] - h + 1) for dx in range(real[1] - w + 1)]
    off = lambda p: np.abs(np.minimum(part["colour"][p[0] : p[0] + h, p[1] : p[1] + w].astype(np.float32), 1) - whole).mean()
    dy, dx = min(places, key=off)
    return {k: v[dy : dy + h, dx : dx + w] for k, v in part.items()}


def light(z, job):
    gain = GAIN[job["time"]][job["view"]]
    names = PASSES[job["time"]]
    # A lamp seen in the brass is far brighter than any paint.
    return [np.minimum(np.nan_to_num(z[n].astype(np.float32)) * gain, 40) for n in names]


def guide_of(passes, time):
    weights = [TYPICAL[n] if time == "now" else 1 for n in PASSES[time]]
    total = sum(p * w for p, w in zip(passes, weights))
    # The floor of the darkness is lifted, or nothing would be painted in it.
    return grey(film(total * 1.4 + 0.004))


def frame_alpha(h, w, box, edge=26):
    """Soft at the sides that lie inside the picture."""
    x0, y0, x1, y1 = box
    ramp = lambda n, low, high: np.minimum(np.where(low, np.arange(n) / edge, 1), np.where(high, np.arange(n)[::-1] / edge, 1)).clip(0, 1)
    a = np.outer(ramp(h, y0 > 0, y1 < 1080), ramp(w, x0 > 0, x1 < 1920))
    return (a * a * (3 - 2 * a)).astype(np.float32)


def changed(a, b, edge, low=0.012, high=0.035):
    """Where two pictures differ. Only that part is stored and drawn."""
    d = np.zeros(a[0].shape[:2], np.float32)
    for p, q in zip(a, b):
        d = np.maximum(d, np.abs(blur(p, 1.0) - blur(q, 1.0)).max(-1) if p.ndim == 3 else 0)
    mask = smooth(blur(smooth(d, low, high), 2.5), 0.06, 0.35)
    return blur(np.maximum(mask, smooth(blur(mask, 6), 0.1, 0.5)), 1.5) * edge


def make(cache, out, job, plain_only=False):
    time = job["time"]
    base = load(cache, {**job, "name": f"{job['view']}-{time}"})
    base_light = light(base, job)
    whole = [0, 0, 1920, 1080]
    result = {"name": job["name"], "sizes": {}}
    if "part" not in job:
        rows = [encode(p) for p in base_light]
        extra = drawing(base, rows[0][..., 0], whole)
        nearness(base, out / "near" / f"{job['name']}.webp")
        day = []
        if (job["view"], time) == ("room", "now"):
            with np.load(cache / "room-now-day.npz") as z:
                glow = np.minimum(np.nan_to_num(z["day"].astype(np.float32)) * GAIN[time]["room"] * 0.8, 40)
            day = [encode(base_light[0] + glow)]
        result["sizes"]["plain"] = write([*rows, extra, *day], None, out / "plain" / f"{job['name']}.webp", 84)
        if plain_only:
            return result
        guide = guide_of(base_light, time)
        source = base_light + ([base_light[0] + glow] if day else [])
        painted, relief = paint(source, guide, whole, np.maximum(signs(base), accents(base)))
        n = len(base_light)
        result["sizes"]["oil"] = write([*painted[:n], relief, *painted[n:]], None, out / "oil" / f"{job['name']}.webp", 84)
        np.savez(cache / f"{job['name']}.oil.npz", *[p.astype(np.float16) for p in painted[:n]], relief=relief.astype(np.float16))
        return result
    part = load(cache, job)
    box = job["region"]
    x0, y0, x1, y1 = box
    cut = (slice(y0, y1), slice(x0, x1))
    part = fitted(part, base, box)
    new = light(part, job)
    edge = frame_alpha(y1 - y0, x1 - x0, box)[..., None]
    joined = []
    for p, q in zip(base_light, new):
        p = p.copy()
        p[cut] = p[cut] * (1 - edge) + q * edge
        joined.append(p)
    alpha = changed([encode(p[cut]) for p in base_light], [encode(p[cut]) for p in joined], edge[..., 0])
    extra = drawing(part, new[0][..., 0], box)
    result.update(shrink([encode(p[cut]) for p in joined] + [extra], alpha, box, out / "plain" / f"{job['name']}.webp", "plain"))
    if plain_only:
        return result
    painted, relief = paint(joined, guide_of(joined, time), box, np.maximum(signs(part), accents(part)))
    with np.load(cache / f"{job['view']}-{time}.oil.npz") as z:
        old = [z[f"arr_{i}"].astype(np.float32)[cut] for i in range(len(joined))]
        old_relief = z["relief"].astype(np.float32)[cut]
    # A stroke that has moved is a change too, but only near something that is really different.
    near = smooth(blur(alpha, 14), 0.02, 0.12)
    moved = changed(old, painted, edge[..., 0], 0.02, 0.05)
    alpha = np.maximum(alpha, moved * near)
    result.update(shrink([*painted, relief], alpha, box, out / "oil" / f"{job['name']}.webp", "oil"))
    return result


def shrink(rows, alpha, box, file, look):
    """Stores only the rectangle that has something in it."""
    ys, xs = np.where(alpha > 0.01)
    if len(ys) == 0:
        return {look: None}
    a, b, c, d = xs.min() // 2 * 2, ys.min() // 2 * 2, xs.max() + 1, ys.max() + 1
    cut = (slice(b, d), slice(a, c))
    write([r[cut] for r in rows], alpha[cut], file, 84)
    return {look: [int(box[0] + a), int(box[1] + b), int(c - a), int(d - b)]}


def main():
    cache, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    jobs = json.loads((cache / "jobs.json").read_text())
    wanted = [n for n in sys.argv[3:] if not n.startswith("--")]
    plain_only = "--plain" in sys.argv
    # Light that goes into another picture.
    jobs = [j for j in jobs if "lights" not in j]
    if wanted:
        jobs = [j for j in jobs if any(fnmatch.fnmatch(j["name"], n) for n in wanted)]
    missing = [j["name"] for j in jobs if not (cache / f"{j['name']}.npz").exists()]
    if missing:
        sys.exit(f"Not rendered yet: {', '.join(missing)}")
    index_file = out / "index.json"
    out.mkdir(parents=True, exist_ok=True)
    index = json.loads(index_file.read_text()) if index_file.exists() else {}
    with concurrent.futures.ProcessPoolExecutor(6) as pool:
        # The whole pictures first: the parts are compared with them.
        for group in ([j for j in jobs if "part" not in j], [j for j in jobs if "part" in j]):
            for job, r in zip(group, pool.map(make, [cache] * len(group), [out] * len(group), group, [plain_only] * len(group))):
                entry = index.setdefault(f"{job['view']}-{job['time']}", {"parts": {}})
                if "part" in job:
                    parts = entry["parts"]
                    parts[job["part"]] = {**(parts.get(job["part"]) or {}), job["value"]: {**(parts.get(job["part"]) or {}).get(job["value"], {}), **{k: r[k] for k in ("plain", "oil") if k in r}}}
                print(r, flush=True)
    # What can change but is out of sight in a view is written down too, so that a test can tell
    # it from a picture that was forgotten.
    for key, entry in index.items():
        for part in CHANGES[key.split("-")[1]]:
            entry["parts"].setdefault(part, None)
    index_file.write_text(json.dumps(index, separators=(",", ":")))


if __name__ == "__main__":
    main()
