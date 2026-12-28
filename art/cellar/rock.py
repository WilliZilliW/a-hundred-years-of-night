"""The great cellar itself: living rock, dust, walls, pillars, vaults, and the arch with the steps behind it."""

import math
import random

import borrow
import bpy
import shell  # It measures the study's walls while it loads. After that the layout can be changed.
import kit

kit.LAYOUT = borrow.LAYOUT

import marks
from kit import Frame, Nodes, material, mesh, place, plain, rough, stone
from mathutils import Vector

LEFT, RIGHT, FLOOR = Frame("left"), Frame("right"), Frame()
TOP = borrow.LAYOUT["height"]

# The pillars stand in rows that do not run with the walls. These two are the nearest.
A = Vector((-1.8, 5.275))
ROW, DEEP = Vector((2.95, 0.6)), Vector((-0.9, 3.3))
SPRING, RISE = 2.22, 0.86
# Nine can be seen from the foot of the steps, each of them clear of the others. The player can count them too.
PILLARS = [(0, 0), (1, 0), (1, 1), (2, 1), (1, 2), (3, 2), (1, 3), (2, 3), (3, 3)]


def at(i, j):
    return A + ROW * i + DEEP * j


@material
def living_rock():
    """The floor. Fine light dust lies in every hollow of it, and most of it is hollow."""
    n = Nodes("living-rock")
    p = n.geo.outputs["Position"]
    large, small, fine = n.noise(p, 1.1, 7, 0.62, 0.5), n.noise(p, 9, 8, 0.7), n.noise(p, 190, 3, 0.6)
    rock = n.ramp(large, (0.3, (0.045, 0.044, 0.042)), (0.55, (0.085, 0.082, 0.076)), (0.75, (0.13, 0.125, 0.112)))
    rock = n.mix(n.value(small, 0.52, 0.7, 0, 0.6), rock, (0.03, 0.029, 0.028))
    z = n.node("ShaderNodeSeparateXYZ", {0: p}).outputs[2]
    height = n.math("ADD", z, n.math("MULTIPLY", n.math("SUBTRACT", small, 0.5), 0.022))
    lies = n.value(height, 0.004, 0.017, 1.0, 0.0)
    grey = n.ramp(n.math("ADD", n.math("MULTIPLY", large, 0.6), n.math("MULTIPLY", fine, 0.4)), (0.3, (0.27, 0.265, 0.25)), (0.7, (0.4, 0.392, 0.37)))
    colour = n.mix(lies, rock, grey)
    bump = n.math("MULTIPLY", n.math("ADD", small, n.math("MULTIPLY", fine, 0.12)), n.math("SUBTRACT", 1.06, lies))
    return n.finish(colour, 0.96, bump, 0.6, 0.012)


@material
def dust_layer():
    n = Nodes("dust-layer")
    p = n.geo.outputs["Position"]
    large, fine = n.noise(p, 1.1, 7, 0.62, 0.5), n.noise(p, 190, 3, 0.6)
    grey = n.ramp(n.math("ADD", n.math("MULTIPLY", large, 0.6), n.math("MULTIPLY", fine, 0.4)), (0.3, (0.27, 0.265, 0.25)), (0.7, (0.4, 0.392, 0.37)))
    return n.finish(grey, 0.98, fine, 0.12, 0.004)


@material
def bare_rock():
    """Where something has kept the dust away."""
    n = Nodes("bare-rock")
    p = n.geo.outputs["Position"]
    large, small = n.noise(p, 3, 7, 0.62, 0.5), n.noise(p, 22, 7, 0.7)
    return n.finish(n.ramp(large, (0.3, (0.05, 0.048, 0.045)), (0.7, (0.1, 0.096, 0.088))), 0.9, small, 0.5, 0.008)


