"""How the painting has aged: what is not painted yet in the past, and what is gone in the future.

python3.13 -I art/study/age.py <cache> <out> [name...]      (the Python that comes with Blender)

The oil pictures of `paint.py` stay as they are. This makes one map for each view and time, and the
look puts the two together while the game runs. Three rows below each other:
  cover   before: up to a half the first brown wash, above that the paint. Later: the paint that is left
  lines   before: the drawing on the canvas. Later: the cracks, and the shadow that the paint throws into a hole
  relief  the height of the paint, lit from the upper left

`now` has no map. Tonight the painting is finished and whole, so the only crack anybody can see then
is the one in the plaster, which is a clue.
"""

import concurrent.futures
import json
import pathlib
import sys

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from paint import blur, encode, field, film, grey, guide_of, half_size, light, load, signs, smooth, strokes, write

W, H = 1920, 1080
LAYOUT = json.loads((pathlib.Path(__file__).resolve().parents[2] / "src/game/study/layout.json").read_text())

# What the painter began with, and how far from it the brush went on, in pixels. The rest was to be done later.
FINISHED = {
    "room": {"gardenDoor": 210, "keyWall": 210, "looseStone": 110, "cabinet": 130, "clock": 100, "table": 60},
    "door": {"gardenDoor": 200, "keyWall": 260, "stop": 160, "looseStone": 120},
    "cabinet": {"cabinet": 280},
    "clock": {"dial": 330, "pendulum": 260},
}
# What the player must be able to read a hundred years on. No paint falls off here.
KEPT = {
    "room": ["gardenDoor", "keyWall", "cabinet", "clock", "fallenStone"],
    "door": ["markedStone", "fallenStone", "stop", "sideWindow"],
    "cabinet": ["cabinet"],
    "clock": ["dial", "pendulum"],
}
# The marks and the writing among them. Hardly any crack runs through these.
CLUES = {
    "room": ["dial", "markedStone"],
    "door": ["markedStone", "fallenStone", "stop"],
    "cabinet": ["cabinet"],
    "clock": ["dial"],
}


def corners(name):
    """The eight corners of a place, in metres."""
    if name in LAYOUT["onFloor"]:
        p = LAYOUT["onFloor"][name]
        return [(x, y, z) for z in p["z"] for x in p["x"] for y in p["y"]]
    p = LAYOUT["onWall"][name]
    wall = LAYOUT["walls"][p["wall"]]
    (ox, oy), (ax, ay) = wall["origin"], wall["along"]
    # Into the room is to the right of the direction in which the wall runs.
    return [(ox + ax * u + ay * d, oy + ay * u - ax * d, z) for d in p["d"] for z in p["z"] for u in p["u"]]


def project(view, point):
    camera = LAYOUT["cameras"][view]
    (cx, cy, cz), (fx, fy) = camera["position"], camera["facing"]
    x, y, z = point
    depth = max((x - cx) * fx + (y - cy) * fy, 0.05)
    scale = camera["focal"] / depth
    return W / 2 + ((x - cx) * fy - (y - cy) * fx) * scale, camera["horizon"] + (cz - z) * scale


def box_of(view, name):
    xs, ys = zip(*(project(view, p) for p in corners(name)))
    return max(min(xs), 0), max(min(ys), 0), min(max(xs), W), min(max(ys), H)


def away(view, names):
    """The distance from the nearest of the places, in pixels."""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.full((H, W), 1e4, np.float32)
    for name in names:
        x0, y0, x1, y1 = box_of(view, name)
        if x1 <= x0 or y1 <= y0:
            continue
        dx, dy = np.maximum(np.maximum(x0 - x, x - x1), 0), np.maximum(np.maximum(y0 - y, y - y1), 0)
        d = np.minimum(d, np.hypot(dx, dy))
    return d


def from_edge():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    return np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y))


