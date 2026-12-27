"""Cuts the pictures that `art.mjs` took into the files that Quest-n-Click draws.

    /Applications/Blender.app/Contents/Resources/5.2/python/bin/python3.13 tools/pack.py

Writes `game/art/<picture>/<name>.webp` and `game/art/places.json`, where every piece belongs.
Coordinates are in the 640 x 400 units of the tool: our picture of 1920 x 1080 fills 640 x 360, and
the strip of 40 under it is black. The spoken lines go there.
"""

import json
import pathlib
import shutil
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import OpenImageIO as oiio

HERE = pathlib.Path(__file__).resolve().parent.parent
SHOTS = HERE / ".cache/capture"
PARTS = HERE.parent.parent / "public/art/study"
OUT = HERE / "game/art"
VIEWS = ["room", "door", "cabinet", "clock"]
FLICKER = 24
SWING = {"room": 13, "clock": 25}

sizes = {}


def read(name):
    image = oiio.ImageInput.open(str(SHOTS / f"{name}.png"))
    pixels = image.read_image(0, 0, 0, 3, "float")
    image.close()
    return pixels


def part_alpha(name, rows, height):
    """The parts of our game know which of their pixels are new."""
    data = subprocess.run(["dwebp", "-quiet", "-pam", str(PARTS / f"oil/{name}.webp"), "-o", "-"], capture_output=True, check=True).stdout
    head, body = data.split(b"ENDHDR\n", 1)
    facts = dict(line.split(b" ", 1) for line in head.split(b"\n")[1:] if b" " in line)
    w, h, d = (int(facts[k]) for k in (b"WIDTH", b"HEIGHT", b"DEPTH"))
    assert d == 4 and h == rows * height, (name, d, h, rows, height)
    return np.frombuffer(body, np.uint8).reshape(h, w, 4)[:height, :, 3].astype(np.float32) / 255


def write(name, colour, alpha=None, quality=88):
    file = OUT / f"{name}.webp"
    file.parent.mkdir(parents=True, exist_ok=True)
    picture = np.clip(colour * 255 + 0.5, 0, 255).astype(np.uint8)
    kind, depth = "RGB", 3
    if alpha is not None:
        picture = np.concatenate([picture, np.clip(alpha * 255 + 0.5, 0, 255).astype(np.uint8)[..., None]], -1)
        kind, depth = "RGB_ALPHA", 4
    with tempfile.NamedTemporaryFile(suffix=".pam") as f:
        f.write(f"P7\nWIDTH {picture.shape[1]}\nHEIGHT {picture.shape[0]}\nDEPTH {depth}\nMAXVAL 255\nTUPLTYPE {kind}\nENDHDR\n".encode())
        f.write(np.ascontiguousarray(picture).tobytes())
        f.flush()
        subprocess.run(["cwebp", "-quiet", "-q", str(quality), "-m", "5", "-sharp_yuv", "-alpha_q", "90", f.name, "-o", str(file)], check=True)
    sizes[name] = [picture.shape[1], picture.shape[0]]


def grey(x):
    return x @ np.array([0.2126, 0.7152, 0.0722], np.float32)


def soften(x, times=2):
    for _ in range(times):
        x = np.pad(x, 1, mode="edge")
        x = (x[:-2, 1:-1] + x[2:, 1:-1] + x[1:-1, :-2] + x[1:-1, 2:] + 2 * x[1:-1, 1:-1]) / 6
    return x


def shade(bright, dim):
    """How much black turns the first picture into the second one."""
    a, b = soften(grey(bright)), soften(grey(dim))
    return soften(np.clip(1 - (b + 0.004) / (a + 0.004), 0, 1), 1)


def feather(h, w, edge):
    ramp = lambda n: np.minimum(np.arange(n) + 1, np.arange(n)[::-1] + 1).clip(0, edge) / edge
    a = np.outer(ramp(h), ramp(w))
    return (a * a * (3 - 2 * a)).astype(np.float32)


def place(box):
    """A sprite stands on the middle of its lower edge."""
    x, y, w, h = box
    return {"x": round((x + w / 2) / 3, 4), "y": round((y + h) / 3, 4), "h": round(h / 3, 4)}


