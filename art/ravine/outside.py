"""Out of doors: the edge of the ravine with the house beyond it, and the hole halfway down the cleft."""

import math
import random

import stuff  # First of all: it sets the layout.
import bpy
from kit import Nodes, Style, cloth, glow, material, mesh, plain, rough
from mathutils import Matrix, Vector
from plants import Growth, crowns
from stuff import FLOOR, boulder, ease, film, river, rock, rope

LOW, HIGH = -5.5, -4.7  # The water, at three o'clock and when he comes out.
RIM = 13.1
HOLE = {"x": 4.0, "r": 1.0, "low": -5.2, "spring": -4.0}


def bedding(x, z, wide, slope):
    """Rock lies in beds. Where one bed ends and the next begins, the face jumps, over a hand's breadth."""
    v = z * wide + 0.35 * math.sin(x * slope) + 0.3 * rough((x * 1.1, z * 0.6, 3), 1.0)
    k = math.floor(v)
    t = ease(v - k, 0.84, 1.0)
    deep = lambda b: 0.36 * rough((x * 0.6 + b * 3.1, b * 1.7, 2), 1.0) + 0.17 * rough((x * 2.1 + b * 1.3, b * 0.8 + z * 0.5, 6), 1.0)
    return deep(k) * (1 - t) + deep(k + 1) * t


# The lie of the land


def rim(x):
    return RIM + 0.35 * math.sin(x * 0.55 + 1) + rough((x * 0.9, 3, 1), 0.3) + 0.27 * ease(-x, 2.5, 6.5) + 0.8 * min(max(x - 7.0, 0), 3) ** 2


def lip(y):
    """How far the ground goes to the right, on the side where he stands."""
    return 1.75 - 0.47 * (y - 1.1) + 0.22 * math.sin(y * 1.1) + rough((y * 1.3, 7, 2), 0.35)


def brink(y):
    """Where the ravine begins, on the right, behind the cleft."""
    ways = [(13, 8.3), (16, 9.6), (22, 11.5), (34, 16), (60, 30), (100, 46), (160, 74), (420, 190)]
    for (a, p), (b, q) in zip(ways, ways[1:]):
        if y <= b:
            return p + (q - p) * max((y - a) / (b - a), 0) + 1.6 * math.sin(y * 0.21) * ease(y, 16, 40)
    return ways[-1][1]


def height(x, y):
    """Grass on this side, then the ravine, then the other side of it. And the hills, which have always been there."""
    lawn = 0.5 * ease(y, 12, 15) + 0.35 * math.sin(x * 0.19 + y * 0.07) * ease(y, 14, 30) + rough((x * 0.35, y * 0.35, 3), 0.3) + rough((x * 1.6, y * 1.6, 5), 0.07)
    spur = 7.5 * math.exp(-(((x + 58) / 44) ** 2) - ((y - 152) / 46) ** 2)
    hills = 44 * ease(y, 190, 400) + 10 * math.sin(x * 0.011 + 0.9) * ease(y, 170, 330) + 6 * math.sin(x * 0.027 + 2) * ease(y, 180, 300)
    here = lawn + spur + hills
    over = x - brink(y)
    wide = 30 + 9 * ease(y, 40, 140)
    other = 2.5 + 0.06 * max(over - wide, 0) + hills + rough((x * 0.1, y * 0.1, 8), 2.2)
    floor = -13.0
    down = ease(over, -0.4, 1.9)
    up = ease(over, wide - 2.5, wide + 1.0)
    # Further on it turns away to the right, behind the face with the springs on it.
    up = max(up, ease(y, 61.0, 62.5))
    return here * (1 - down) + (floor * (1 - up) + other * up) * down


@material
def land():
    """November grass. Steep ground is bare rock, and far things take the colour of the rain."""
    n = Nodes("ravine-land")
    p = n.geo.outputs["Position"]
    large, small, fine = n.noise(p, 0.09, 6, 0.6), n.noise(p, 1.1, 7, 0.68), n.noise(p, 9, 6, 0.7)
    mix = n.math("ADD", n.math("MULTIPLY", large, 0.45), n.math("ADD", n.math("MULTIPLY", small, 0.3), n.math("MULTIPLY", fine, 0.25)))
    grass = n.ramp(mix, (0.34, (0.04, 0.045, 0.017)), (0.5, (0.105, 0.1, 0.04)), (0.66, (0.2, 0.165, 0.075)))
    up = n.node("ShaderNodeSeparateXYZ", {0: n.geo.outputs["Normal"]}).outputs[2]
    bare = n.ramp(small, (0.3, (0.055, 0.045, 0.034)), (0.7, (0.2, 0.165, 0.125)))
    colour = n.mix(n.value(up, 0.5, 0.8), bare, grass)
    far = n.node("ShaderNodeCameraData").outputs[1]
    veil = n.value(far, 30, 430, 0, 0.9)
    surface = n.node("ShaderNodeBsdfDiffuse", {"Color": colour, "Normal": n.bump(n.math("ADD", small, n.math("MULTIPLY", fine, 0.6)), 0.7, 0.12)}).outputs[0]
    haze = n.node("ShaderNodeEmission", {"Color": (0.3, 0.34, 0.37), "Strength": 0.62}).outputs[0]
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeMixShader", {0: veil, 1: surface, 2: haze}).outputs[0], out.inputs[0])
    return n.mat