def lit_from_above(height):
    """Twice the size in, half of it out: how the light from the upper left catches the slopes."""
    dy, dx = np.gradient(blur(height, 0.7))
    return half_size(dx * 0.7 + dy * 0.9)


# Before: not finished yet


def outlines(z):
    """The drawing under the paint: folds, edges and changes of tone, by a hand that is not quite steady."""
    normal = z["normal"].astype(np.float32)
    depth = np.minimum(z["depth"].astype(np.float32)[..., 0], 30)
    shade = blur(np.sqrt(np.maximum(grey(z["colour"].astype(np.float32)), 0)), 0.6)
    shifted = lambda x, dy, dx: np.roll(np.roll(x, dy, 0), dx, 1)
    line = np.zeros((H, W), np.float32)
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        fold = 1 - np.clip((normal * shifted(normal, dy, dx)).sum(-1), -1, 1)
        step = np.abs(shifted(depth, dy, dx) + shifted(depth, -dy, -dx) - 2 * depth) / depth
        tone = np.abs(shade - shifted(shade, dy, dx))
        line = np.maximum(line, np.maximum(smooth(fold, 0.12, 0.55) * 0.8, smooth(step, 0.012, 0.05)))
        line = np.maximum(line, smooth(tone, 0.08, 0.24) * 0.6)
    line[:2], line[-2:], line[:, :2], line[:, -2:] = 0, 0, 0, 0
    # Nobody draws every stone of a floor.
    line *= 1 - 0.8 * smooth(blur(line, 7), 0.24, 0.48)
    yy, xx = np.mgrid[0:H, 0:W]
    drawn = np.zeros_like(line)
    for seed, force, amount in ((11, 1.0, 1.0), (23, 0.5, 3.0)):
        sy = np.clip(yy + np.round(field(H, W, 70, seed) * amount + field(H, W, 16, seed + 1) * 0.5).astype(int), 0, H - 1)
        sx = np.clip(xx + np.round(field(H, W, 70, seed + 2) * amount + field(H, W, 16, seed + 3) * 0.5).astype(int), 0, W - 1)
        press = np.clip(0.75 + 0.35 * field(H, W, 48, seed + 4), 0.2, 1.1)
        drawn = np.maximum(drawn, blur(line[sy, sx], 0.6) * 1.7 * press * force)
    return np.clip(drawn, 0, 1)


def ruled(view):
    """The lines that a painter rules first and never means to be seen: every edge, drawn past its corner."""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    out = np.zeros((H, W), np.float32)
    rng = np.random.default_rng(4)
    camera = LAYOUT["cameras"][view]

    def rule(a, b, past, force):
        nonlocal out
        (ax, ay), (bx, by) = a, b
        long = np.hypot(bx - ax, by - ay)
        if long < 30 or long > 6000:
            return
        ux, uy = (bx - ax) / long, (by - ay) / long
        along = (x - ax) * ux + (y - ay) * uy
        off = np.abs(-(x - ax) * uy + (y - ay) * ux)
        ends = smooth(along, -past, -past * 0.4) * (1 - smooth(along, long + past * 0.4, long + past))
        out = np.maximum(out, np.clip(1.25 - off, 0, 1) * ends * force)

    for name, p in LAYOUT["onWall"].items():
        if name in ("bolts", "markedStone", "stop", "looseStone", "fallenStone", "spareProps", "doorFloor", "dial", "pendulum", "keyWall", "innerStop"):
            continue
        flat = [q for q in corners(name)]
        front = flat[4:] if abs(p["d"][1]) >= abs(p["d"][0]) else flat[4:]
        # Corners behind the camera have no place in the picture.
        (cx, cy, _), (fx, fy) = camera["position"], camera["facing"]
        if any((q[0] - cx) * fx + (q[1] - cy) * fy < 0.4 for q in front):
            continue
        a, b, c, d = [project(view, q) for q in front]
        for s, e in ((a, b), (c, d), (a, c), (b, d)):
            rule(s, e, rng.uniform(40, 130), rng.uniform(0.45, 0.7))
    rule((0, camera["horizon"]), (W, camera["horizon"]), 0.1, 0.4)
    return blur(out, 0.4) * np.clip(0.8 + 0.3 * field(H, W, 60, 91), 0.3, 1)


