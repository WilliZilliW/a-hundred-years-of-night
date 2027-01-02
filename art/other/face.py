"""The house from outside, as it stands in the middle of the plain: round, with turrets like flames, and under a red ring.

It is built by itself, round the origin of its own front: `u` goes along the curve of the wall, and `d` out from it.
"""

import math
import random

import green

green.use("study")
import bpy
import kit
import shell
from green import Stone
from kit import Frame, Nodes, lamp, mesh, plain, reset, rough, stone, wood
from mathutils import Matrix, Vector
from shapes import HAND, lofted

FLOOR = Frame()
R = 11.0  # of the round wall
TOP = 8.6
EYE, FOCAL, HORIZON = (1.25, -11.6, 1.05), 1040, 905

# u0, u1, z0, z1 of every opening.
ENTRANCE = (-4.5, -2.1, 0.95, 4.35)
GARDEN = (2.55, 3.85, 0.42, 2.95)
SLIT = (5.0, 5.55, 1.95, 2.7)
EMPTY_ROOM = (2.35, 3.95, 5.35, 7.1)
HERS = (-1.95, -0.85, 5.45, 6.95)
LANDING = (0.35, 1.3, 5.45, 6.95)
LOW = (-0.6, 0.4, 1.9, 3.5)


def bent(u, d, z):
    """A point on the wall. `d` goes out of it, towards whoever looks."""
    a = u / R
    return Vector(((R + d) * math.sin(a), R - (R + d) * math.cos(a), z))


class Wall(Frame):
    """Builds things on a flat piece of the curve, round the place `u`."""

    def __init__(self, u):
        super().__init__(None)
        a = u / R
        at = bent(u, 0, 0)
        # Local x goes along the wall, and local y into it.
        self.matrix = Matrix.Translation(at) @ Matrix.Rotation(a, 4, "Z")
        self.wall = "front"


def centred(o):
    u = (o[0] + o[1]) / 2
    w = (o[1] - o[0]) / 2
    return Wall(u), w, o[2], o[3]


def ashlar(name, at, seed, wide=(0.55, 1.15), high=0.42, z=(0.0, TOP), span=(-math.radians(80) * R, math.radians(80) * R), radius=None, holes=()):
    """Dressed stones in courses, each a little different, round a tower or along the front."""
    rng = random.Random(seed)
    mat = stone("dressed")
    verts, faces = [], []
    place = at
    level, row = z[0], 0
    while level < z[1] - 0.05:
        h = high * rng.uniform(0.82, 1.15)
        top = min(level + h, z[1])
        u = span[0] - rng.uniform(0, 0.6)
        while u < span[1]:
            w = rng.uniform(*wide)
            a, b = u + 0.008, u + w - 0.008
            c, e = level + 0.008, top - 0.008
            mid, half = (a + b) / 2, (c + e) / 2
            u += w
            pieces = [(a, b, c, e)]
            for o in holes:
                cut = []
                for p in pieces:
                    if p[1] <= o[0] or p[0] >= o[1] or p[3] <= o[2] or p[2] >= o[3]:
                        cut.append(p)
                        continue
                    if p[0] < o[0] - 0.02:
                        cut.append((p[0], o[0], p[2], p[3]))
                    if p[1] > o[1] + 0.02:
                        cut.append((o[1], p[1], p[2], p[3]))
                    inner = (max(p[0], o[0]), min(p[1], o[1]))
                    if p[3] > o[3] + 0.02:
                        cut.append((*inner, o[3], p[3]))
                    if p[2] < o[2] - 0.02:
                        cut.append((*inner, p[2], o[2]))
                pieces = cut
            out = rng.uniform(-0.012, 0.022)
            for p in pieces:
                n = max(1, int((p[1] - p[0]) / 0.5))
                for k in range(n):
                    x0, x1 = p[0] + (p[1] - p[0]) * k / n, p[0] + (p[1] - p[0]) * (k + 1) / n
                    i = len(verts)
                    verts += [place(x0, -0.3, p[2]), place(x1, -0.3, p[2]), place(x1, -0.3, p[3]), place(x0, -0.3, p[3])]
                    verts += [place(x0, out, p[2]), place(x1, out, p[2]), place(x1, out, p[3]), place(x0, out, p[3])]
                    faces += [(i + 4, i + 5, i + 6, i + 7), (i, i + 4, i + 7, i + 3), (i + 5, i + 1, i + 2, i + 6), (i + 7, i + 6, i + 2, i + 3), (i, i + 1, i + 5, i + 4)]
        level = top
        row += 1
    return mesh(name, verts, faces, mat, bevel=0.014)