@material
def sky():
    """It comes up from the west, one cloud behind another."""
    n = Nodes("ravine-sky")
    p = n.geo.outputs["Position"]
    flat = n.node("ShaderNodeVectorMath", {0: p, 1: (0.0036, 0.0036, 0.012)}, operation="MULTIPLY").outputs[0]
    cloud, torn = n.noise(flat, 1.0, 9, 0.6, 0.8), n.noise(flat, 3.3, 8, 0.66, 1.3)
    mix = n.math("ADD", n.math("MULTIPLY", cloud, 0.7), n.math("MULTIPLY", torn, 0.3))
    colour = n.ramp(mix, (0.34, (0.085, 0.095, 0.115)), (0.47, (0.2, 0.215, 0.24)), (0.56, (0.42, 0.43, 0.43)), (0.66, (0.78, 0.74, 0.64)))
    # It is lighter low down, where the day is going.
    z = n.node("ShaderNodeSeparateXYZ", {0: p}).outputs[2]
    strength = n.value(z, 10, 210, 1.15, 0.62)
    e = n.node("ShaderNodeEmission", {"Color": colour, "Strength": strength})
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(e.outputs[0], out.inputs[0])
    return n.mat


def edge(see):
    ground_here()
    ground_there()
    cliff()
    water(see["water"] == "high")
    oak()
    if see["ash"]:
        ash()
    springs()
    house()
    backdrop()
    if see["rope"] == "down":
        rope_on_oak()
    import hound

    if see["dog"] == "here":
        # He sits and looks up at the one who is going.
        hound.hound("sitting", (-1.5, 3.42, ground(-1.5, 3.42)), math.radians(-62), ((0.115, 0, 0.8), 0.1, -0.16), 1.06)
    elif see["dog"] == "safe":
        hound.dog((-0.95, 3.25), (-2.0, 3.75), False)
        for o in hound.lying():
            o.matrix_world = Matrix.Translation((0, 0, 0.03)) @ o.matrix_world


def ground(x, y):
    """The grass where he stands."""
    return 0.5 * ease(y, 12, 15) + rough((x * 0.35, y * 0.35, 3), 0.3) * ease(y, 2, 9) + rough((x * 1.6, y * 1.6, 5), 0.07) - 0.9 * ease(x, lip(y) - 0.5, lip(y) + 0.05) ** 2


def ground_here():
    rows, columns = 150, 130
    verts, faces = [], []
    for j in range(rows + 1):
        y = 1.2 + (RIM + 0.7 - 1.2) * (j / rows) ** 1.2
        right = lip(y)
        for i in range(columns + 1):
            t = i / columns
            x = right - 30 * (1 - t) ** 2.4
            verts.append((x, y, ground(x, y)))
    for j in range(rows):
        for i in range(columns):
            a = j * (columns + 1) + i
            faces.append((a, a + 1, a + columns + 2, a + columns + 1))
    mesh("here", verts, faces, land(), smooth=True)
    # The side of it, going down under the grass.
    earth = rock("cliff")
    grid = []
    for j in range(rows + 1):
        y = 1.2 + (RIM + 0.7 - 1.2) * (j / rows) ** 1.2
        x = lip(y)
        grid.append([(x - 0.03 + 0.5 * (k / 20) + rough((y * 2, k * 0.4, 5), 0.25) * min(k / 3, 1), y, ground(x, y) + 0.01 - 7.5 * k / 20) for k in range(21)])
    FLOOR.sheet("side", grid, earth, 0)
    grass(61000, lambda rng: near_spot(rng))
    rushes()


def rushes():
    """Where it is wet, and that is everywhere now."""
    growth = Growth(17)
    rng = growth.rng
    for x, y, high in ((-4.1, 7.2, 1.0), (-5.6, 9.8, 1.1), (-2.2, 10.9, 0.9), (-7.4, 11.5, 1.2), (-3.3, 5.0, 0.75), (-0.6, 8.9, 0.8), (-9.5, 12.4, 1.1), (-4.6, 12.3, 0.9)):
        for _ in range(34):
            a, out = rng.uniform(0, math.tau), rng.uniform(0, 0.22)
            foot = Vector((x + out * math.cos(a), y + out * math.sin(a), ground(x, y) - 0.02))
            h = high * rng.uniform(0.45, 1.0) * 0.8
            lean = Vector((0.5 * h * (0.3 + 0.5 * rng.random()) + 0.3 * out * math.cos(a), 0.3 * out * math.sin(a), 0))
            growth.cane([foot, foot + Vector((0, 0, h * 0.55)) + lean * 0.35, foot + Vector((0, 0, h)) + lean], 0.007, 0.0025, sides=4, step=0.12)
    for o in growth.finish("dead"):
        o.data.materials.clear()
        o.data.materials.append(plain("rushes", (0.21, 0.16, 0.075), 0.8, 0, 0.3))
        o.name = f"rush-{o.name}"


def near_spot(rng):
    y = 1.5 + 12 * rng.random() ** 2.0
    x = lip(y) + 0.03 - 9.5 * rng.random() ** 1.3
    return x, y, ground(x, y), rng.random() < 0.2 * math.exp(-((lip(y) - x) / 0.35))


def far_spot(rng):
    x = rng.uniform(-9, 8.2)
    y = rim(x) + 0.02 + 5.5 * rng.random() ** 2.3
    if x > brink(y) - 0.1:
        return None
    return x, y, height(x, y), rng.random() < 0.3


