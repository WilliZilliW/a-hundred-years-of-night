"""Under the hill: the passage, the round pit at the end of it, the ledge round the pit, and the roof above."""

import math
import random

import stuff  # First of all: it sets the layout.
import hound
from kit import glow, mesh, place, plain, rough, stone, wood
from mathutils import Matrix, Vector
from outside import show_hand
from stuff import FLOOR, boulder, candle, ease, film, river, rock, silt, small_flame

MIDDLE = 11.0  # How far the middle of the pit is from where he stands, whichever view it is.
WALL, EDGE = 8.2, 6.6
TOP = 9.5
NICHES = [70, 90, 110, 130, 150, 170]  # Degrees from the entrance, on each side.


def bore(name, rows, half, tall, way, mat, dents=(), columns=150, calm=0.045):
    """A passage that something has made very smooth. `half`, `tall` and `way` tell its width, height and middle at each y."""
    verts, faces = [], []
    for y in rows:
        w, h, m = half(y), tall(y), way(y)
        for i in range(columns + 1):
            a = math.pi * i / columns
            c, s = math.cos(a), math.sin(a)
            # Straighter at the sides than a circle, and a little too round for a cave.
            x = m + w * math.copysign(abs(c) ** 0.72, c)
            z = h * s**0.86 - 0.03
            p = Vector((x, y, z))
            out = Vector((c, 0, s))
            p += out * (rough((x * 0.8, y * 0.8, z * 0.8), calm * 2.2) + rough((x * 2.3, y * 1.1, z * 2.3), calm))
            for dent in dents:
                p += dent(p)
            verts.append(p)
    w = columns + 1
    for j in range(len(rows) - 1):
        for i in range(columns):
            faces.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i))
    return mesh(name, verts, faces, mat, smooth=True)


def steps(low, high, step, fine=(), small=0.012):
    """Even steps, and smaller ones where something is cut into the wall."""
    out, y = [], low
    while y < high:
        out.append(y)
        y += small if any(a - 0.05 < y < b + 0.05 for a, b in fine) else step
    return [*out, high]


def niche_shape(a, z, half, low, high):
    """1 inside an arch of that size, and 0 outside it."""
    spring = high - half
    far = max(abs(a) - half, low - z) if z < spring else math.hypot(a, z - spring) - half
    return 1 - ease(far, -0.02, 0.012)


def ground(name, xs, ys, height, mat, keep=lambda x, y: True):
    verts = [(x, y, height(x, y)) for y in ys for x in xs]
    w = len(xs)
    faces = []
    for j in range(len(ys) - 1):
        for i in range(w - 1):
            if keep((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2):
                faces.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i))
    return mesh(name, verts, faces, mat, smooth=True)


def span(low, high, step):
    n = max(1, round((high - low) / step))
    return [low + (high - low) * i / n for i in range(n + 1)]


# The passage


FOOT = [(0.0, 0.118, 0.041), (0.035, 0.1, 0.045), (-0.055, 0.045, 0.036), (-0.12, 0.05, 0.038)]


def footprint(x, y, at, turn, bare):
    """How deep the silt is pressed at a place. Seven have gone in here with naked feet, and none of them had a heel."""
    dx, dy = x - at[0], y - at[1]
    u, v = dx * math.cos(turn) + dy * math.sin(turn), -dx * math.sin(turn) + dy * math.cos(turn)
    if abs(u) > 0.13 or abs(v) > 0.22:
        return 0.0
    deep = 0.0
    if bare:
        for k, (bu, bv, r) in enumerate(((0.0, 0.05, 0.05), (0.008, -0.02, 0.036), (0.005, -0.095, 0.034))):
            deep = max(deep, 1 - ease(math.hypot((u - bu) / r, (v - bv) / (r * 1.35)), 0.72, 1.08))
        for k in range(3):
            deep = max(deep, 1 - ease(math.hypot((u - (k - 1) * 0.046) / 0.019, (v - 0.135 + 0.012 * abs(k - 1)) / 0.034), 0.7, 1.1))
    return deep