def body():
    holes = [ENTRANCE, GARDEN, SLIT, EMPTY_ROOM, HERS, LANDING, LOW]
    # Round heads are made by themselves, so the holes are square here.
    ashlar("front", bent, 4, holes=holes)
    # It is dark behind the joints, and behind the openings.
    dark = plain("joints", (0.02, 0.02, 0.02), 1.0)
    grid = [[tuple(bent(u, -0.2, z)) for u in green.arc(-15, 15, 90)] for z in (-0.2, 0.9)]
    n = 200
    us = sorted({*green.arc(-15.2, 15.2, 70), *[v for h in holes for v in h[:2]]})
    zs = sorted({-0.2, TOP, *[v for h in holes for v in h[2:]]})
    verts, faces = [], []
    for a, b in zip(us, us[1:]):
        for c, e in zip(zs, zs[1:]):
            mu, mz = (a + b) / 2, (c + e) / 2
            if any(h[0] < mu < h[1] and h[2] < mz < h[3] for h in holes):
                continue
            i = len(verts)
            verts += [bent(a, -0.1, c), bent(b, -0.1, c), bent(b, -0.1, e), bent(a, -0.1, e)]
            faces.append((i, i + 1, i + 2, i + 3))
    mesh("behind-joints", verts, faces, dark)
    for name, z, d, h in (("plinth", 0.0, 0.16, 0.36), ("string", 4.72, 0.1, 0.17), ("cornice", TOP - 0.34, 0.16, 0.16), ("cornice", TOP - 0.18, 0.28, 0.2)):
        ring(name, z, d, h, gap=(GARDEN[0] - 0.1, GARDEN[1] + 0.1) if name == "plinth" else None)
    parapet()


def ring(name, z, d, h, gap=None, span=(-15, 15)):
    """A band of stones round the whole wall."""
    mat = stone("dressed")
    u = span[0]
    rng = random.Random(f"{name}{z}")
    while u < span[1]:
        w = rng.uniform(0.9, 1.3)
        if not gap or u + w < gap[0] or u > gap[1]:
            wall = Wall(u + w / 2)
            wall.box(name, (-w / 2 + 0.006, w / 2 - 0.006), (-0.2, d + rng.uniform(-0.008, 0.008)), (z, z + h), mat, 0.02, seed=u)
        u += w


def parapet():
    """Low, with a coping of long stones. Over the garden door one of them is missing."""
    mat = stone("dressed")
    rng = random.Random(8)
    u = -14.6
    k = 0
    while u < 15:
        w = 1.42
        wall = Wall(u + w / 2)
        wall.box("parapet", (-w / 2, w / 2), (-0.12, 0.1), (TOP, TOP + 0.55), mat, 0.02, seed=k)
        gone = abs(u + w / 2 - sum(GARDEN[:2]) / 2) < 0.75
        if not gone:
            wall.box("coping", (-w / 2 + 0.008, w / 2 - 0.008), (-0.2, 0.2), (TOP + 0.55, TOP + 0.78), mat, 0.03, seed=k)
        else:
            # The lead that it lay on.
            wall.box("bed", (-w / 2 + 0.05, w / 2 - 0.05), (-0.08, 0.07), (TOP + 0.55, TOP + 0.566), plain("lead", (0.1, 0.11, 0.12), 0.6), 0.003)
        u += w
        k += 1


def flame(at, size, seed, lean=0.0):
    """A pinnacle. From far off they look like fire that stands still."""
    rng = random.Random(seed)
    x, y, z = at
    rings = []
    turn = rng.uniform(0, math.tau)
    for j in range(40):
        t = j / 39
        r = size * 0.2 * (math.sin(math.pi * min(1, (t * 1.05 + 0.06) ** 0.62)) ** 0.9 * (1 - t) ** 0.25 + 0.06 * (1 - t))
        sway = size * (0.13 * math.sin(t * 5.2 + turn) * t + 0.14 * lean * t * t)
        side = size * 0.09 * math.sin(t * 4.1 + turn * 2) * t
        row = []
        for i in range(28):
            a = i / 28 * math.tau
            # Three tongues, twisted round each other.
            tongue = 1 + 0.26 * math.cos(3 * a + t * 6.5 + turn) * (0.35 + 0.65 * t)
            row.append((x + sway + r * tongue * math.cos(a), y + side + r * tongue * math.sin(a), z + size * 1.25 * t))
        rings.append(row)
    lofted("flame", rings, stone("dressed"))