def unfinished(cache, view):
    job = {"name": f"{view}-before", "view": view, "time": "before"}
    z = load(cache, job)
    guide = guide_of(light(z, job), "before")
    # The work goes out from what the painter cared for, and stops well inside the canvas.
    reach = np.max([1 - smooth(away(view, [name]), 0, 2 * far) for name, far in FINISHED[view].items()], 0)
    margin = smooth(from_edge() + 40 * field(H, W, 90, 51), 20, 170)
    done = reach * (0.35 + 0.65 * margin) + (0.14 * field(H, W, 130, 52) + 0.05 * field(H, W, 30, 53)) * smooth(1 - reach, 0.02, 0.3)
    ids, height, _, _ = strokes(guide, [0, 0, W, H], lambda n, chance: done > [0.4, 0.46, 0.52, 0.57, 0.6][n] + 0.2 * (chance - 0.5))
    full = np.repeat(np.repeat(smooth(done, 0.6, 0.85), 2, 0), 2, 1)
    # At the end of a stroke the brush is nearly dry, and the canvas shows between the hairs.
    thin = smooth(height, 0.28, 0.62)
    paint = np.where(ids > 0, np.maximum(thin * 0.95, full), 0)
    first, flow, _, _ = strokes(guide, [0, 0, W, H], lambda n, chance: (n == 0) & (done > 0.12 + 0.34 * (chance - 0.5)))
    wash = blur(np.where(first > 0, 0.45 + 0.55 * smooth(flow, 0.15, 0.7), 0).astype(np.float32), 1.6)
    cover = half_size(np.maximum(wash * 0.5, np.where(paint > 0.02, 0.5 + 0.5 * paint, 0)))
    lines = np.maximum(outlines(z), ruled(view) * (1 - 0.6 * smooth(done, 0.5, 0.8)))
    lines = np.maximum(lines, signs(z))
    relief = lit_from_above(np.where(ids > 0, height * (0.4 + 0.6 * thin), 0) + 0.12 * wash)
    return [cover, np.clip(lines, 0, 1), np.clip(0.5 + relief * 1.6, 0, 1)]


# Later: what a hundred years take


def shards(cell, seed, bend):
    """Cuts the picture into cells of about that size, at twice the size. Returns the number of the cell and the
    distance to its border."""
    h, w = H * 2, W * 2
    rows, columns = int(H / cell) + 6, int(W / cell) + 6
    rng = np.random.default_rng(seed)
    py, px = rng.uniform(0.05, 0.95, (2, rows, columns)).astype(np.float32)
    twice = lambda x: np.repeat(np.repeat(x, 2, 0), 2, 1)
    wy = twice(blur(field(H, W, 46, seed + 1) * bend + field(H, W, 11, seed + 2) * bend * 0.22, 1.5))
    wx = twice(blur(field(H, W, 46, seed + 3) * bend + field(H, W, 11, seed + 4) * bend * 0.22, 1.5))
    y = ((np.arange(h, dtype=np.float32) / 2)[:, None] + wy) / cell + 2
    x = ((np.arange(w, dtype=np.float32) / 2)[None, :] + wx) / cell + 2
    i, j = np.clip(y.astype(int), 1, rows - 2), np.clip(x.astype(int), 1, columns - 2)
    first, second = np.full((h, w), 9, np.float32), np.full((h, w), 9, np.float32)
    number = np.zeros((h, w), np.int32)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            a, b = i + di, j + dj
            d = np.hypot(a + py[a, b] - y, b + px[a, b] - x)
            nearer = d < first
            second = np.where(nearer, first, np.minimum(second, d))
            number = np.where(nearer, a * columns + b, number)
            first = np.where(nearer, d, first)
    return number, (second - first) * cell * 0.5