def passage(see):
    X = 200.0
    way = lambda y: X - 0.055 * max(y - 2.4, 0) ** 1.75
    half, tall = (lambda y: 1.06 + 0.05 * math.sin(y * 1.3)), (lambda y: 2.42 + 0.07 * math.sin(y * 0.9 + 1))
    (nx, ny, nz) = place("niche")
    mid, low, high, wide = sum(ny) / 2, nz[0] - 0.02, nz[1] + 0.05, (ny[1] - ny[0]) / 2
    dent = lambda p: Vector((0.27, 0, 0)) * niche_shape(p.y - mid, p.z, wide, low, high) if p.x > X + 0.5 else Vector()
    bore("tunnel", steps(-2.2, 12, 0.07, [(ny[0], ny[1])]), half, tall, way, rock("hill", 2.1, ((X + 1.02, mid, high + 0.06),)), [dent], 260)
    rng = random.Random(7)
    prints = []
    for walker in range(5):
        x, y = X + rng.uniform(-0.35, 0.4), 0.9 + rng.uniform(0, 0.5)
        s = 1
        while y < 9:
            m = way(y)
            prints.append(((m + (x - X) + s * 0.085, y), rng.uniform(-0.12, 0.12) - 0.2 * ease(y, 4, 8), True))
            y += rng.uniform(0.5, 0.62)
            s = -s
    near = [[] for _ in range(60)]
    for p in prints:
        for k in range(int(p[0][1] * 4) - 1, int(p[0][1] * 4) + 2):
            if 0 <= k < 60:
                near[k].append(p)

    def height(x, y):
        h = rough((x * 1.5, y * 1.5, 2), 0.022) + rough((x * 6, y * 6, 4), 0.006) + 0.05 * ((x - way(y)) / 1.0) ** 2
        cell = near[min(max(int(y * 4), 0), 59)]
        deep = 0.0
        for at, turn, bare in cell:
            deep = max(deep, footprint(x, y, at, turn, bare))
        return h - 0.021 * deep

    ground("floor", span(X - 2.0, X + 1.5, 0.014), steps(1.2, 5.6, 0.014) + span(5.63, 12, 0.05), height, silt())
    ground("floor-near", span(X - 2.0, X + 1.5, 0.05), span(-2, 1.2, 0.05), height, silt())
    wet = see["water"]
    if wet == "thread":
        thread([(X + 0.38, -0.5), (X + 0.3, 1.2), (X + 0.13, 2.2), (X + 0.24, 3.1), (X + 0.02, 4.1), (X - 0.2, 5.2), (X - 0.6, 7.0), (X - 1.6, 9.5)], height, 0.05)
    elif wet == "sheet":
        ground("film", span(X - 2.0, X + 1.5, 0.05), span(-1.5, 12, 0.05), lambda x, y: 0.046 + rough((x * 2, y * 2, 7), 0.006), film())
    elif wet == "high":
        torrent(span(X - 2.4, X + 1.5, 0.05), span(-1.8, 12, 0.06), 0.46, 0.5)
    stand(niche_floor := (sum(nx) / 2 + 0.09, mid, nz[0]), see["candle"], "b")
    if see["dog"] == "here":
        hound.hound("standing", (199.75, 4.55, 0.0), math.radians(-78), ((0.16, 0, 0.72), 0.12, -0.06), 1.0, True)
    show_hand("passage", see["hand"])


def stand(at, there, group, long=0.15):
    """A candle in a niche, on its own wax. The light of it is always made, and the game decides whether it burns."""
    import bpy

    before = set(bpy.data.objects)
    x, y, z = at
    candle((x, y, z + long + 0.005), long, group)
    FLOOR.lathe("pool", (x, y, z - 0.004), [(0.034, 0), (0.031, 0.006), (0.018, 0.012), (0.012, 0.016)], stuff_wax(), 20)
    if not there:
        stuff.hide(set(bpy.data.objects) - before)


def stuff_wax():
    return plain("cold-wax", (0.5, 0.43, 0.3), 0.5)


def thread(points, height, wide):
    """A little water that has found the way."""
    from plants import curve

    way = curve([(x, y, 0) for x, y in points], 0.03)
    grid = []
    for i, p in enumerate(way):
        t = (way[min(i + 1, len(way) - 1)] - way[max(i - 1, 0)]).normalized()
        side = Vector((-t.y, t.x, 0))
        w = wide * (1 + 0.45 * math.sin(i * 0.11) + 0.35 * math.sin(i * 0.047 + 2))
        m = height(p.x, p.y)
        grid.append([tuple(p + side * (w * s) + Vector((0, 0, m + 0.011 * (1 - s * s) - 0.004 * abs(s)))) for s in [k / 6 - 1 for k in range(13)]])
    FLOOR.sheet("thread", grid, film())