def turret(u, d, r, high, seed, size=2.6):
    """Round, and set against the wall."""
    at = bent(u, d, 0)
    place = lambda v, out, z: Vector((at.x + (r + out) * math.sin(v / r), at.y - (r + out) * math.cos(v / r), z))
    windows = [(-0.2, 0.2, high - 2.0, high - 0.95), (-0.16, 0.16, high * 0.46, high * 0.46 + 1.0)]
    ashlar("turret", place, seed, (0.45, 0.8), 0.4, (0, high), (-math.pi * r, math.pi * r), holes=windows)
    mat = stone("dressed")
    FLOOR.lathe("turret-dark", (at.x, at.y, 0), [(r - 0.1, 0), (r - 0.1, high)], plain("joints", (0.02, 0.02, 0.02), 1.0), 40)
    FLOOR.lathe("turret-foot", (at.x, at.y, 0), [(r + 0.2, 0), (r + 0.2, 0.3), (r + 0.08, 0.42), (r - 0.05, 0.42)], mat, 48)
    FLOOR.lathe("turret-top", (at.x, at.y, high - 0.2), [(r - 0.1, 0), (r + 0.1, 0.04), (r + 0.26, 0.2), (r + 0.3, 0.36), (r + 0.12, 0.4), (r + 0.05, 0.42)], mat, 48)
    # The roof goes in and out like the neck of a bottle, and ends in a flame.
    roof = [(r + 0.06, 0.0), (r * 0.98, 0.2), (r * 0.82, 0.55), (r * 0.56, 0.95), (r * 0.42, 1.35), (r * 0.36, 1.7), (r * 0.4, 1.82), (r * 0.3, 1.95)]
    FLOOR.lathe("turret-roof", (at.x, at.y, high + 0.2), roof, mat, 48)
    flame((at.x, at.y, high + 2.05), size, seed)
    for k in range(6):
        a = k / 6 * math.tau + 0.4
        flame((at.x + (r + 0.12) * math.cos(a), at.y + (r + 0.12) * math.sin(a), high + 0.2), size * 0.42, seed * 10 + k)


def opening(o, deep=0.5, arched=False, mould=True):
    """The four sides of a hole in the wall, and a moulding round it."""
    wall, w, z0, z1 = centred(o)
    mat = stone("dressed")
    wall.box("jamb", (-w - 0.02, -w + 0.0), (-deep, 0.0), (z0, z1), mat, 0.004)
    wall.box("jamb", (w, w + 0.02), (-deep, 0.0), (z0, z1), mat, 0.004)
    wall.box("head", (-w, w), (-deep, 0.0), (z1, z1 + 0.02), mat, 0.004)
    wall.box("foot", (-w, w), (-deep, 0.02), (z0 - 0.02, z0), mat, 0.004)
    if mould:
        for a, b in ((-w - 0.2, -w - 0.01), (w + 0.01, w + 0.2)):
            wall.box("casing", (a, b), (-0.05, 0.075), (z0 - 0.02, z1 + (0.0 if arched else 0.2)), mat, 0.02)
        if not arched:
            wall.box("casing-top", (-w - 0.28, w + 0.28), (-0.05, 0.11), (z1 + 0.01, z1 + 0.25), mat, 0.03)
    return wall, w, z0, z1