@material
def hewn(kind="block"):
    """Stone with the marks of the tool still in it. `squared` is the pale kind that the arch and the stones are made of."""
    n = Nodes(f"hewn-{kind}")
    p = n.place((1, 1, 1), 11)
    turned = n.node("ShaderNodeVectorRotate", {"Vector": p, "Angle": 0.62}, rotation_type="Y_AXIS").outputs[0]
    stretched = n.node("ShaderNodeVectorMath", {0: turned, 1: (9, 9, 62) if kind == "block" else (14, 14, 110)}, operation="MULTIPLY").outputs[0]
    tool = n.noise(stretched, 1.0, 3, 0.5)
    large, small = n.noise(p, 2.4, 7, 0.65), n.noise(p, 17, 8, 0.7)
    light = {"block": 1.0, "squared": 1.75}[kind]
    tone = n.math("ADD", large, n.math("MULTIPLY", n.math("SUBTRACT", n.info.outputs["Random"], 0.5), 0.45 if kind == "block" else 0.16))
    colour = n.ramp(tone, (0.25, (0.05 * light, 0.048 * light, 0.043 * light)), (0.55, (0.125 * light, 0.118 * light, 0.104 * light)), (0.8, (0.2 * light, 0.188 * light, 0.162 * light)))
    colour = n.mix(n.value(small, 0.55, 0.7, 0, 0.5), colour, (0.04 * light, 0.038 * light, 0.035 * light))
    colour = n.mix(n.value(tool, 0.56, 0.7, 0, 0.35), colour, (0.03 * light, 0.028 * light, 0.026 * light))
    height = n.math("ADD", n.math("MULTIPLY", large, 0.7), n.math("ADD", n.math("MULTIPLY", tool, 0.8), n.math("MULTIPLY", small, 0.35)))
    return n.finish(colour, 0.93, height, 0.75 if kind == "block" else 0.4, 0.011 if kind == "block" else 0.005)


# Floor


def relief(x, y):
    """The floor was never laid. It is the hill, cut level by people who were in no hurry."""
    wave = rough((x * 0.8, y * 0.8, 4), 0.02) + rough((x * 2.6, y * 2.6, 9), 0.014) + rough((x * 7, y * 7, 2), 0.006)
    inside = RIGHT.matrix.inverted() @ Vector((x, y, 0))
    by_wall = max(-0.35 - inside.x, inside.x - 2.6, -inside.y - 0.75, 0)
    tx, ty, _ = place("trapdoor")
    by_lid = max(tx[0] - 0.16 - x, x - tx[1] - 0.16, ty[0] - 0.16 - y, y - ty[1] - 0.16, 0)
    calm = min(by_wall / 0.3, by_lid / 0.22, 1)
    return wave * calm


def floor(open_at=None):
    """`open_at` is a hole for the trapdoor: x0, x1, y0, y1."""
    lines = lambda low, high, step, edges: shell.cuts(low, high, step, edges)
    hole = open_at or (0, 0, 0, 0)
    for name, xs, ys in (
        ("floor", lines(-4.4, 5.2, 0.045, hole[:2]), lines(-1.4, 7.0, 0.045, hole[2:])),
        ("floor-far", lines(-9, 9, 0.16, ()), lines(7.0, 21, 0.16, ())),
        ("floor-left", lines(-9, -4.4, 0.16, ()), lines(-1.4, 7.0, 0.16, ())),
    ):
        verts = [(x, y, relief(x, y) if name != "floor-far" or y > 7.01 else relief(x, y)) for y in ys for x in xs]
        faces = []
        w = len(xs)
        for j in range(len(ys) - 1):
            for i in range(w - 1):
                cx, cy = (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2
                if open_at and hole[0] < cx < hole[1] and hole[2] < cy < hole[3]:
                    continue
                faces.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i))
        mesh(name, verts, faces, living_rock(), smooth=True)