def torrent(xs, ys, level, foam, keep=lambda x, y: True, drop=lambda x, y: 0.0):
    top = lambda x, y: level + 0.07 * math.sin(x * 4 + y * 2.3 + 1.6 * math.sin(y * 1.7)) + rough((x * 2.4, y * 0.9, 3), 0.16) + rough((x * 7, y * 3, 5), 0.05) - drop(x, y)
    ground("torrent", xs, ys, top, river("rush", foam, (2.1, 0.55, 1)), keep)


def behind(see):
    """The same passage, the other way. It is on purpose that there is nothing in this picture."""
    X = 300.0
    way = lambda y: X + 0.0 - 0.02 * max(y - 2.4, 0) ** 1.5 + 0.1 * max(y - 6.0, 0) ** 1.8
    half, tall = (lambda y: 1.05 + 0.05 * math.sin(y * 1.1 + 2)), (lambda y: 2.4 + 0.07 * math.sin(y * 0.8))
    bore("tunnel", span(-2.2, 14, 0.07), half, tall, way, rock("hill", 2.1), (), 200)
    height = lambda x, y: rough((x * 1.5, y * 1.5, 8), 0.022) + rough((x * 6, y * 6, 1), 0.007) + 0.05 * (x - way(y)) ** 2
    ground("floor", span(X - 1.6, X + 3.4, 0.03), span(-2, 14, 0.03), height, silt())
    if see["water"] == "thread":
        thread([(X - 0.2, -0.5), (X - 0.1, 1.5), (X + 0.15, 2.8), (X - 0.05, 4.2), (X + 0.05, 6), (X + 0.4, 8)], height, 0.05)
    elif see["water"] == "sheet":
        ground("film", span(X - 1.6, X + 3.4, 0.05), span(-1.5, 14, 0.05), lambda x, y: 0.046 + rough((x * 2, y * 2, 7), 0.006), film())
    elif see["water"] == "high":
        torrent(span(X - 1.6, X + 3.4, 0.05), span(-1.8, 14, 0.06), 0.5, 0.5)
    if see["eyes"]:
        # Two lights, low down. They are only the candle, in somebody's eyes.
        for s in (-1, 1):
            at = (299.9 + s * 0.045, 6.5, 0.68)
            e = FLOOR.lathe("eye", at, [(0.001, -0.014), (0.012, -0.008), (0.0145, 0), (0.012, 0.008), (0.001, 0.014)], glow("eye-shine", (0.75, 0.95, 0.45), 1.5), 14)
            e.lightgroup = "a"
            e.visible_diffuse = e.visible_glossy = e.visible_shadow = False
    show_hand("behind", see["hand"])


# The pit


def polar(cx, off, r):
    """`off` is the angle from the entrance, in radians, to the left."""
    return cx - r * math.sin(off), MIDDLE - r * math.cos(off)


def edge_at(off):
    return EDGE + 0.16 * math.sin(off * 3 + 0.5) + 0.1 * math.sin(off * 7) + rough((math.cos(off) * 3, math.sin(off) * 3, 1), 0.3)