def grass(count, where, seed=6, name="blades"):
    """Long wet grass that nobody has cut, and the wind has laid it all one way."""
    rng = random.Random(seed)
    for part, colour in enumerate(((0.085, 0.088, 0.033), (0.17, 0.15, 0.066), (0.27, 0.22, 0.12))):
        verts, faces = [], []
        for _ in range([count // 2, count // 3, count // 6][part]):
            spot = where(rng)
            if not spot:
                continue
            x, y, z, tall = spot
            away = math.hypot(x, y)
            h = rng.uniform(0.07, 0.2) * (1.9 if tall else 1) * (0.95 + rough((x * 0.9, y * 0.9, 4), 0.55) + rough((x * 2.6, y * 2.6, 6), 0.35))
            a = rng.gauss(0.5, 0.7)
            lean = h * rng.uniform(0.35, 1.0)
            w = 0.0035 * (1 + 0.2 * away)
            k = len(verts)
            dx, dy = math.cos(a), math.sin(a)
            verts += [(x - w * dy, y + w * dx, z - 0.01), (x + w * dy, y - w * dx, z - 0.01), (x + 0.45 * lean * dx + 0.7 * w * dy, y + 0.45 * lean * dy - 0.7 * w * dx, z + h * 0.7), (x + 0.45 * lean * dx - 0.7 * w * dy, y + 0.45 * lean * dy + 0.7 * w * dx, z + h * 0.7), (x + lean * dx, y + lean * dy, z + h * 0.92)]
            faces += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)]
        mesh(name, verts, faces, plain(f"blades-{part}", colour, 0.75, 0, 0.3))


def ground_there():
    rows, columns = 230, 300
    verts, faces = [], []
    for j in range(rows + 1):
        t = j / rows
        y = RIM + 3 * min(t / 0.1, 1) + (400 - RIM) * max((t - 0.1) / 0.9, 0) ** 2.3
        wide = 16 + y * 1.06
        for i in range(columns + 1):
            x = wide * (2 * i / columns - 1)
            q = y if j else rim(x)
            verts.append((x, max(q, rim(x)), height(x, max(q, rim(x)))))
    for j in range(rows):
        for i in range(columns):
            a = j * (columns + 1) + i
            faces.append((a, a + 1, a + columns + 2, a + columns + 1))
    mesh("there", verts, faces, land(), smooth=True)
    grass(26000, far_spot, 9)


def cliff():
    """It came down eight days ago. Everything in it is sharp, and the hole in it is not."""
    step, x0, x1 = 0.055, -7.0, 9.4
    nx, nz = int((x1 - x0) / step), 150
    mat = rock("cliff", None, ())
    r, mid, low, spring = HOLE["r"], HOLE["x"], HOLE["low"], HOLE["spring"]
    verts, faces = [], []
    for j in range(nz + 1):
        t = j / nz
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx
            top = height(x, rim(x))
            z = top + 0.03 + (-8.5 - top) * t
            # Ledges that go across, and blocks that have split away between them.
            out = 1.35 * bedding(x, z, 1.25, 0.7) + rough((x * 2.4, z * 2.4, 8), 0.16) + rough((x * 6, z * 6, 1), 0.08)
            calm = ease(max(abs(x - mid) - r, z - spring - r, low - z, 0), 0.0, 0.5)
            foot = 1.1 * ease(-z, 2.5, 8.5)
            y = rim(x) - 0.02 - foot * (0.35 + 0.65 * calm) - max(out, -0.5) * min(t * 9, 1) * (0.25 + 0.75 * calm)
            verts.append((x, y, z))
    inside = lambda x, z: abs(x - mid) < r and low - 0.1 < z and (z < spring or math.hypot(x - mid, z - spring) < r)
    verts = [on_arch(v, mid, r + 0.02, spring) if inside(v[0], v[2]) else v for v in verts]
    w = nx + 1
    for j in range(nz):
        for i in range(nx):
            a, d = verts[j * w + i], verts[(j + 1) * w + i + 1]
            if inside((a[0] + d[0]) / 2, (a[2] + d[2]) / 2):
                continue
            faces.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i))
    mesh("cliff", verts, faces, mat, smooth=False)
    face = rim(mid) - 0.35 - 1.1 * ease(4, 2.5, 8.5)
    throat(mid, r, low, spring, face - 0.35, 3.4, rock("cliff"))
    rng = random.Random(4)
    for k in range(46):
        x = rng.uniform(-5, 9)
        if 2.4 < x < 5.6:
            continue
        s = rng.uniform(0.2, 0.75) * (1.3 if x > 5.6 else 1)
        boulder("fallen", (x, rim(x) - 1.5 - rng.uniform(0, 1.7), LOW - 0.25 + rng.uniform(0, 0.35)), (s, s * rng.uniform(0.6, 1), s * rng.uniform(0.5, 0.9)), mat, k, detail=16)


def on_arch(v, mid, r, spring):
    """Moves a point that is inside the arch out to the line of it, so that the edge is clean."""
    x, y, z = v
    if z < spring:
        return (mid + math.copysign(r, x - mid), y, z)
    k = r / max(math.hypot(x - mid, z - spring), 0.001)
    return (mid + (x - mid) * k, y, spring + (z - spring) * k)


def throat(mid, r, low, spring, y, deep, mat, bend=0.0):
    """An arch that is a little too round, and the dark behind it."""
    grid = []
    first = r
    for k in range(-5, 40):
        t = max(k, 0) / 39
        # The lip of it, rounded outwards over the rough edge of the rock.
        r = first + 0.05 * (-min(k, 0) / 5) ** 2
        forward = 0.02 * -min(k, 0) / 5
        ring = []
        for i in range(61):
            a = i / 60
            if a < 0.22:
                x, z = mid + r, low + (spring - low) * a / 0.22
            elif a > 0.78:
                x, z = mid - r, low + (spring - low) * (1 - a) / 0.22
            else:
                q = math.pi * (a - 0.22) / 0.56
                x, z = mid + r * math.cos(q), spring + r * math.sin(q)
            wobble = rough((x * 2, z * 2, t * deep * 1.5), 0.07)
            ring.append((x * (1 + 0) + (wobble if x < mid else -wobble) - bend * (t * deep) ** 2, y + 0.1 * rough((x * 3, z * 3, 5), 1.0) * (1 - t) + deep * t - forward, z + 0.3 * wobble))
        grid.append(ring)
    r = first
    FLOOR.sheet("throat", grid, mat, 0)
    FLOOR.sheet("throat-floor", [[(mid - r - 0.1 + (2 * r + 0.2) * i / 20 - bend * (deep * k / 20) ** 2, y - 0.25 + (deep + 0.25) * k / 20, low + rough((i * 0.4, k * 0.5, 4), 0.06)) for i in range(21)] for k in range(21)], mat, 0)
    FLOOR.box("throat-end", (mid - r - 3, mid + r + 1), (y + deep, y + deep + 0.05), (low - 0.2, spring + r + 0.3), plain("nothing", (0.0, 0.0, 0.0), 1.0), 0)