def dust_by_wall(empty):
    """Dust along the right wall, with a clean square wherever a stone has been lying. `empty` are their places."""
    u0, u1, d1 = -0.3, 2.55, 0.7
    spots = [place(name) for name in empty]
    us = shell.cuts(u0, u1, 0.03, [e for s in spots for e in s[0]])
    ds = shell.cuts(0.0, d1, 0.03, [e for s in spots for e in s[1]])
    verts, faces = [], []
    for d in ds:
        for u in us:
            edge = min((u - u0) / 0.25, (u1 - u) / 0.25, (d1 - d) / 0.25, 1)
            hold = min([1.0] + [max(s[0][0] - u, u - s[0][1], s[1][0] - d, d - s[1][1], 0) / 0.02 for s in spots])
            verts.append(RIGHT.local(u, d, -0.004 + 0.0125 * max(edge, 0) + rough((u * 6, d * 6, 1), 0.002) * hold))
    w = len(us)
    for j in range(len(ds) - 1):
        for i in range(w - 1):
            cu, cd = (us[i] + us[i + 1]) / 2, (ds[j] + ds[j + 1]) / 2
            if any(s[0][0] < cu < s[0][1] and s[1][0] < cd < s[1][1] for s in spots):
                continue
            faces.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i))
    sheet = mesh("dust-by-wall", verts, faces, dust_layer(), RIGHT.matrix, smooth=True)
    m = sheet.modifiers.new("thick", "SOLIDIFY")
    m.thickness, m.offset = 0.008, -1 if sum(f.normal.z for f in sheet.data.polygons) > 0 else 1
    with borrow.dust(0.0):
        for u, d, _ in spots:
            RIGHT.box("kept-clean", (u[0] - 0.03, u[1] + 0.03), (d[0] - 0.03, d[1] + 0.03), (-0.05, 0.001), bare_rock(), 0)


# Walls


def walls():
    grey = hewn()
    joints = plain("joints", (0.03, 0.029, 0.027), 1.0)
    u, z = ARCH["u"], ARCH["spring"]
    whole = [(u[0] - RING, u[1] + RING, -0.1, z), (u[0] - RING, u[1] + RING, z - 0.02, z + ARCH["r"] + RING)]
    # The left wall comes from behind us, and the right one goes there. Both end where the pillars begin.
    for frame, start, end, holes, seed in ((LEFT, -1.2, LEFT.length, whole, 5), (RIGHT, 0.0, RIGHT.length + 1.2, [], 23)):
        before = set(bpy.data.objects)
        shell.courses(frame, "block", (start, end), (-0.05, TOP + 0.1), grey, (-0.4, 0.0), size=(0.62, 0.34), holes=holes[:1], seed=seed, jitter=0.012, joint=0.02)
        if holes:
            cut_round([o for o in bpy.data.objects if o not in before])
        for a, b, c, e in solid_round(holes, start, end):
            frame.box("behind", (a, b), (-0.5, -0.045), (c, e), joints, 0)


def cut_round(blocks):
    """The blocks over the arch are cut to the round of it."""
    big = ARCH["r"] + RING - 0.03
    middle = LEFT.local(ARCH["middle"], 0, ARCH["spring"])
    cutter = LEFT.lathe("cutter", (ARCH["middle"], 0.3, ARCH["spring"]), [(big, 0), (big, 1.2)], None, 72, "y")
    cutter.hide_render = True
    inverse = LEFT.matrix.inverted()
    for block in blocks:
        corners = [inverse @ block.matrix_world @ v.co for v in block.data.vertices]
        us, zs = [c.x - middle.x for c in corners], [c.z - middle.z for c in corners]
        near = math.hypot(max(min(us), -max(us), 0), max(min(zs), -max(zs), 0))
        far = max(math.hypot(a, b) for a, b in zip(us, zs))
        if far < big:
            bpy.data.objects.remove(block)
        elif near < big:
            m = block.modifiers.new("cut", "BOOLEAN")
            m.object, m.operation, m.solver = cutter, "DIFFERENCE", "EXACT"
            block.modifiers.move(len(block.modifiers) - 1, 0)


def solid_round(holes, start, end):
    us = sorted({start, end, *[e for h in holes for e in h[:2]]})
    zs = sorted({-0.1, TOP + 0.1, *[e for h in holes for e in h[2:]]})
    for a, b in zip(us, us[1:]):
        for c, e in zip(zs, zs[1:]):
            if not any(h[0] < (a + b) / 2 < h[1] and h[2] < (c + e) / 2 < h[3] for h in holes):
                yield a, b, c, e


_u, _, _z = place("arch")
ARCH = {"u": _u, "r": (_u[1] - _u[0]) / 2, "middle": sum(_u) / 2, "spring": _z[1] - (_u[1] - _u[0]) / 2}
RING = 0.27