def cavern(cx, ledge_of=None, soot=True):
    """A round room over a round hole, as if a great ball of rock had been lifted out."""
    n = 980
    niches = [math.radians(s * a) for a in NICHES for s in (1, -1)]
    marks = tuple((*polar(cx, a, WALL - 0.02), 1.86) for a in niches) if soot else ()
    mat = rock("hill", 2.4, marks)
    levels = [-0.1 + 0.045 * k for k in range(52)] + [2.25 + 0.14 * k for k in range(8)]
    levels += [3.4 + (TOP - 3.4) * math.sin(math.pi / 2 * k / 48) for k in range(1, 48)]
    lid, low_ = sum(place("square")[1]) / 2, place("square")[2][0] + 0.06
    verts, faces = [], []
    for z in levels:
        t = max(z - 3.4, 0) / (TOP - 3.4)
        k = math.sqrt(max(1 - t**2.3, 0.0))
        for i in range(n):
            off = -math.pi + math.tau * i / n
            r = (WALL + 0.12 * math.sin(off * 2 + 1)) * k
            x, y = polar(cx, off, r)
            push = rough((x * 0.45, y * 0.45, z * 0.45), 0.75) * ease(z, 1.2, 4.0) + rough((x * 1.5, y * 1.5, z * 1.5), 0.1 + 0.28 * ease(z, 2.2, 5)) + rough((x * 4.5, y * 4.5, z * 4.5), 0.03 + 0.1 * ease(z, 2.4, 5))
            push *= ease(k, 0.0, 0.25)
            for a in niches:
                near = (off - a + math.pi) % math.tau - math.pi
                if abs(near) < 0.04:
                    push += 0.27 * niche_shape(near * WALL, z, 0.17, 1.27, 1.78)
            x, y = polar(cx, off, r + push)
            flat = 1 - ease(math.hypot(x - cx, y - lid), 1.2, 2.5) if z > 7 else 0
            verts.append((x, y, low_ * flat + (1 - flat) * z + (1 - flat) * (0.35 * rough((x * 0.5, y * 0.5, 7), 1.0) + 0.3 * rough((x * 1.6, y * 1.6, 3), 1.0)) * ease(t, 0.2, 0.9)))
    # The very top of it.
    verts.append((cx, MIDDLE, sum(v[2] for v in verts[-n:]) / n))
    top = (len(levels) - 1) * n
    faces += [(top + i, top + (i + 1) % n, len(verts) - 1) for i in range(n)]
    gap = lambda off, z: abs(off) < 0.36 and z < 3.1
    for j in range(len(levels) - 1):
        for i in range(n):
            if gap(-math.pi + math.tau * (i + 0.5) / n, levels[j]):
                continue
            q = (i + 1) % n
            faces.append((j * n + i, j * n + q, (j + 1) * n + q, (j + 1) * n + i))
    mesh("cavern", verts, faces, mat, smooth=True)
    square(cx)
    ring(cx, mat, edge_at)


def ring(cx, mat, edge):
    """The ledge that goes all the way round, and the hole."""
    n, m = 900, 34
    verts, faces = [], []
    for i in range(n + 1):
        off = math.pi * (2 * i / n - 1)
        e = edge(off)
        wall = WALL + 0.35
        for j in range(m + 1):
            t = j / m
            if t < 0.7:
                r = wall + (e + 0.16 - wall) * t / 0.7
                z = 0.0
            else:
                # It is round at the edge, worn by something, and then it goes down.
                a = (t - 0.7) / 0.3 * math.pi / 2
                r, z = e + 0.16 * (1 - math.sin(a)), -0.16 * (1 - math.cos(a))
            x, y = polar(cx, off, r)
            verts.append((x, y, z + rough((x * 1.3, y * 1.3, 2), 0.05) + rough((x * 5, y * 5, 4), 0.013)))
        for k in range(1, 26):
            down = 0.16 + 9.5 * (k / 25) ** 1.7
            x, y = polar(cx, off, e + 0.02 * k + rough((math.sin(off) * 9, math.cos(off) * 9, down * 0.8), 0.25) * min(k / 4, 1))
            verts.append((x, y, -down))
    w = m + 26
    for i in range(n):
        for j in range(w - 1):
            faces.append((i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j))
    mesh("ledge", verts, faces, mat, smooth=True)