def water(high):
    z = HIGH if high else LOW
    grid = [[(-9 + 130 * (i / 60) ** 1.6, 1.0 + 190 * (j / 60) ** 1.9, z) for i in range(61)] for j in range(61)]
    if high:
        # It is going in at the hole, and it has begun to hurry.
        x, y = HOLE["x"], rim(HOLE["x"]) - 1.5
        grid = [[(u, v, z - 0.16 * math.exp(-(((u - x) / 0.8) ** 2 + ((v - y - 1.6) / 1.1) ** 2)) + 0.05 * math.sin(v * 5 + 2 * math.sin(u * 1.7)) * math.exp(-(((u - x) / 1.5) ** 2 + ((v - y) / 2.4) ** 2))) for u, v, z in row] for row in grid]
    FLOOR.sheet("lake", grid, river("rush", 0.5, (1.7, 0.6, 1), (x, y, 4.2), 0.05) if high else river("still", 0.12, (0.5, 1.2, 1)))
    # The tops of the trees that stood at the bottom.
    growth = Growth(8)
    rng = growth.rng
    spots = [(7.9, 11.3), (9.6, 12.8), (11.8, 17), (14.5, 22), (17, 30), (13.3, 14.5), (22, 36), (25, 45)]
    for x, y in spots:
        for _ in range(7):
            a, h = rng.uniform(0, math.tau), rng.uniform(0.5, 1.9) * (1 + y * 0.018)
            base = Vector((x + rng.uniform(-0.5, 0.5), y + rng.uniform(-0.5, 0.5), LOW - 0.9))
            tip = base + Vector((0.5 * h * math.cos(a), 0.5 * h * math.sin(a), 0.9 + h))
            way = growth.cane([base, base.lerp(tip, 0.5) + Vector((0, 0, 0.15)), tip], 0.03 * (1 + y * 0.03), 0.007 * (1 + y * 0.03), sides=5, step=0.2)
            for p in way[3::2]:
                b = rng.uniform(0, math.tau)
                growth.cane([p, p + Vector((0.3 * math.cos(b), 0.3 * math.sin(b), 0.24)) * h], 0.01 * (1 + y * 0.03), 0.004 * (1 + y * 0.03), sides=4, step=0.2)
    growth.finish("old")


# Two trees


@material
def old_bark():
    n = Nodes("oak-bark")
    p = n.geo.outputs["Position"]
    drawn = n.node("ShaderNodeVectorMath", {0: p, 1: (9, 9, 1.5)}, operation="MULTIPLY").outputs[0]
    ridge, small = n.noise(drawn, 1.0, 7, 0.65, 0.8), n.noise(p, 24, 6, 0.7)
    colour = n.ramp(ridge, (0.36, (0.016, 0.013, 0.01)), (0.52, (0.075, 0.062, 0.046)), (0.68, (0.16, 0.14, 0.105)))
    colour = n.mix(n.value(n.noise(p, 1.5, 5, 0.6), 0.52, 0.66, 0, 0.55), colour, (0.085, 0.1, 0.035))
    return n.finish(colour, 0.95, n.math("ADD", ridge, n.math("MULTIPLY", small, 0.25)), 1.0, 0.06)


def oak():
    growth = Growth(21)
    rng = growth.rng
    foot = Vector((5.15, 15.1, height(5.15, 15.1) - 0.15))
    growth.cane([foot + Vector((0.05, 0, -0.2)), foot + Vector((0, 0, 1.0)), foot + Vector((-0.1, 0, 2.6)), foot + Vector((0.08, 0.1, 4.4)), foot + Vector((0.0, 0.1, 7.5))], 0.62, 0.36, sides=22, step=0.14, knots=0.07)
    # Its feet hold the ground.
    for k in range(8):
        a = k / 8 * math.tau + 0.2
        way = Vector((math.cos(a), math.sin(a), 0))
        growth.cane([foot + Vector((0, 0, 0.75)) + way * 0.42, foot + Vector((0, 0, 0.28)) + way * 0.75, foot + Vector((0, 0, 0.06)) + way * 1.5], 0.2, 0.05, sides=9, step=0.1)
    arms = [((-0.35, 0, 3.3), (-2.2, -0.3, 4.5), (-4.2, -0.6, 5.0), (-6.4, -0.8, 6.3), 0.24), ((0.3, 0, 3.9), (2.0, 0.2, 5.2), (4.6, 0.3, 5.9), (7.5, 0.5, 7.2), 0.23), ((-0.1, -0.2, 4.6), (-1.0, -1.0, 6.0), (-2.2, -1.6, 7.4), (-3.2, -2.2, 9.0), 0.2), ((0.3, 0.3, 2.7), (1.6, 0.6, 3.2), (2.9, 0.8, 3.3), (4.1, 0.9, 4.1), 0.13)]
    for *points, thick in arms:
        way = growth.cane([foot + Vector(p) for p in points], thick, 0.05, sides=10, step=0.16, knots=0.12)
        for p in way[6::4]:
            a, long = rng.uniform(0, math.tau), rng.uniform(0.7, 1.9)
            tip = p + Vector((long * math.cos(a), 0.5 * long * math.sin(a), rng.uniform(-0.3, 0.9) * long))
            twig = growth.cane([p, p.lerp(tip, 0.5) + Vector((0, 0, 0.16 * long)), tip], 0.035, 0.008, sides=5, step=0.16)
            for q in twig[3::2]:
                b = rng.uniform(0, math.tau)
                end = q + Vector((math.cos(b), 0.5 * math.sin(b), rng.uniform(-0.4, 0.7))) * 0.45
                growth.cane([q, end], 0.009, 0.004, sides=3, step=0.3)
                # An oak keeps some of its leaves until it is given new ones.
                if rng.random() < 0.55:
                    for _ in range(5):
                        way_ = Vector([rng.uniform(-1, 1) for _ in range(3)]).normalized()
                        growth.leaflet(q.lerp(end, rng.random()), way_, Vector((0.2, -1, 0.5)).normalized(), rng.uniform(0.11, 0.2))
    made = growth.finish("old", "november")
    made[0].data.materials.clear()
    made[0].data.materials.append(old_bark())
    for o in made:
        o.name = f"oak-{o.name}"