def aged(cache, view):
    seed = {"room": 60, "door": 70, "cabinet": 80, "clock": 90}[view]
    twice = lambda x: np.repeat(np.repeat(x, 2, 0), 2, 1)
    f = lambda scale, n: field(H, W, scale, seed + n)
    wide, wide_d = shards(118, seed + 100, 15)
    small, small_d = shards(37, seed + 200, 6)
    _, tiny_d = shards(15, seed + 300, 3)
    # Paint cracks in patches: hardly at all here, like the bed of a dry lake there.
    # Where the game is played it stays mostly whole. The age belongs to the edges of the canvas.
    outer = 1 - smooth(from_edge() + 30 * f(90, 13), 40, 330)
    dry = smooth(f(230, 1) + 0.4 * f(80, 2), -0.5, 1.0) * (0.45 + 0.55 * outer)
    widths = np.clip(0.8 + 0.35 * f(60, 3), 0.35, 1.5)
    crack = lambda d, wide: np.clip(1.15 - d / twice(wide), 0, 1)
    cracks = crack(wide_d, widths)
    cracks = np.maximum(cracks, crack(small_d, widths * 0.75) * twice(smooth(dry, 0.25, 0.7)) * 0.85)
    cracks = np.maximum(cracks, crack(tiny_d, widths * 0.55) * twice(smooth(dry, 0.78, 1.0)) * 0.6)
    cracks *= twice(0.16 + 0.84 * smooth(away(view, CLUES[view]) + 10 * f(30, 12), 0, 60))
    cracks *= twice(0.6 + 0.4 * outer)
    # Pieces fall off only at the very edge of the canvas, where it was handled and nailed.
    edge = 1 - smooth(from_edge() + 14 * f(60, 5), 8, 75)
    worn = smooth(f(150, 10) + 0.5 * f(50, 11), -0.4, 1.3)
    risk = 0.8 * edge * worn
    risk *= smooth(away(view, KEPT[view]) + 14 * f(40, 6), 14, 90)
    luck = np.random.default_rng(seed + 7).random(small.max() + 1).astype(np.float32)
    lost = (luck[small] < twice(risk)).astype(np.float32)
    # The edge of a hole follows the cracks, and crumbles a little.
    crumbs = 0.46 + 0.16 * twice(f(7, 8)) + 0.12 * twice(f(3, 9))
    gone = np.clip(blur((blur(lost, 1.8) > crumbs).astype(np.float32), 0.7), 0, 1)
    # The paint is thick: it throws a shadow into the hole, down and to the right.
    thrown = blur(np.roll(1 - gone, (7, 5), (0, 1)), 2.4) * gone
    # The edges of every piece curl up, and the light catches them.
    curl = np.exp(-small_d / 3.2) * twice(smooth(dry, 0.25, 0.7)) * 0.5 + np.exp(-wide_d / 5.0) * 0.6
    height = curl * (1 - cracks) * (1 - gone) - 1.1 * gone - 0.5 * cracks
    # Where a piece is gone there is no crack to see, but the shadow of the edge.
    return [half_size(1 - gone), half_size(np.maximum(cracks * (1 - gone), thrown)), np.clip(0.5 + lit_from_above(height) * 0.8, 0, 1)]


def make(cache, out, name):
    view, time = name.split("-")
    rows = unfinished(cache, view) if time == "before" else aged(cache, view)
    size = write(rows, None, out / "age" / f"{name}.webp", 80)
    return f"{name}: {size // 1000} kB, covered {float((rows[0] > 0.5).mean()):.2f}"


def main():
    cache, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    names = sys.argv[3:] or [f"{view}-{time}" for time in ("before", "later") for view in FINISHED]
    with concurrent.futures.ProcessPoolExecutor(4) as pool:
        for line in pool.map(make, [cache] * len(names), [out] * len(names), names):
            print(line, flush=True)


if __name__ == "__main__":
    main()