def square(cx):
    """Black oak, in a frame of squared stone. He has knelt on the other side of it."""
    from rock_of_the_cellar import black_wood, hewn

    x, y = cx, sum(place("square")[1]) / 2
    low = place("square")[2][0]
    pale = hewn("squared")
    s, f = 0.75, 0.3
    for a, b, c, d in ((-s - f, s + f, -s - f, -s), (-s - f, s + f, s, s + f), (-s - f, -s, -s, s), (s, s + f, -s, s)):
        long = max(b - a, d - c)
        parts = round(long / 0.52)
        for k in range(parts):
            p, q = k / parts, (k + 1) / parts
            u = (a + (b - a) * p + 0.004, a + (b - a) * q - 0.004) if b - a > d - c else (a, b)
            v = (c, d) if b - a > d - c else (c + (d - c) * p + 0.004, c + (d - c) * q - 0.004)
            FLOOR.box("frame", (x + u[0], x + u[1]), (y + v[0], y + v[1]), (low - 0.09, low + 0.5), pale, 0.012, rough=0.004, seed=k + int(a * 10))
    for k in range(5):
        w = 2 * s / 5
        FLOOR.box("lid", (x - s + k * w + 0.004, x - s + (k + 1) * w - 0.004), (y - s, y + s), (low - 0.07, low), black_wood(False), 0.008, rough=0.002, seed=k)
    iron_ = plain("black-iron", (0.03, 0.028, 0.027), 0.55, 0.8, 0.3)
    for v in (-0.45, 0.45):
        FLOOR.box("strap", (x - s + 0.02, x + s - 0.02), (y + v - 0.06, y + v + 0.06), (low - 0.094, low - 0.069), iron_, 0.006)
        for k in range(7):
            FLOOR.lathe("nail", (x - s + 0.12 + k * 0.21, y + v, low - 0.094), [(0.026, 0), (0.022, -0.012), (0.004, -0.02)], iron_, 12)


JAMB = 3.45


def portal(cx):
    """Where the passage ends. There is a niche on each side of the way out."""
    from bisect import bisect

    ways = [(-3, 1.2, 2.35), (-1.0, 1.6, 2.5), (0.6, 2.5, 2.75), (1.9, 3.25, 3.0), (2.9, 3.42, 3.05), (3.1, 3.36, 3.0), (JAMB, 2.72, 2.72), (3.62, 2.66, 2.68), (3.8, 2.72, 2.72), (4.1, 3.0, 3.0)]

    def along(y, k):
        i = min(max(bisect([w[0] for w in ways], y) - 1, 0), len(ways) - 2)
        a, b = ways[i], ways[i + 1]
        t = min(max((y - a[0]) / (b[0] - a[0]), 0), 1)
        return a[k] + (b[k] - a[k]) * (t * t * (3 - 2 * t) if i < 4 or i > 6 else t)

    (lx, _, lz), (rx, _, _) = place("nearLeft"), place("nearRight")
    spots = [sum(lx) / 2, sum(rx) / 2]

    def dent(p):
        if not 2.95 < p.y < 3.6:
            return Vector()
        return Vector((0, 0.3, 0)) * max(niche_shape(p.x - x, p.z, 0.155, lz[0] - 0.02, lz[1] + 0.03) for x in spots)

    soot = tuple((x, 3.3, lz[1] + 0.1) for x in spots)
    bore("portal", steps(-3, 4.1, 0.05, [(3.08, 3.5)], 0.008), lambda y: along(y, 1), lambda y: along(y, 2), lambda y: cx, rock("hill", 2.3, soot), [dent], 420)
    height = lambda x, y: rough((x * 1.3, y * 1.3, 2), 0.05) + rough((x * 5, y * 5, 4), 0.013) + 0.02
    ground("platform", span(cx - 3.9, cx + 3.9, 0.04), span(-3, 4.0, 0.04), lambda x, y: height(x, y) - 0.05 * ease(y, 3.0, 3.9), rock("hill", 2.3))
    return spots, lz, height


def pit(see):
    X = 400.0
    cavern(X)
    spots, lz, height = portal(X)
    for x, group in zip(spots, ("a2", "fire")):
        y = 3.3 + 0.17
        stand((x, y, lz[0] - 0.02), True, group, 0.13)
        small_flame((x, y, lz[0] - 0.02 + 0.145), group, 0.04)
    far(X)
    wet = see["water"]
    brim = MIDDLE - EDGE
    if wet == "thread":
        thread([(X + 0.1, -0.6), (X + 0.35, 0.8), (X + 0.2, 1.9), (X + 0.52, 2.9), (X + 0.36, 3.7), (X + 0.45, brim - 0.16)], height, 0.07)
        hound.hound("standing", (398.5, 3.7, 0.0), math.radians(-14), ((0.33, 0, 0.3), 0.1, 0.85), 1.0, True)
    elif wet == "sheet":
        ground("film", span(X - 3.4, X + 3.4, 0.05), span(-2.5, brim + 0.1, 0.05), lambda x, y: max(height(x, y), 0) * 0.25 + 0.035 - 0.3 * ease(y, brim - 0.18, brim + 0.15), film())
        hound.hound("standing", (398.62, 3.35, 0.0), math.radians(-52), ((0.15, 0, 0.79), 0.0, -0.12), 1.0, True, step=0.13)
    elif wet == "high":
        torrent(span(X - 3.4, X + 3.4, 0.05), span(-2.5, brim + 0.5, 0.045), 0.3, 0.55, drop=lambda x, y: 2.6 * ease(y, brim - 0.35, brim + 0.8))
        hound.hound("standing", (398.62, 3.3, 0.0), math.radians(-70), ((0.15, 0, 0.79), -0.1, -0.1), 1.0, True)
    else:
        # His chin is over the edge, and he looks down.
        hound.dog((398.86, 4.66), (398.3, 3.55), True)
        for o in hound.lying():
            o.matrix_world = Matrix.Translation((0, 0, 0.045)) @ o.matrix_world
    show_hand("pit", see["hand"])