def ash():
    """It has the best view of all of them, and it holds on with its fingers."""
    growth = Growth(33)
    rng = growth.rng
    foot = Vector((1.75, rim(1.75) + 0.12, height(1.75, rim(1.75)) + 0.05))
    trunk = growth.cane([foot + Vector((0, 0.1, -0.3)), foot + Vector((-0.02, -0.05, 0.8)), foot + Vector((-0.16, -0.28, 2.3)), foot + Vector((-0.2, -0.55, 4.6))], 0.1, 0.03, sides=12, step=0.08, knots=0.04)
    for p in trunk[16::3]:
        a, long = rng.uniform(0, math.tau), rng.uniform(0.5, 1.25)
        tip = p + Vector((long * 0.75 * math.cos(a), long * 0.5 * math.sin(a), long * 0.9))
        twig = growth.cane([p, p.lerp(tip, 0.5) + Vector((0.1 * math.cos(a), 0, -0.04)), tip], 0.022, 0.006, sides=5, step=0.1)
        for q in twig[3::3]:
            b = rng.uniform(0, math.tau)
            growth.cane([q, q + Vector((0.3 * math.cos(b), 0.2 * math.sin(b), 0.3))], 0.007, 0.003, sides=3, step=0.2)
    for k in range(17):
        a = -math.pi * (0.06 + 0.88 * k / 16)
        out, down = rng.uniform(0.15, 0.55), rng.uniform(0.45, 1.75)
        way = Vector((math.cos(a), 0.55 * math.sin(a), 0))
        points = [foot + Vector((0, 0, 0.14)), foot + way * 0.3 + Vector((0, -0.1, 0.0)), foot + way * (0.45 + out * 0.5) + Vector((0, -0.22, -0.3 * down)), foot + way * (0.5 + out) + Vector((rng.uniform(-0.2, 0.2), -0.25, -down))]
        root = growth.cane(points, rng.uniform(0.03, 0.055), 0.005, sides=6, step=0.07, knots=0.16)
        for q in root[8::3]:
            growth.cane([q, q + Vector((rng.uniform(-0.18, 0.18), rng.uniform(-0.1, 0.02), rng.uniform(-0.3, 0.02)))], 0.008, 0.002, sides=3, step=0.2)
    for o in growth.finish("old"):
        o.name = f"ash-{o.name}"


def rope_on_oak():
    foot = Vector((5.15, 15.1, height(5.15, 15.1)))
    r = 0.66
    points = []
    for k in range(27):
        a = -math.pi / 2 - 0.4 + k / 26 * math.tau * 2
        points.append(foot + Vector((r * math.cos(a), r * math.sin(a), 0.72 + 0.05 * (k / 13))))
    brow = Vector((4.05, rim(4.05) - 0.06, height(4.05, rim(4.05)) + 0.05))
    points += [points[-1].lerp(brow, 0.45) + Vector((0, 0, -0.16)), brow + Vector((0.1, 0.35, 0.03)), brow, brow + Vector((-0.02, -0.2, -0.45))]
    points += [Vector((4.02, rim(4.0) - 0.75, z)) for z in (-1.6, -2.8, -4.2, -5.9)]
    rope(points, 0.026, step=0.05, sides=5)


# Far away


def springs():
    """White threads, where there was dry rock in October."""
    white = river("spring", 0.95, (3, 3, 0.35))
    rng = random.Random(12)
    for x, wide in ((45.5, 0.5), (49.2, 0.9), (52.6, 0.45), (57.5, 0.7)):
        # Many thin threads, that find their own way from ledge to ledge.
        for strand in range(9):
            start, k = rng.uniform(-0.5, 0.5) * wide, rng.uniform(0, 9)
            top, bottom = 2.6 - 3.0 * rng.random() ** 3, -5.5
            grid = []
            for j in range(40):
                t = j / 39
                z = top + (bottom - top) * t
                off = start * (1 + 2.0 * t) + 0.55 * rough((z * 0.9 + k, k, 1), 1.0) * (0.3 + t) + 0.25 * rough((z * 2.7, k, 5), 1.0)
                w = 0.045 + 0.1 * abs(rough((z * 1.3, k, 9), 1.6)) * (0.5 + t)
                grid.append([(x + off + w * s, 60.1 - 0.03 * strand, z) for s in (-1, 1)])
            FLOOR.sheet("spring", grid, white).visible_shadow = False
        # Where it falls into the brown there is foam.
        FLOOR.sheet("foam", [[(x + (0.9 + 0.8 * wide) * s, 59.9 - 1.6 * q, LOW + 0.05) for s in (-1, -0.5, 0, 0.5, 1)] for q in (0, 0.5, 1)], river("spring-foam", 0.6, (1.5, 1.5, 1)))
    # A face of rock for them to run down.
    grid = [[(22 + 58 * i / 60, 61.2 + 1.6 * rough((i * 0.5, j * 0.4, 2), 1.0) + 1.1 * rough((i * 0.17, j * 0.9, 6), 1.0), 3.0 - 9.5 * j / 24 + 1.2 * rough((i * 0.16, 1, 1), 1.0) * (1 - j / 24)) for i in range(61)] for j in range(25)]
    FLOOR.sheet("other-side", grid, rock("cliff"))