def window(o, bars=0, torn=False, lit=None, shut=False):
    wall, w, z0, z1 = opening(o)
    mat = stone("dressed")
    wall.box("sill", (-w - 0.28, w + 0.28), (-0.1, 0.17), (z0 - 0.17, z0), mat, 0.025)
    pane = kit.pane("night")
    if lit:
        e = wall.box("lit", (-w, w), (-0.36, -0.355), (z0, z1), kit.lit("her-window", green.WARM, lit), 0)
        e.lightgroup = "b"
    else:
        wall.box("glass", (-w, w), (-0.36, -0.35), (z0, z1), pane, 0)
    timber = wood("dark", "z")
    for x in (-w, -0.025, w - 0.05):
        wall.box("sash", (x, x + 0.05), (-0.35, -0.29), (z0, z1), timber, 0.006)
    for z in (z0, (z0 + z1) / 2 - 0.03, z1 - 0.05):
        wall.box("sash", (-w, w), (-0.35, -0.285), (z, z + 0.05), timber, 0.006)
    for k in range(bars):
        x = -w + 2 * w * (k + 1) / (bars + 1)
        wall.rod("bar", (x, -0.14, z0), (x, -0.14, z1), 0.022, kit.iron(), 12)
    if torn:
        # Two of them have been pulled out of the sill, and one is not there.
        for k, (x, a, b) in enumerate(((-w * 0.5, 0.45, 0.2), (0.02, 0.62, -0.25))):
            wall.rod("bar-end", (x, -0.14, z1), (x + 0.04 * (1 - 2 * k), -0.1, z1 - 0.4), 0.022, kit.iron(), 12)
            wall.rod("bar-end", (x + 0.04 * (1 - 2 * k), -0.1, z1 - 0.4), (x + b, a * 0.35, z1 - 0.85), 0.022, kit.iron(), 12)
        wall.rod("bar", (w * 0.55, -0.14, z0), (w * 0.55, -0.14, z1), 0.022, kit.iron(), 12)


def great_entrance(state):
    """Wide enough for a coach, and never used. It has two leaves, and steps before it."""
    wall, w, z0, z1 = opening(ENTRANCE, 0.75, mould=False)
    mat = stone("dressed")
    for i in range(5):
        wall.box("step", (-w - 0.5 - 0.3 * i, w + 0.5 + 0.3 * i), (-0.2, 0.55 + 0.38 * i), (z0 - 0.19 * (i + 1), z0 - 0.19 * i), mat, 0.02, seed=i)
    # Columns, and over them two flames that lean towards each other.
    for s in (-1, 1):
        x = s * (w + 0.34)
        wall.box("base", (x - 0.26, x + 0.26), (-0.02, 0.5), (z0, z0 + 0.36), mat, 0.03)
        wall.lathe("column", (x, 0.24, z0 + 0.36), [(0.22, 0), (0.23, 0.05), (0.18, 0.1), (0.175, 1.2), (0.155, 2.7), (0.2, 2.76), (0.23, 2.86), (0.24, 2.92)], mat, 32)
        wall.box("capital", (x - 0.28, x + 0.28), (-0.02, 0.52), (z0 + 3.28, z0 + 3.45), mat, 0.03)
    wall.box("lintel", (-w - 0.66, w + 0.66), (-0.05, 0.56), (z1 + 0.05, z1 + 0.32), mat, 0.04)
    wall.box("lintel", (-w - 0.56, w + 0.56), (-0.05, 0.46), (z1 - 0.02, z1 + 0.06), mat, 0.02)
    for s in (-1, 1):
        at = wall.world(s * (w * 0.62), 0.25, z1 + 0.32)
        flame(tuple(at), 1.35, 50 + s, -s * 1.1)
    at = wall.world(0, 0.25, z1 + 0.32)
    flame(tuple(at), 1.9, 57)
    before = set(bpy.data.objects)
    for s in (-1, 1):
        mine = set(bpy.data.objects)
        timber = wood("door", "z")
        lo, hi = sorted((0.006 * s, s * (w - 0.004)))
        for k in range(4):
            a = lo + (hi - lo) * k / 4
            wall.box("leaf", (a + 0.003, a + (hi - lo) / 4 - 0.003), (-0.62, -0.54), (z0 + 0.01, z1 - 0.01), timber, 0.006, seed=k)
        for z in (z0 + 0.35, z0 + 1.55, z1 - 0.55):
            wall.box("strap", (lo, hi), (-0.54, -0.515), (z, z + 0.13), kit.iron(), 0.006)
            for k in range(7):
                x = lo + (hi - lo) * (k + 0.5) / 7
                wall.lathe("stud", (x, -0.515, z + 0.065), [(0.032, 0), (0.026, 0.016), (0.001, 0.024)], kit.iron(), 12, "y").scale.y = -1
        ring_ = [(s * 0.2 + 0.1 * math.sin(t), -0.49, z0 + 1.25 + 0.1 * math.cos(t)) for t in [i / 20 * math.tau for i in range(21)]]
        for a, b in zip(ring_, ring_[1:]):
            wall.rod("ring", a, b, 0.016, kit.iron(), 8)
        if state == "open":
            hinge = wall.world(s * w, -0.58, 0)
            green.turn_about(set(bpy.data.objects) - mine, hinge, math.radians(s * -74))
    del before
    # Inside there is nothing at all.
    Stone.on = False
    wall.box("blackness", (-w - 1.2, w + 1.2), (-3.2, -3.1), (z0 - 0.5, z1 + 0.6), plain("nothing", (0.0, 0.0, 0.0), 1.0, 0, 0), 0)
    for x in (-w - 1.2, w + 1.1):
        wall.box("blackness", (x, x + 0.1), (-3.2, -0.76), (z0 - 0.5, z1 + 0.6), plain("nothing", (0.0, 0.0, 0.0), 1.0, 0, 0), 0)
    wall.box("blackness", (-w - 1.2, w + 1.2), (-3.2, -0.76), (z1 + 0.05, z1 + 0.6), plain("nothing", (0.0, 0.0, 0.0), 1.0, 0, 0), 0)
    Stone.on = True
    wall.box("hall-floor", (-w - 1.2, w + 1.2), (-3.2, -0.5), (z0 - 0.3, z0), mat, 0)