def one(time, view):
    key = f"{view}-{time}"
    fact = json.loads((SHOTS / f"{time}.json").read_text())[key]
    found = {"parts": {}}
    base = read(key)
    write(f"decor/{key}", np.concatenate([base, np.zeros((120, 1920, 3), np.float32)]), quality=90)

    rows = {"now": 7, "before": 3, "later": 2}[time]
    for part, box in fact["parts"].items():
        x, y, w, h = box
        alpha = part_alpha(f"{key}-{part}", rows, h)
        write(f"{key}/{part}", read(f"{key}-{part}")[y : y + h, x : x + w], None if part == "door-standing" and view != "door" else alpha)
        found["parts"][part] = place(box)

    if "pendulum" in fact:
        w, h = fact["pendulum"][2:]
        for i in range(SWING[view]):
            write(f"{key}/swing-{i}", read(f"{key}-swing-{i}"), feather(h, w, 3))
        found["pendulum"] = place(fact["pendulum"])

    if time == "now":
        black = np.zeros((270, 480, 3), np.float32)
        steady = read(f"{key}-steady")
        for i in range(FLICKER):
            write(f"{key}/light-{i}", black, shade(steady, read(f"{key}-tall-{i}")), 60)
        for name in ("first", "second"):
            write(f"{key}/{name}", black, shade(read(f"{key}-{name}-lit"), read(f"{key}-{name}-sunk")), 60)
        found["flames"] = [place(box) for box in fact["flames"]]
        for n, box in enumerate(fact["flames"]):
            edge = feather(box[3], box[2], 14)
            for name in ("tall", "low"):
                for i in range(FLICKER):
                    write(f"{key}/{name}{n}-{i}", read(f"{key}-{name}-flame{n}-{i}"), edge)
        if view == "room":
            write(f"{key}/day", read(f"{key}-day"), quality=85)
    return key, found


def shapes(size, *polygons):
    """A small drawing with smooth edges: white where a point is inside any of the shapes."""
    k = 4
    y, x = (np.mgrid[0 : size[1] * k, 0 : size[0] * k] + 0.5) / k
    inside = np.zeros(x.shape, bool)
    for polygon in polygons:
        hit = np.zeros(x.shape, bool)
        for (x0, y0), (x1, y1) in zip(polygon, polygon[1:] + polygon[:1]):
            if y0 != y1:
                hit ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
        inside |= hit
    return inside.reshape(size[1], k, size[0], k).mean((1, 3)).astype(np.float32)


def ring(x, y, r, n=40):
    return [(x + r * np.cos(t), y + r * np.sin(t)) for t in np.linspace(0, 2 * np.pi, n, endpoint=False)]


def drawing(name, size, colour, *polygons):
    alpha = shapes(size, *polygons)
    write(f"ui/{name}", np.broadcast_to(np.array(colour, np.float32), (*alpha.shape, 3)), alpha, 92)


def small_pictures():
    gold = (0.85, 0.74, 0.52)
    drawing("back", (120, 48), gold, [(12, 10), (60, 34), (108, 10), (108, 16), (60, 41), (12, 16)])
    drawing("pause", (64, 64), gold, [(16, 12), (27, 12), (27, 52), (16, 52)], [(37, 12), (48, 12), (48, 52), (37, 52)])
    drawing("music", (64, 64), gold, [(25, 12), (51, 7), (51, 45), (46, 45), (46, 19), (30, 22), (30, 51), (25, 51)], ring(22, 51, 8), ring(43, 45, 8))
    drawing("map", (64, 64), gold, [(8, 14), (24, 8), (40, 14), (56, 8), (56, 50), (40, 56), (24, 50), (8, 56)])
    x, y, w, h = 792, 858, 304, 112
    book = read("room-now")[y : y + h, x : x + w]
    write("item/diary", np.concatenate([np.zeros((96, w, 3), np.float32), book, np.zeros((96, w, 3), np.float32)]), np.pad(feather(h, w, 16), ((96, 96), (0, 0))))
    for item in ("key", "stop", "planks"):
        (OUT / "item").mkdir(exist_ok=True)
        shutil.copy(PARTS / f"icons/{item}.webp", OUT / f"item/{item}.webp")


def main():
    for time in ("now", "before", "later"):
        for view in VIEWS:
            shutil.rmtree(OUT / f"{view}-{time}", ignore_errors=True)
    write("screen/black", np.zeros((100, 160, 3), np.float32))
    small_pictures()
    with ThreadPoolExecutor(8) as pool:
        places = dict(pool.map(lambda job: one(*job), [(t, v) for t in ("now", "before", "later") for v in VIEWS]))
    (OUT / "places.json").write_text(json.dumps(dict(sorted(places.items())), indent=1) + "\n")
    total = sum(f.stat().st_size for f in OUT.rglob("*.webp"))
    print(len(sizes), "pictures,", round(total / 1e6, 1), "MB")


main()