def far_stone(name, colour):
    """Far enough off to have taken some of the grey of the air."""
    n = Nodes(name)
    p = n.geo.outputs["Position"]
    a = n.noise(p, 0.5, 6, 0.65)
    shade = n.ramp(a, (0.3, tuple(v * 0.6 for v in colour)), (0.7, tuple(v * 1.25 for v in colour)))
    surface = n.node("ShaderNodeBsdfDiffuse", {"Color": shade}).outputs[0]
    haze = n.node("ShaderNodeEmission", {"Color": (0.3, 0.34, 0.37), "Strength": 0.62}).outputs[0]
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeMixShader", {0: 0.22, 1: surface, 2: haze}).outputs[0], out.inputs[0])
    return n.mat


def house():
    """He does not often see it from outside."""
    cx, cy = -57.0, 152.0
    z = height(cx, cy) - 1.0
    wall, dark, lead = far_stone("house-wall", (0.085, 0.08, 0.07)), far_stone("house-dark", (0.03, 0.033, 0.031)), far_stone("house-lead", (0.06, 0.064, 0.07))
    FLOOR.lathe("body", (cx, cy, z), [(13.2, 0), (13.0, 10.5), (13.4, 10.8), (13.4, 12.0), (12.8, 12.0), (12.8, 11.2), (0.1, 11.6)], wall, 20)
    FLOOR.lathe("keep", (cx + 1.5, cy + 2, z + 11), [(6.2, 0), (6.1, 5.2), (6.4, 5.4), (6.4, 6.2), (0.1, 6.4)], wall, 16)
    towers = [(-13.0, -2.0, 1.25, 19.5), (-8.5, -10.0, 1.1, 17.0), (0.0, -13.2, 1.5, 21.5), (8.8, -9.8, 1.1, 17.5), (13.1, -1.5, 1.3, 20.0), (1.5, 2.0, 2.1, 31.0), (6.5, 3.5, 1.0, 23.5), (-3.6, 1.0, 1.0, 24.5)]
    for k, (x, y, r, top) in enumerate(towers):
        flame_tower((cx + x, cy + y, z), r, top, dark, k)
    rng = random.Random(2)
    shut = glow("pane-far", (0.16, 0.18, 0.2), 0.4)
    for k, a in enumerate((-2.55, -2.2, -1.85, -1.3, -0.95, -0.6)):
        for high, tall in ((2.2, 1.7), (6.2, 1.5)):
            if rng.random() < 0.2:
                continue
            slot(cx, cy, z, a, high, 0.95, tall, shut)
    # One light. That is the kitchen.
    lit = slot(cx, cy, z, -1.42, 1.2, 1.5, 1.1, glow("kitchen-far", (1.0, 0.55, 0.18), 5.0))
    lit.lightgroup = "still"
    low = plain("garden-wall", (0.06, 0.055, 0.046), 1.0, 0, 0.4)
    for i in range(26):
        x = cx - 34 + i * 2.7
        y = cy - 26 + 3 * math.sin(i * 0.3)
        q = height(x, y)
        FLOOR.box("garden-wall", (x, x + 2.72), (y, y + 0.6), (q - 1, q + 1.7 + rng.uniform(-0.1, 0.1)), low, 0.05, seed=i)
    lumps = []
    for i in range(50):
        x, y = cx + rng.uniform(-60, 64), cy + rng.uniform(-36, 30)
        if math.hypot(x - cx, y - cy) < 19 or x > brink(y) - 3:
            continue
        s = rng.uniform(1.0, 2.8)
        lumps.append(((x, y, height(x, y) + s * 0.7), s * rng.uniform(0.8, 1.3), s))
    # Dark thorns and bare woods, here and there as far as one can see.
    for i in range(120):
        y = 62 + 300 * rng.random() ** 1.3
        x = rng.uniform(-0.95, 0.95) * y * 0.98
        if abs(x - brink(y)) < 5 or brink(y) < x < brink(y) + 40 or (math.hypot(x - cx, y - cy) < 62):
            continue
        s = rng.uniform(0.7, 1.7) * (1 + y * 0.005)
        for _ in range(rng.randint(1, 4)):
            lumps.append(((x + rng.uniform(-2, 2) * s, y + rng.uniform(-1, 1) * s, height(x, y) + s * 0.6), s * rng.uniform(0.7, 1.4), s * rng.uniform(0.6, 1.1)))
    crowns("thorns", lumps, far_stone("thorns", (0.045, 0.046, 0.024)), leafy=0.5)


def slot(cx, cy, z, a, high, wide, tall, mat):
    r = 13.25
    c, s = math.cos(a), math.sin(a)
    verts = []
    for side, up in ((-1, 0), (1, 0), (1, 1), (-1, 1)):
        verts.append((cx + r * c - side * wide / 2 * s, cy + r * s + side * wide / 2 * c, z + high + tall * up))
    obj = mesh("window", verts, [(0, 1, 2, 3)], mat)
    obj.lightgroup = "still"
    return obj