def garden_door():
    """The one that he has braced from the other side. It has been pushed in from this one."""
    wall, w, z0, z1 = opening(GARDEN, 0.45)
    timber = wood("door", "z")
    for k in range(6):
        a = -w + 2 * w * k / 6
        # It bends inward in the middle, as far as the boards behind it let it.
        give = -0.1 * math.sin(math.pi * (k + 0.5) / 6)
        wall.box("plank", (a + 0.004, a + 2 * w / 6 - 0.004), (-0.3 + give, -0.24 + give), (z0 + 0.01, z1 - 0.01), timber, 0.006, turn=(0.012 * (k - 2.5), "Z", (a + w / 6, -0.27, 0)), seed=k)
    for z in (z0 + 0.35, z0 + 1.2, z1 - 0.5):
        wall.box("ledge", (-w + 0.05, w - 0.05), (-0.31, -0.26), (z, z + 0.15), wood("door", "x"), 0.006)
    rng = random.Random(5)
    # What has been at it has left its marks as high as a man's chest.
    for k in range(13):
        x, z = rng.uniform(-w + 0.1, w - 0.15), rng.uniform(z0 + 0.35, z0 + 1.5)
        wall.beam("scratch", (x, -0.262, z), (x + rng.uniform(0.03, 0.14), -0.262, z - rng.uniform(0.2, 0.5)), 0.014, 0.006, plain("raw-wood", (0.6, 0.5, 0.34), 0.9), 0)
    wall.box("threshold", (-w - 0.5, w + 0.5), (-0.1, 0.9), (z0 - 0.2, z0), stone("dressed"), 0.02)
    wall.box("threshold", (-w - 0.75, w + 0.75), (-0.1, 1.3), (z0 - 0.42, z0 - 0.2), stone("dressed"), 0.02)
    # The stone that fell, right across it. It has broken where it struck.
    mat = stone("dressed")
    tilt = math.radians(4)
    wall.box("coping-a", (-0.98, 0.12), (0.42, 0.84), (z0 + 0.0, z0 + 0.25), mat, 0.03, turn=(tilt, "Z", (0, 0.6, 0)), rough=0.012)
    wall.box("coping-b", (0.17, 0.72), (0.5, 0.92), (z0 - 0.01, z0 + 0.24), mat, 0.03, turn=(-0.2, "Z", (0.4, 0.7, 0)), rough=0.014)
    for k in range(9):
        x, d, s = rng.uniform(-0.6, 0.9), rng.uniform(0.9, 1.25), rng.uniform(0.02, 0.07)
        wall.box("chip", (x, x + s * 1.6), (d, d + s), (z0 - 0.2, z0 - 0.2 + s), mat, 0.006, turn=(rng.uniform(0, 3), "Z", (x, d, 0)), rough=s * 0.25, seed=k)