def carved_arch():
    """Three shapes, always in the same order, up one side, round the arch, and down the other."""
    pale = hewn("squared")
    r, mid, spring = ARCH["r"], ARCH["middle"], ARCH["spring"]
    out, back = 0.035, -0.42
    order = 0

    def carve(u, z, kind):
        make = (marks.pair, marks.flame, marks.ring)[kind % 3]
        make(LEFT, u, out + 0.0015, z, 0.074 if kind % 3 else 0.066, 0.013)

    blocks = 5
    high = spring / blocks
    for i in range(blocks):
        z0 = i * high
        LEFT.box("jamb", (mid - r - RING, mid - r), (back, out), (z0 + 0.004, z0 + high - 0.004), pale, 0.012, rough=0.003, seed=i)
        carve(mid - r - RING / 2, z0 + high / 2, i)
    count = 13
    for k in range(count):
        a0, a1 = math.pi - math.pi * k / count, math.pi - math.pi * (k + 1) / count
        gap = 0.004
        quad = lambda d: [(mid + q * math.cos(a), d, spring + q * math.sin(a)) for q, a in ((r, a0 - gap / r), (r, a1 + gap / r), (r + RING, a1 + gap / (r + RING)), (r + RING, a0 - gap / (r + RING)))]
        verts = [LEFT.local(*p) for p in quad(out) + quad(back)]
        mesh("voussoir", verts, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], pale, LEFT.matrix, bevel=0.01)
        middle = (a0 + a1) / 2
        carve(mid + (r + RING / 2) * math.cos(middle), spring + (r + RING / 2) * math.sin(middle), blocks + k)
    for i in range(blocks):
        z0 = i * high
        LEFT.box("jamb", (mid + r, mid + r + RING), (back, out), (z0 + 0.004, z0 + high - 0.004), pale, 0.012, rough=0.003, seed=10 + i)
        carve(mid + r + RING / 2, z0 + high / 2, blocks + count + blocks - 1 - i)


STEP = {"high": 0.17, "deep": 0.31, "front": -0.02}


def steps():
    """They go up behind the arch, worn in the middle as far as the wine, and here not worn at all."""
    grey = stone("flag")
    u = ARCH["u"]
    for i in range(15):
        d = STEP["front"] - i * STEP["deep"]
        LEFT.box("step", (u[0] - 0.05, u[1] + 0.05), (d - STEP["deep"] - 0.06, d), (i * STEP["high"] - 0.12, (i + 1) * STEP["high"]), grey, 0.012, rough=0.004, seed=i)
    side = hewn()
    rng = random.Random(40)
    for name, a, b in (("l", u[0] - 0.4, u[0]), ("r", u[1], u[1] + 0.4)):
        z = -0.1
        while z < 5:
            high = rng.uniform(0.26, 0.38)
            d = -0.42 - rng.uniform(0, 0.4)
            while d > -5.2:
                long = rng.uniform(0.4, 0.75)
                LEFT.box(f"stair-{name}", (a, b), (d - long + 0.012, d), (z + 0.006, z + high - 0.006), side, 0.012, rough=0.006, seed=rng.random())
                d -= long
            z += high
    # The roof of it goes up with the steps.
    low, slope = ARCH["spring"] + ARCH["r"] + 0.05, STEP["high"] / STEP["deep"]
    LEFT.sheet("stair-roof", [[(u[0] - 0.4 + (u[1] - u[0] + 0.8) * i / 12, -0.4 - k * 0.3, low + k * 0.3 * slope + rough((i * 0.5, k * 0.5, 3), 0.04)) for i in range(13)] for k in range(18)], side, 0.05)


# Pillars and vaults


def pillars():
    for n, (i, j) in enumerate(PILLARS):
        x, y = at(i, j)
        pillar(x, y, n)


