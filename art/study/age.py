"""The cracks that a hundred years make in the painting.

python3.13 -I art/study/age.py <out> [view...]      (the Python that comes with Blender)

The oil pictures of `paint.py` stay as they are. This makes one map for each view, and the look lays it over
the future while the game runs. Two rows below each other:
  cracks  how dark the crack is
  lift    the edges that curl up beside it, lit from the upper left

The past and tonight have no map. The only crack anybody can see tonight is the one in the plaster, which is
a clue.
"""

import concurrent.futures
import json
import pathlib
import sys

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from paint import blur, field, half_size, smooth, write

W, H = 1920, 1080
LAYOUT = json.loads((pathlib.Path(__file__).resolve().parents[2] / "src/game/study/layout.json").read_text())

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


def cracked(view):
    seed = {"room": 60, "door": 70, "cabinet": 80, "clock": 90}[view]
    twice = lambda x: np.repeat(np.repeat(x, 2, 0), 2, 1)
    f = lambda scale, n: field(H, W, scale, seed + n)
    _, wide = shards(118, seed + 100, 15)
    _, small = shards(37, seed + 200, 6)
    # Where the game is played it stays mostly whole. The age belongs to the edges of the canvas.
    outer = 1 - smooth(from_edge() + 30 * f(90, 13), 40, 330)
    # Paint cracks in patches: hardly at all here, like the bed of a dry lake there.
    dry = smooth(f(230, 1) + 0.4 * f(80, 2), -0.5, 1.0) * (0.3 + 0.7 * outer)
    widths = np.clip(0.7 + 0.3 * f(60, 3), 0.3, 1.25)
    line = lambda d, width: np.clip(1.15 - d / twice(width), 0, 1)
    cracks = np.maximum(line(wide, widths), line(small, widths * 0.75) * twice(smooth(dry, 0.25, 0.7)) * 0.85)
    quiet = 0.1 + 0.9 * smooth(away(view, CLUES[view]) + 10 * f(30, 12), 0, 60)
    cracks *= twice(quiet * (0.55 + 0.45 * outer) * np.clip(0.8 + 0.4 * f(120, 6), 0.2, 1))
    curl = np.exp(-wide / 5.0) * 0.6 + np.exp(-small / 3.2) * twice(smooth(dry, 0.25, 0.7)) * 0.5
    height = (curl * (1 - cracks) - 0.5 * cracks) * twice(quiet)
    return [half_size(cracks), np.clip(0.5 + lit_from_above(height) * 0.8, 0, 1)]


def make(out, view):
    size = write(cracked(view), None, out / "age" / f"{view}.webp", 80)
    return f"{view}: {size // 1000} kB"


def main():
    out = pathlib.Path(sys.argv[1])
    views = sys.argv[2:] or list(CLUES)
    with concurrent.futures.ProcessPoolExecutor(4) as pool:
        for line in pool.map(make, [out] * len(views), views):
            print(line, flush=True)


if __name__ == "__main__":
    main()