def rose_and_pipe():
    """Where the pipe was, and what is left of the rose that held it."""
    wall = Wall(4.45)
    metal = plain("lead", (0.1, 0.11, 0.12), 0.6)
    for z in (4.2, 7.4):
        wall.box("bracket", (-0.1, 0.1), (0.0, 0.05), (z, z + 0.1), metal, 0.008)
        wall.rod("hook", (0.0, 0.04, z + 0.05), (0.05, 0.2, z + 0.02), 0.014, metal, 8)
    wall.lathe("pipe-end", (0, 0.12, 7.75), [(0.085, 0), (0.09, 0.5), (0.07, 0.5), (0.06, 0.1)], metal, 24)
    rng = random.Random(21)
    bark = plain("rose-bark", (0.12, 0.08, 0.05), 0.9)
    # It has been torn off at the knee, and has not grown again here.
    for k in range(5):
        a = rng.uniform(-0.5, 0.5)
        p = [(a * 0.3, 0.25, 0.0)]
        for _ in range(4):
            q = p[-1]
            p.append((q[0] + rng.uniform(-0.1, 0.1) + a * 0.15, q[1] + rng.uniform(-0.06, 0.06), q[2] + rng.uniform(0.1, 0.22)))
        for m, (i, j) in enumerate(zip(p, p[1:])):
            wall.rod("rose", i, j, 0.032 - 0.005 * m, bark, 10)
            if m:
                wall.lathe("thorn", j, [(0.014, 0), (0.001, 0.05)], bark, 6, "x")
    # One leaf, close to the ground. It is the only thing here that has not been made.
    Stone.on = False
    living = plain("leaf", (0.1, 0.32, 0.05), 0.45)
    wall.rod("leaf-stalk", (0.06, 0.26, 0.05), (0.15, 0.34, 0.17), 0.007, living, 8)
    grid = []
    for j in range(9):
        t = j / 8
        half = 0.062 * math.sin(math.pi * min(t * 1.06, 1)) ** 0.8
        grid.append([(0.15 + 0.17 * t, 0.34 + 0.05 * t + s * half * 0.5, 0.17 + 0.075 * math.sin(t * 2.6) + s * half * 0.75 - 0.012 * (1 - abs(s))) for s in (-1, -0.5, 0, 0.5, 1)])
    wall.sheet("leaf", grid, living, 0.003)
    Stone.on = True


def plain_ground():
    """Dust, as far as the mountains, and those stand in a ring round it."""
    Stone.on = False
    ground = plain("plain", (0.07, 0.05, 0.045), 1.0, 0, 0.4)
    grid = []
    for j in range(90):
        y = -14 + 1.075**j * 1.2 - 1.2
        grid.append([(x := (i / 60 - 1) * (26 + (y + 14) * 1.5), y, -0.02 + rough((x * 0.25, y * 0.25, 1), 0.16) * min(1, max(0, abs(math.hypot(x, y - R) - R) - 0.4)) + rough((x * 0.03, y * 0.03, 5), 1.6) * min(1, max(0, y - 30) / 60)) for i in range(121)])
    FLOOR.sheet("plain", grid, ground)
    for far, high, seed, veil in ((430, 82, 3, 0.05), (640, 205, 7, 0.13)):
        rock = veiled(f"mountain-{seed}", veil)
        grid = []
        for j in range(26):
            t = j / 25
            row = []
            for i in range(261):
                a = math.radians(-68 + 136 * i / 260)
                # They are steep, like everything that nobody has ever climbed.
                top = high * (0.62 + 0.75 * abs(rough((a * 5, seed, 0), 1.0)) + 0.34 * abs(rough((a * 17, seed, 2), 1.0)) + 0.1 * rough((a * 60, seed, 4), 1.0))
                r = far + 90 * (t - 0.5) + 26 * rough((a * 14, t * 3, seed), 1.0)
                row.append((r * math.sin(a), r * math.cos(a), -4 + top * t ** 0.8 + 8 * rough((a * 40, t * 6, seed), 1.0) * t))
            grid.append(row)
        FLOOR.sheet("mountains", grid, rock)
    shapes_among_them(veiled("shape", 0.115))
    Stone.on = True


def veiled(name, veil):
    """Rock with so much of the red haze before it."""
    n = Nodes(name)
    spots = n.noise(n.geo.outputs["Position"], 0.03, 6, 0.6)
    return n.finish(n.mix(spots, (0.07, 0.045, 0.045), (0.02, 0.015, 0.016)), 1.0, **{"Emission Color": (1.0, 0.17, 0.09), "Emission Strength": veil})