def pillar(x, y, seed):
    grey, r = hewn(), 0.275
    turn = math.atan2(ROW.y, ROW.x)
    for name, half, z in (("plinth", 0.36, (-0.05, 0.13)), ("abacus", 0.37, (SPRING - 0.12, SPRING + 0.02))):
        FLOOR.box(name, (x - half, x + half), (y - half, y + half), z, grey, 0.014, turn=(turn, "Z", (x, y, 0)), rough=0.004, seed=seed)
    FLOOR.lathe("base", (x, y, 0.13), [(r + 0.075, 0), (r + 0.082, 0.025), (r + 0.07, 0.052), (r + 0.02, 0.07), (r + 0.006, 0.09)], grey, 40)
    z, rng = 0.21, random.Random(seed)
    while z < SPRING - 0.34:
        high = min(rng.uniform(0.3, 0.44), SPRING - 0.32 - z)
        if SPRING - 0.32 - z - high < 0.16:
            high = SPRING - 0.32 - z
        a = r + rng.uniform(-0.004, 0.004)
        FLOOR.lathe("drum", (x, y, z), [(a - 0.008, 0), (a, 0.008), (a + 0.002, high / 2), (a, high - 0.008), (a - 0.008, high)], grey, 40).rotation_euler.z = rng.uniform(0, 6)
        z += high
    FLOOR.lathe("capital", (x, y, SPRING - 0.33), [(r + 0.022, 0), (r + 0.03, 0.02), (r + 0.004, 0.045), (r + 0.012, 0.08), (r + 0.06, 0.15), (r + 0.085, 0.21)], grey, 40)


def bow(t):
    return math.sqrt(max(0.0, 1 - (2 * t - 1) ** 2))


def vaults():
    grey = hewn()
    n = 18
    for j in range(4):
        for i in range(-2, 4):
            corner = at(i, j)
            verts = []
            for b in range(n + 1):
                for a in range(n + 1):
                    s, t = a / n, b / n
                    p = corner + ROW * s + DEEP * t
                    verts.append((p.x, p.y, SPRING + 0.12 + RISE * max(bow(s), bow(t)) + rough((p.x * 2, p.y * 2, 1), 0.02)))
            faces = [(b * (n + 1) + a, b * (n + 1) + a + 1, (b + 1) * (n + 1) + a + 1, (b + 1) * (n + 1) + a) for b in range(n) for a in range(n)]
            mesh("vault", verts, faces, grey, smooth=True)
    for j in range(4):
        for i in range(-2, 4):
            rib(at(i, j), ROW, 0.4 if j == 0 else 0.3, i * 7 + j)
            if j < 3:
                rib(at(i, j), DEEP, 0.3, 100 + i * 7 + j)
    # The first row has a face towards us, up to the rock.
    for i in range(-2, 4):
        verts, faces, m = [], [], 28
        for k in range(m + 1):
            p = at(i, 0) + ROW * (k / m) - DEEP.normalized() * 0.16
            low = SPRING + 0.1 + (RISE + 0.02) * bow(k / m)
            verts += [(p.x, p.y, low), (p.x, p.y, TOP + 0.5)]
        faces = [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(m)]
        mesh("face", verts, faces, grey)


def rib(start, way, wide, seed):
    """An arch of wedges between two pillars."""
    grey, count, thick = hewn(), 15, 0.2
    side = Vector((-way.y, way.x)).normalized() * wide / 2
    points = lambda t, out: (start + way * (0.5 - math.cos(t) * (0.5 + out / way.length)), SPRING + math.sin(t) * (RISE + out))
    for k in range(count):
        a, b = math.pi * k / count + 0.006, math.pi * (k + 1) / count - 0.006
        ring = [points(a, -0.09), points(b, -0.09), points(b, thick - 0.09), points(a, thick - 0.09)]
        verts = [(p.x + s * side.x, p.y + s * side.y, z) for s in (-1, 1) for p, z in ring]
        mesh("wedge", verts, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], grey, bevel=0.008)


def roof():
    """On this side of the pillars nobody has built anything. It is the rock, cut by hand."""
    verts, faces, wide, long = [], [], 100, 70
    for j in range(long + 1):
        for i in range(wide + 1):
            x = -6.5 + 13 * i / wide
            end = A.y + (x - A.x) * ROW.y / ROW.x
            y = -1.6 + (end + 1.6) * j / long
            verts.append((x, y, TOP + 0.06 + rough((x * 0.9, y * 0.9, 6), 0.09) + rough((x * 4, y * 4, 1), 0.035)))
    w = wide + 1
    faces = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(long) for i in range(wide)]
    mesh("roof", verts, faces, hewn(), smooth=True)
    FLOOR.box("behind-us", (-9, 9), (-1.75, -1.6), (-0.1, 3.4), hewn(), 0)