def far(cx, where=("b", "b2")):
    """Six on each side. From here they are only lights."""
    for side, group in zip((1, -1), where):
        for a in NICHES:
            x, y = polar(cx, math.radians(side * a), WALL + 0.06)
            stand((x, y, 1.27), True, group, 0.12)
            small_flame((x, y, 1.27 + 0.135), group, 0.06, 40)


def narrow(see):
    """Halfway round, where it is narrowest."""
    import bpy

    cx = 499.15 + WALL
    off0 = math.pi / 2
    # The same round room, turned so that he walks away from us along the wall.
    wider = lambda off: 0.68 * math.exp(-(((math.sin(off0 - off) * EDGE - 3.0) / 1.1) ** 2))
    here = lambda off: edge_at(off) + wider(off)
    (nx, ny, nz) = place("ledgeNiche")
    mid, wide = sum(ny) / 2, (ny[1] - ny[0]) / 2
    (tx, ty, tz) = place("tooth")
    rows, columns = 290, 760
    verts, faces = [], []
    for j in range(rows + 1):
        z = -0.1 + 7.9 * (j / rows) ** 1.35
        for i in range(columns + 1):
            # Even steps along the wall, and smaller ones where we look at it from near.
            round_ = -0.3 + 2.1 * i / columns
            r = WALL - 0.35 * ease(z, 2.0, 4.5) ** 2 - 3.2 * ease(z, 4.0, 9.5) ** 2
            x, y = cx - r * math.cos(round_), r * math.sin(round_)
            out = Vector((-(cx - x), y, 0)).normalized()
            push = rough((x * 0.8, y * 0.8, z * 0.8), 0.1) + rough((x * 2.5, y * 2.5, z * 2.5), 0.05)
            push += 0.28 * niche_shape(y - mid, z, wide, nz[0] - 0.02, nz[1] + 0.05)
            # A tooth of rock, at the height of a waistcoat.
            lean = y - sum(ty) / 2, z - sum(tz) / 2
            tooth = math.hypot((lean[0] + rough((z * 5, y * 5, 6), 0.05)) / 0.24, (lean[1] + 0.02) / (0.14 if lean[1] > 0 else 0.5))
            push -= 0.27 * ease(1 - tooth, 0.0, 0.85) * (1 + rough((y * 7, z * 7, 2), 0.45))
            verts.append(Vector((x, y, z)) + out * push)
    w = columns + 1
    for j in range(rows):
        for i in range(columns):
            faces.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i))
    mat = rock("hill", 2.2, ((sum(nx) / 2 + 0.05, mid, nz[1] + 0.1),))
    mesh("wall", verts, faces, mat, smooth=True)
    before = set(bpy.data.objects)
    ring(0.0, mat, here)
    for o in set(bpy.data.objects) - before:
        # In `polar` the entrance is towards -y. Here it lies behind us.
        o.matrix_world = Matrix.Translation((cx, 0, 0)) @ Matrix.Translation((0, 0, 0)) @ Matrix.Translation((0, -MIDDLE, 0)) @ o.matrix_world
    stand((sum(nx) / 2 - 0.03, mid, nz[0]), see["candle"], "b")
    show_hand("narrow", see["hand"])


def above(see):
    X = 600.0
    cavern(X)
    far(X)