def shapes_among_them(rock):
    """They are as large as the mountains that they sit among, and one sees them only when one has stopped looking for them."""
    from hound import flesh

    def put(name, limbs, at, size, turn=0.0):
        data = flesh(name, limbs, 0.05)
        data.materials.clear()
        data.materials.append(rock)
        for f in data.polygons:
            f.use_smooth = True
        o = bpy.data.objects.new(name, data)
        bpy.context.scene.collection.objects.link(o)
        o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Scale(size, 4)

    put("beast", green.BEAST, (400, 560, 128), 96, math.radians(-16))
    # One has more arms than one cares to count.
    arms = [[((0, 0, 0), 0.24), ((0, 0, 0.6), 0.2), ((0, 0, 0.95), 0.17)], [((0, 0, 1.05), 0.09), ((0, -0.02, 1.22), 0.13)]]
    for s in (-1, 1):
        for k, (x, z) in enumerate(((0.62, 1.42), (0.74, 1.08), (0.7, 0.66))):
            arms.append([((s * 0.16, 0, 0.9 - 0.08 * k), 0.085), ((s * 0.44, 0, 0.84 + 0.08 * (1 - k)), 0.065), ((s * x, 0, z), 0.05)])
    put("arms", arms, (-452, 620, 176), 92, math.radians(24))


def haze():
    """No day and no night. Somewhere behind the house the ring hangs, and it gives no more light than a stove door does."""
    Stone.on = False
    n = Nodes("red-gloom")
    p = n.geo.outputs["Position"]
    way = n.node("ShaderNodeVectorMath", {0: p}, operation="NORMALIZE").outputs[0]
    z = n.node("ShaderNodeSeparateXYZ", {0: way}).outputs[2]
    drawn = n.node("ShaderNodeVectorMath", {0: way, 1: (3, 3, 9)}, operation="MULTIPLY").outputs[0]
    cloud = n.noise(drawn, 1.7, 7, 0.62, 1.2)
    colour = n.mix(n.value(z, 0.0, 0.62), (0.32, 0.05, 0.028), (0.03, 0.008, 0.012))
    colour = n.mix(n.math("MULTIPLY", n.value(cloud, 0.42, 0.72), 0.6), colour, (0.42, 0.075, 0.035))
    e = n.node("ShaderNodeEmission", {"Color": colour, "Strength": 0.75})
    n.tree.links.new(e.outputs[0], n.node("ShaderNodeOutputMaterial").inputs[0])
    verts, faces = [], []
    for j in range(13):
        b = math.radians(-3 + 93 * j / 12)
        for i in range(61):
            a = math.radians(-90 + 180 * i / 60)
            verts.append((900 * math.cos(b) * math.sin(a), 900 * math.cos(b) * math.cos(a) - 10, 900 * math.sin(b)))
    for j in range(12):
        for i in range(60):
            k = j * 61 + i
            faces.append((k, k + 1, k + 62, k + 61))
    o = mesh("gloom", verts, faces, n.mat, smooth=True)
    o.lightgroup, o.visible_shadow = "fire", False
    # The ring: a dead sun, with a rim of fire.
    at = Vector((372, 622, 372))
    away = (Vector(EYE) - at).normalized()
    side = away.cross(Vector((0, 0, 1))).normalized()
    up = side.cross(away)
    verts = [at + side * r * math.cos(i / 160 * math.tau) + up * r * math.sin(i / 160 * math.tau) for i in range(160) for r in (90, 190)]
    faces = [(2 * i, 2 * i + 1, (2 * i + 3) % 320, (2 * i + 2) % 320) for i in range(160)]
    o = mesh("fire-ring", verts, faces, burning(at))
    o.lightgroup, o.visible_shadow = "fire", False
    at = at + away * 0.5
    verts = [at] + [at + side * 96 * math.cos(i / 64 * math.tau) + up * 96 * math.sin(i / 64 * math.tau) for i in range(64)]
    o = mesh("dead-sun", verts, [(0, i + 1, (i + 1) % 64 + 1) for i in range(64)], plain("dead-sun", (0.004, 0.002, 0.003), 1.0, 0, 0))
    o.visible_shadow = False
    Stone.on = True