def flame_tower(at, r, top, mat, seed):
    """The same shape as the turret on the roof: a shaft that swells a little, and then a flame."""
    x, y, z = at
    swell = top * 0.56
    sides, rows = 28, 46
    verts, faces = [], []
    for j in range(rows + 1):
        h = top * j / rows
        for i in range(sides):
            a = i / sides * math.tau
            if h < swell:
                q = r * (0.8 + 0.12 * ease(h, swell * 0.8, swell))
            else:
                t = (h - swell) / (top - swell)
                q = max(r * 1.18 * math.sin(math.pi * (0.36 + 0.64 * t) ** 0.9) ** 1.15 * (1 - 0.2 * t), 0.02)
                q *= 1 + 0.1 * (1 - t) * (abs(math.sin((a + h * 0.35) * 2.5)) * 2 - 1)
            lean = r * 0.22 * ease(h, swell, top) ** 1.5 * (1 if seed % 2 else -1)
            verts.append((x + lean + q * math.cos(a), y + q * math.sin(a), z + h))
    for j in range(rows):
        for i in range(sides):
            k = (i + 1) % sides
            faces.append((j * sides + i, j * sides + k, (j + 1) * sides + k, (j + 1) * sides + i))
    mesh("tower", verts, faces, mat, smooth=True)


def backdrop():
    grid = [[(660 * (2 * i / 20 - 1), 470, -70 + 460 * j / 10) for i in range(21)] for j in range(11)]
    e = FLOOR.sheet("sky", grid, sky())
    e.lightgroup, e.visible_shadow, e.visible_diffuse = "still", False, False


# The hole


SILL = 0.0


def mouth(see):
    import hound

    high = see["water"] == "high"
    x = 100.0
    r, spring = 0.95, 1.25
    mat = rock("cliff")
    step = 0.035
    x0, x1, z0, z1 = 95.6, 104.4, -2.2, 4.4
    nx, nz = int((x1 - x0) / step), int((z1 - z0) / step)
    verts, faces = [], []
    for j in range(nz + 1):
        z = z0 + step * j
        for i in range(nx + 1):
            u = x0 + step * i
            calm = ease((abs(u - x) if z < spring else math.hypot(u - x, z - spring)) - r, 0.0, 0.5)
            out = 1.25 * bedding(u - 90, z, 1.35, 0.9) + rough((u * 3, z * 3, 8), 0.1) + rough((u * 8, z * 8, 1), 0.045)
            # The cleft closes in on both sides, and over his head.
            sides = 0.055 * max(abs(u - x) - 1.3, 0) ** 2.6
            # Round the arch it is as even as the arch, and covers the edge of it.
            y = -0.13 * (1 - calm) - max(out, -0.3) * calm - sides - 0.16 * max(z - 2.2, 0) ** 2
            verts.append((u, y, z))
    inside = lambda u, z: abs(u - x) < r - 0.02 and SILL - 0.06 < z and (z < spring or math.hypot(u - x, z - spring) < r - 0.02)
    w = nx + 1
    flat = list(verts)
    verts = [on_arch(v, x, r - 0.012, spring) if inside(v[0], v[2]) else v for v in verts]
    for j in range(nz):
        for i in range(nx):
            a, d = flat[j * w + i], flat[(j + 1) * w + i + 1]
            if inside((a[0] + d[0]) / 2, (a[2] + d[2]) / 2):
                continue
            faces.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i))
    mesh("face", verts, faces, mat, smooth=False)
    throat(x, r, SILL, spring, -0.06, 6.5, rock("hill", 1.35), 0.045)
    # The sill, a little worn in the middle.
    grid = [[(x - 1.55 + 3.1 * i / 40 + rough((i * 0.3, j, 2), 0.05), -0.62 + 0.9 * j / 20, SILL + 0.015 - 0.05 * math.exp(-(((i - 20) / 9) ** 2)) + rough((i * 0.5, j * 0.5, 9), 0.035) - 0.25 * ease(-j, -3, 0)) for i in range(41)] for j in range(21)]
    FLOOR.sheet("sill", grid, mat, 0.12)
    rng = random.Random(5)
    for k in range(13):
        a = (99.17 + 0.45 * rng.random(), 0.05 + 0.5 * rng.random())
        s = rng.uniform(0.025, 0.07)
        boulder("pebble", (*a, SILL + s * 0.6), (s, s * 0.8, s * 0.7), mat, k, detail=12)
    for k, (a, b, s) in enumerate(((97.6, -1.5, 0.5), (102.9, -1.7, 0.62), (98.2, -2.2, 0.3), (103.9, -2.4, 0.45))):
        boulder("fallen", (a, b, -0.5), (s, s * 0.8, s * 0.7), mat, 60 + k, detail=22)
    overhead(x)
    level = 0.5 if high else -0.35
    if high:
        flooding(x, r, level)
    else:
        FLOOR.sheet("lake", [[(94 + 12 * i / 30, -9 + 9.0 * j / 30, level) for i in range(31)] for j in range(31)], river("still", 0.16, (1.4, 2.2, 1)))
    hanging(see["rope"], x)
    if see["dog"] != "none":
        # He stands in it up to his ribs, and looks at the only other person there is.
        at, turn = (99.62, 0.28, 0.02), math.radians(-66)
        hound.hound("standing", at, turn, ((0.15, 0, 0.77), 0.35, 0.02), 1.0, True)
        if see["dog"] == "tied":
            harness(at, turn)
    show_hand("mouth", see["hand"])