def burning(centre):
    """It lies over the haze like a light, and not like a thing: fiercest at the rim, and gone before one can say where."""
    n = Nodes("fire-ring")
    p = n.geo.outputs["Position"]
    far = n.node("ShaderNodeVectorMath", {0: p, 1: tuple(centre)}, operation="DISTANCE").outputs["Value"]
    tongues = n.math("MULTIPLY", n.math("SUBTRACT", n.noise(p, 0.05, 5, 0.65, 1.5), 0.5), 26.0)
    out = n.math("SUBTRACT", n.math("ADD", far, n.math("MULTIPLY", tongues, n.value(far, 96.0, 112.0))), 96.0)
    fall = lambda reach, strength: n.math("MULTIPLY", n.math("EXPONENT", n.math("MULTIPLY", out, -1.0 / reach)), strength)
    glowing = lambda colour, strength: n.node("ShaderNodeEmission", {"Color": colour, "Strength": strength}).outputs[0]
    both = n.node("ShaderNodeAddShader", {0: glowing((1.0, 0.3, 0.09), fall(2.6, 1.7)), 1: glowing((1.0, 0.09, 0.03), fall(15.0, 0.62))}).outputs[0]
    clear = n.node("ShaderNodeBsdfTransparent").outputs[0]
    n.tree.links.new(n.node("ShaderNodeAddShader", {0: both, 1: clear}).outputs[0], n.node("ShaderNodeOutputMaterial").inputs[0])
    return n.mat


def build(time, entrance="shut"):
    reset()
    Stone.on, Stone.glow = True, 1.5
    body()
    for o, settings in ((EMPTY_ROOM, {"torn": True}), (HERS, {"lit": 0.34}), (LANDING, {"bars": 3}), (LOW, {"bars": 4})):
        window(o, **settings)
    wall, w, z0, z1 = opening(SLIT, 0.4)
    wall.box("glass", (-w, w), (-0.3, -0.29), (z0, z1), kit.pane("night"), 0)
    for x in (-w * 0.45, w * 0.45):
        wall.rod("bar", (x, -0.12, z0), (x, -0.12, z1), 0.02, kit.iron(), 12)
    great_entrance(entrance)
    garden_door()
    rose_and_pipe()
    turret(-7.4, -0.3, 1.5, 10.4, 11, 3.2)
    turret(7.7, -0.4, 1.35, 9.6, 12, 2.9)
    turret(-1.4, -4.6, 1.9, 13.2, 13, 4.0)
    turret(4.6, -5.4, 1.2, 12.2, 14, 3.0)
    for u, size in ((-5.3, 1.5), (-3.3, 1.9), (0.7, 1.7), (5.4, 1.6)):
        at = bent(u, 0.0, TOP + 0.75)
        flame(tuple(at), size, int(u * 10) + 100)
    plain_ground()
    haze()

    def lamps():
        facing = lambda a, b: (Vector(b) - Vector(a)).to_track_quat("-Z", "Y").to_euler()
        # What the ring gives, from behind and above, and what the plain gives back.
        at = (-9, 9, 30)
        lamp("ring", "SUN", at, 1.1, green.RED, "fire", turn=facing(at, (2, 0, 0))).data.angle = math.radians(20)
        at = (-16, -20, 9)
        lamp("gloom", "AREA", at, 1500, (1.0, 0.16, 0.07), "fire", turn=facing(at, (0, 1, 3)), shape="RECTANGLE", size=14, size_y=9)
        at = (10, -22, 16)
        lamp("above", "AREA", at, 1300, green.COLD, "still", turn=facing(at, (0, 1, 4)), shape="RECTANGLE", size=12, size_y=10)

    green.relight(lamps)
    for o in bpy.data.objects:
        if o.type == "MESH" and o.name.split(".")[0] in ("lit",):
            o.lightgroup = "b"
        if o.type == "MESH" and o.name.split(".")[0] in ("gloom", "fire-ring", "mountains", "beast", "arms"):
            o.lightgroup = "fire"


def camera(view):
    data = bpy.data.cameras.new(view)
    data.sensor_width, data.sensor_fit = 36, "HORIZONTAL"
    data.lens = FOCAL / 1920 * 36
    data.shift_y = (HORIZON - 540) / 1920
    data.clip_start, data.clip_end = 0.05, 3000
    obj = bpy.data.objects.new(view, data)
    obj.location = EYE
    obj.rotation_euler = (math.radians(90), 0, 0)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.scene.camera = obj