def overhead(x):
    """Roots that hold on to nothing, and ferns where it drips."""
    growth = Growth(51)
    rng = growth.rng
    for k in range(34):
        side = rng.choice((-1, 1))
        u = x + side * (0.9 + 2.6 * rng.random())
        top, long = 2.9 + 1.0 * rng.random(), rng.uniform(0.5, 1.7)
        y = -0.55 - 0.055 * max(abs(u - x) - 1.3, 0) ** 2.6 - 0.16 * max(top - 2.2, 0) ** 2
        a = Vector((u, y + 0.2, top))
        points = [a, a + Vector((rng.uniform(-0.15, 0.15), -0.14, -0.3 * long)), a + Vector((rng.uniform(-0.3, 0.3), -0.16, -0.7 * long)), a + Vector((rng.uniform(-0.35, 0.35), -0.08, -long))]
        root = growth.cane(points, rng.uniform(0.006, 0.02), 0.002, sides=5, step=0.05, knots=0.15)
        for q in root[6::5]:
            growth.cane([q, q + Vector((rng.uniform(-0.1, 0.1), rng.uniform(-0.05, 0.02), rng.uniform(-0.2, -0.05)))], 0.003, 0.001, sides=3, step=0.1)
    for o in growth.finish("old"):
        o.name = f"roots-{o.name}"
    green = Growth(52)
    rng = green.rng
    for u, z, size in ((-1.55, 1.95, 0.34), (-1.9, 1.1, 0.26), (1.75, 2.15, 0.36), (2.2, 1.35, 0.3), (-2.6, 2.3, 0.4), (2.9, 2.5, 0.42), (-1.25, 2.55, 0.24), (0.7, 2.75, 0.26)):
        at = Vector((x + u, -0.34 - 0.055 * max(abs(u) - 1.3, 0) ** 2.6, z))
        for k in range(17):
            a = math.pi * (k + 0.5) / 17
            out = Vector((math.cos(a), -0.55 - 0.3 * rng.random(), 0.25 + 0.3 * math.sin(a))).normalized()
            long = size * rng.uniform(0.7, 1.15)
            stalk = green.cane([at, at + out * long * 0.5 + Vector((0, 0, 0.05 * long)), at + out * long * 0.95 - Vector((0, 0, 0.35 * long))], 0.0025, 0.001, sides=3, step=long / 24)
            for i, (p, q) in enumerate(zip(stalk, stalk[1:])):
                way = (q - p).normalized()
                across = way.cross(Vector((0, -0.4, 1))).normalized()
                wide = long * 0.1 * math.sin(math.pi * min((i + 2) / len(stalk), 0.97)) ** 0.8
                for s in (-1, 1):
                    green.leaflet(p, (across * s + way * 0.35).normalized(), way.cross(across).normalized(), wide)
    for o in green.finish("old", "november"):
        o.name = f"fern-{o.name}"


def show_hand(view, there):
    made = stuff.hand_with_candle(view)
    if not there:
        stuff.hide(made)


def flooding(x, r, level):
    """It goes in like somebody who is late."""
    def surface(u, y):
        into = ease(y, -1.2, 0.8)
        pinch = 0.16 * math.exp(-(((abs(u - x) - r) / 0.3) ** 2)) * math.exp(-(((y + 0.1) / 0.5) ** 2))
        return level - 0.05 * into - 0.12 * max(y, 0) + pinch + 0.05 * into * math.sin(u * 11 + y * 7 + 2 * math.sin(y * 3)) + rough((u * 2.5, y * 1.2, 3), 0.11) * (0.25 + 0.75 * into)

    FLOOR.sheet("lake", [[(94 + 12 * i / 90, -9 + 9.35 * j / 90, surface(94 + 12 * i / 90, -9 + 9.35 * j / 90)) for i in range(91)] for j in range(91)], river("rush", 0.44, (1.9, 0.5, 1), (x, 0.2, 5.0), 0.3))
    FLOOR.sheet("lake-in", [[(x - r - 0.05 - 0.045 * (6.0 * j / 50) ** 2 + (2 * r + 0.1) * i / 30, 0.3 + 6.0 * j / 50, surface(x - r + 2 * r * i / 30, 0.3 + 6.0 * j / 50)) for i in range(31)] for j in range(51)], river("rush", 0.44, (1.9, 0.5, 1), (x, 0.2, 5.0), 0.3))


def hanging(state, x):
    if state == "none":
        return
    if state == "down":
        points = [(x + 1.3, -0.95, 5.5), (x + 1.31, -0.8, 3.4), (x + 1.35, -0.62, 1.6), (x + 1.34, -0.66, 0.25), (x + 1.27, -0.75, 0.04), (x + 1.12, -0.7, 0.035), (x + 1.03, -0.56, 0.04), (x + 1.14, -0.45, 0.045), (x + 1.28, -0.54, 0.05), (x + 1.18, -0.68, 0.07)]
        rope(points, 0.017)
    else:
        points = [(x + 1.3, -0.95, 5.5), (x + 1.3, -0.82, 3.2), (x + 1.24, -0.62, 1.5), (x + 1.0, -0.35, 0.78), (x + 0.62, 0.15, 0.53), (x + 0.45, 0.9, 0.42), (x + 0.38, 1.9, 0.28), (x + 0.1, 3.4, 0.1)]
        rope(points, 0.017, True)


def harness(at, turn):
    """Round his chest, behind the forelegs, and the knot on his back."""
    move = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z")
    for off in (-0.13, -0.165):
        ring = [move @ Vector((off + 0.01 * math.sin(a * 2), 0.148 * math.cos(a), 0.5 + 0.158 * math.sin(a))) for a in [k / 20 * math.tau + math.pi / 2 for k in range(21)]]
        rope(ring, 0.014, True)
    knot = move @ Vector((-0.15, 0, 0.675))
    for k in range(3):
        a = k * 1.05
        rope([knot + Vector((0.03 * math.cos(q + a), 0.03 * math.sin(q + a), 0.014 * math.sin(2 * q + k))) for q in [i / 10 * math.tau for i in range(11)]], 0.012, True)
    rope([knot, knot + Vector((0.25, -0.12, 0.05)), Vector((100.75, -0.25, 1.02)), Vector((101.22, -0.62, 2.0)), Vector((101.3, -0.95, 5.5))], 0.016, True)
