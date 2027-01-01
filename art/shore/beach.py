"""A shore with nothing on it that does not belong to him, and a sea that is asleep."""

import math
import random

import borrow
import bpy
import shell
import things
import kit
from hound import hound
from kit import Frame, Nodes, glow, iron, material, mesh, plain, rough, stone
from mathutils import Matrix, Vector
from shell import BACK, RIGHT

measures = kit.LAYOUT
from stuff import boulder  # noqa: E402  It puts the shore's layout in force, and the clock and the door need the study's.

kit.LAYOUT = measures

FLOOR = Frame()
place = lambda name: tuple(tuple(borrow.LAYOUT["onFloor"][name][k]) for k in "xyz")


def ease(x, a, b):
    t = min(max((x - a) / (b - a), 0), 1)
    return t * t * (3 - 2 * t)


def shore_line(x):
    """Where the water ends. `looks.ts` has the same line, for the edge that runs up over the sand."""
    return 8.0 + 0.35 * math.sin(x * 0.6) + 0.2 * math.sin(x * 1.7 + 1.0)


@material
def sand(wet_from=None):
    """Grey, and as smooth as a sheet. Close to the water it shines."""
    n = Nodes("sand")
    p = n.geo.outputs["Position"]
    large, small, grain = n.noise(p, 0.5, 6, 0.6, 0.5), n.noise(p, 7, 6, 0.65), n.noise(p, 260, 3, 0.7)
    tone = n.math("ADD", n.math("MULTIPLY", large, 0.6), n.math("ADD", n.math("MULTIPLY", small, 0.22), n.math("MULTIPLY", grain, 0.18)))
    colour = n.ramp(tone, (0.34, (0.1, 0.1, 0.098)), (0.5, (0.19, 0.188, 0.18)), (0.66, (0.3, 0.296, 0.28)))
    shine = 0.9
    if wet_from is not None:
        y = n.node("ShaderNodeSeparateXYZ", {0: p}).outputs[1]
        wet = n.value(n.math("ADD", y, n.math("MULTIPLY", n.math("SUBTRACT", large, 0.5), 2.0)), wet_from, wet_from + 1.3)
        colour = n.mix(n.math("MULTIPLY", wet, 0.6), colour, (0.045, 0.047, 0.05))
        shine = n.value(wet, 0, 1, 0.9, 0.2)
    return n.finish(colour, shine, n.math("ADD", n.math("MULTIPLY", small, 0.6), n.math("MULTIPLY", grain, 0.3)), 0.35, 0.008)


@material
def sleeping():
    """Nothing breaks on it. It goes up and down, and that is all."""
    n = Nodes("sleeping-sea")
    p = n.geo.outputs["Position"]
    long = n.node("ShaderNodeVectorMath", {0: p, 1: (0.22, 0.9, 1)}, operation="MULTIPLY").outputs[0]
    swell, small = n.noise(long, 0.9, 4, 0.5, 0.4), n.noise(long, 5.0, 5, 0.6, 0.6)
    y = n.node("ShaderNodeSeparateXYZ", {0: p}).outputs[1]
    # Where it is thin, one sees the sand through it.
    colour = n.mix(n.value(y, 8.0, 15.0), (0.075, 0.082, 0.085), (0.012, 0.018, 0.024))
    away = n.node("ShaderNodeCameraData").outputs[1]
    strength = n.value(away, 8, 120, 0.2, 0.9)
    bump = n.node("ShaderNodeBump", {"Height": n.math("ADD", swell, n.math("MULTIPLY", small, 0.3)), "Strength": strength, "Distance": 0.16}).outputs[0]
    water = n.node("ShaderNodeBsdfPrincipled", {"Base Color": colour, "Roughness": 0.16, "Normal": bump}).outputs[0]
    # Far out it goes over into the mist.
    haze = n.node("ShaderNodeEmission", {"Color": (0.3, 0.355, 0.405), "Strength": 1.0}).outputs[0]
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeMixShader", {0: n.value(away, 50, 420, 0, 1.0), 1: water, 2: haze}).outputs[0], out.inputs[0])
    return n.mat


@material
def heaven(globe=None):
    """Mist. Low down it is light, and round the globe there is a ring."""
    n = Nodes("heaven")
    p = n.geo.outputs["Position"]
    way = n.node("ShaderNodeVectorMath", {0: p}, operation="NORMALIZE").outputs[0]
    drawn = n.node("ShaderNodeVectorMath", {0: way, 1: (2.2, 2.2, 7.0)}, operation="MULTIPLY").outputs[0]
    cloud = n.noise(drawn, 1.3, 8, 0.6, 1.1)
    z = n.node("ShaderNodeSeparateXYZ", {0: way}).outputs[2]
    colour = n.mix(n.value(z, -0.01, 0.34), (0.3, 0.355, 0.405), (0.028, 0.038, 0.056))
    colour = n.mix(n.math("MULTIPLY", n.value(cloud, 0.42, 0.68), 0.55), colour, n.mix(n.value(z, 0, 0.3), (0.42, 0.475, 0.52), (0.085, 0.105, 0.135)))
    strength = 1.0
    if globe:
        d = n.node("ShaderNodeVectorMath", {0: way, 1: globe}, operation="DISTANCE").outputs[1]
        near = n.math("POWER", n.value(d, 0.1, 0.62, 1.0, 0.0), 2.4)
        ring = n.math("MULTIPLY", n.value(d, 0.24, 0.27), n.value(d, 0.27, 0.31, 1.0, 0.0))
        colour = n.mix(n.math("MULTIPLY", near, 0.8), colour, (0.74, 0.8, 0.82))
        colour = n.mix(n.math("MULTIPLY", ring, 0.12), colour, (0.85, 0.88, 0.86))
    e = n.node("ShaderNodeEmission", {"Color": colour, "Strength": strength})
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(e.outputs[0], out.inputs[0])
    return n.mat


def dome(centre, mat, radius=900):
    verts, faces = [], []
    for j in range(25):
        b = math.radians(-8 + 98 * j / 24)
        for i in range(64):
            a = i / 64 * math.tau
            verts.append((radius * math.cos(b) * math.cos(a), radius * math.cos(b) * math.sin(a), radius * math.sin(b)))
    for j in range(24):
        for i in range(64):
            k = (i + 1) % 64
            faces.append((j * 64 + i, j * 64 + k, (j + 1) * 64 + k, (j + 1) * 64 + i))
    sky = mesh("sky", verts, faces, mat, Matrix.Translation(centre), smooth=True)
    sky.lightgroup = "still"
    sky.visible_shadow = False
    return sky


def ground(x, y, prints=()):
    """Sand that somebody has drawn a hand over once. Where he has walked it keeps his shoes."""
    h = rough((x * 0.35, y * 0.5, 2), 0.07) + 0.006 * math.sin(y * 9 + 3 * rough((x * 0.8, y * 0.4, 5), 1.0)) * ease(y, 2, 4)
    for px, py, turn in prints:
        dx, dy = x - px, y - py
        if abs(dx) > 0.3 or abs(dy) > 0.3:
            continue
        u, v = dx * math.cos(turn) + dy * math.sin(turn), -dx * math.sin(turn) + dy * math.cos(turn)
        # The sole, and the heel behind it.
        for c, a, b in ((0.05, 0.095, 0.052), (-0.095, 0.05, 0.042)):
            r = math.hypot((v - c) / a, u / b)
            h -= 0.03 * (1 - ease(r, 0.75, 1.05)) - 0.009 * ease(r, 0.9, 1.1) * (1 - ease(r, 1.1, 1.6))
    return h


def sands(cx, rows, mat, prints=(), fall=0.0):
    """`rows`: how far away each row of points is. `fall`: where the sand goes down under the water."""
    verts, faces = [], []
    columns = 260
    for y in rows:
        wide = 1.6 + y * 1.1
        for i in range(columns + 1):
            x = wide * (2 * i / columns - 1)
            z = ground(x, y, prints)
            if fall:
                z -= 0.5 * ease(y, shore_line(x) - 0.9, shore_line(x) + 5.0) - 0.03
            verts.append((cx + x, y, z))
    w = columns + 1
    for j in range(len(rows) - 1):
        for i in range(columns):
            faces.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i))
    return mesh("sand", verts, faces, mat, smooth=True)


def spaced(a, b, count, power=1.6):
    return [a + (b - a) * (i / count) ** power for i in range(count + 1)]


@material
def foam(name="foam", thick=0.9, grain=9.0, top=None):
    """Very small bubbles, and light in all of them. It is not solid anywhere."""
    n = Nodes(name)
    p = n.geo.outputs["Position"]
    a, b = n.noise(p, grain, 8, 0.68, 0.5), n.noise(p, grain * 5, 5, 0.7)
    both = n.math("ADD", n.math("MULTIPLY", a, 0.7), n.math("MULTIPLY", b, 0.3))
    shape = n.node("ShaderNodeVertexColor", layer_name="thick").outputs[0]
    lace = n.value(both, 0.4, 0.62)
    alpha = n.math("MULTIPLY", n.math("MULTIPLY", shape, n.math("ADD", n.math("MULTIPLY", lace, 0.8), 0.2)), thick)
    light = n.node("ShaderNodeEmission", {"Color": (0.8, 0.87, 0.9), "Strength": n.value(both, 0.35, 0.7, 0.55, 1.25)}).outputs[0]
    clear = n.node("ShaderNodeBsdfTransparent").outputs[0]
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeMixShader", {0: alpha, 1: clear, 2: light}).outputs[0], out.inputs[0])
    return n.mat


def veil(name, points, thickness, mat):
    """A grid of points, each with how thick the foam is there."""
    rows, columns = len(points), len(points[0])
    faces = [(r * columns + c, r * columns + c + 1, (r + 1) * columns + c + 1, (r + 1) * columns + c) for r in range(rows - 1) for c in range(columns - 1)]
    obj = mesh(name, [p for row in points for p in row], faces, mat, smooth=True)
    layer = obj.data.color_attributes.new("thick", "FLOAT_COLOR", "POINT")
    for i, v in enumerate(v for row in thickness for v in row):
        layer.data[i].color = (v, v, v, 1)
    obj.lightgroup = "still"
    obj.visible_shadow = False
    return obj


def edge_of_foam():
    """What the water leaves behind each time, one line behind another."""
    for k, (back, wide, much) in enumerate(((0.0, 0.16, 1.0), (-0.34, 0.07, 0.5), (-0.85, 0.05, 0.28), (0.7, 0.1, 0.4))):
        points, thick = [], []
        for j in range(9):
            v = j / 8 * 2 - 1
            row, t = [], []
            for i in range(401):
                x = -14 + 28 * i / 400
                y = shore_line(x) + back + 0.12 * math.sin(x * 2.3 + k) + rough((x * 1.5, k * 3.0, 1), 0.3)
                y += v * wide * (1 + rough((x * 2.0, k, 7), 1.0))
                row.append((x, y, max(0.035, ground(x, y) + 0.05) - 0.02 * max(back, 0)))
                t.append(much * (1 - v * v) * (0.55 + 0.9 * max(rough((x * 0.9, k * 5.0, 3), 1.0) + 0.3, 0)))
            points.append(row)
            thick.append(t)
        veil("line", points, thick, foam("foam-line", 0.95, 14.0))


def far_foam():
    """It does not move with the rest."""
    x, y, z = place("farFoam")
    cx, cy = sum(x) / 2, y[0]
    rng = random.Random(5)
    for k in range(7):
        lie = cx + rng.uniform(-0.75, 0.75), cy + rng.uniform(-0.6, 0.6)
        flat = [[(lie[0] + 0.9 * u, lie[1] + 1.6 * v, 0.03 + 0.01 * k) for u in (i / 10 - 1 for i in range(21))] for v in (j / 6 - 1 for j in range(13))]
        veil("far", flat, [[0.9 * (1 - min(math.hypot(i / 10 - 1, j / 6 - 1), 1)) for i in range(21)] for j in range(13)], foam("foam-far", 0.95, 3.0))
    tall = [[(cx + 0.34 * u * (1.25 - v), cy, 0.02 + 1.25 * v) for u in (i / 8 - 1 for i in range(17))] for v in (j / 12 for j in range(13))]
    veil("far", tall, [[0.75 * (1 - abs(i / 8 - 1)) * (1 - j / 12) ** 0.7 for i in range(17)] for j in range(13)], foam("foam-far", 0.95, 3.0))


def near_foam():
    """It stands as high as somebody who was not tall. There is nobody in it, as far as one can see."""
    x, y, _ = place("nearFoam")
    cx, cy = sum(x) / 2, sum(y) / 2
    outline = [(0.0, 0.62), (0.12, 0.44), (0.35, 0.31), (0.7, 0.215), (0.98, 0.135), (1.12, 0.145), (1.3, 0.185), (1.38, 0.15), (1.43, 0.065), (1.5, 0.082), (1.58, 0.095), (1.66, 0.075), (1.72, 0.0)]

    def half(z):
        for (a, p), (b, q) in zip(outline, outline[1:]):
            if z <= b:
                return p + (q - p) * ease((z - a) / (b - a), 0, 1)
        return 0.0

    rng = random.Random(11)
    for k in range(11):
        back = (k - 5) * 0.045
        shrink = math.sqrt(max(1 - (back / 0.27) ** 2, 0.05))
        drift = rng.uniform(0, 9)
        points, thick = [], []
        for j in range(61):
            z = 1.78 * j / 60
            lean = -0.03 * math.sin(z * 1.6) + 0.02 * math.sin(z * 5 + drift)
            row, t = [], []
            for i in range(41):
                u = i / 20 - 1
                w = half(z) * 1.9 + 0.14
                row.append((cx + lean + u * w, cy + back + 0.05 * math.sin(u * 3 + z * 4 + drift), 0.02 + z))
                torn = 0.55 * rough((u * 1.3 + k, z * 1.5, 2), 1.0) + 0.3 * rough((u * 4, z * 5, k), 1.0)
                side = abs(u + 0.25 * torn) * w / max(half(z) + 0.03, 0.05)
                body = (1 - ease(side, 0.2, 1.55 + 0.5 * torn)) * shrink
                # The higher, the less of it there is. Where a face would be there is only light.
                t.append(body * (0.34 - 0.13 * ease(z, 0.3, 1.5)) * (0.55 + 0.9 * max(rough((u * 1.6, z * 2.4, k * 0.7 + 3), 1.0) + 0.35, 0)))
            points.append(row)
            thick.append(t)
        veil("she", points, thick, foam("foam-she", 1.0, 11.0))
    for k in range(5):
        r = 0.75 + 0.12 * k
        flat = [[(cx + r * 1.5 * u + 0.1 * math.sin(k * 2), cy + 0.1 + r * v * 0.9, 0.045 + 0.012 * k) for u in (i / 16 - 1 for i in range(33))] for v in (j / 12 - 1 for j in range(25))]
        veil("round-her", flat, [[0.8 * (1 - ease(math.hypot(i / 16 - 1, j / 12 - 1), 0.25, 1.0)) for i in range(33)] for j in range(25)], foam("foam-near", 0.9, 8.0))


def moved(frame, middle, at, turn):
    """The same wall, with nothing left of it but what stood there."""
    frame.matrix = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Translation((-middle, 0, 0))


def sea(see):
    x, y, _ = place("globe")
    globe = Vector((sum(x) / 2, 199, 31.7 - 1.7)).normalized()
    dome((0, 0, 1.7), heaven(tuple(globe)))
    light = FLOOR.lathe("globe", (sum(x) / 2, 199, 31.7), [(24 * math.sin(math.pi * k / 30) + 0.001, -24 * math.cos(math.pi * k / 30)) for k in range(31)], globe_light(), 64)
    light.lightgroup = "still"
    light.visible_shadow = light.visible_diffuse = False
    sands(0, [*spaced(0.9, 7.0, 150, 1.3), *spaced(7.05, 14.0, 90, 1.2)], sand(6.2), fall=1)
    water = FLOOR.sheet("water", [[((3 + 1.3 * q) * (2 * i / 60 - 1), q, 0.0) for i in range(61)] for q in spaced(7.0, 880, 90, 3.2)], sleeping())
    water.lightgroup = "still"
    edge_of_foam()
    if see["foam"] == "far":
        far_foam()
    elif see["foam"] == "near":
        near_foam()
    cx, cy, _ = place("clock")
    moved(BACK, 0.45, (sum(cx) / 2, cy[1], ground(sum(cx) / 2, cy[0]) - 0.02), math.radians(21))
    things.clock("now", None, see.get("pendulum", True) is not False)
    sx, sy, sz = place("flatStone")
    boulder("flat-stone", (sum(sx) / 2, sum(sy) / 2, 0.08), (0.62, 0.37, 0.27), stone("wall"), 12, flat=0.9, detail=72)
    slab = FLOOR.box("flat-top", (sx[0] + 0.05, sx[1] - 0.06), (sy[0] + 0.03, sy[1] - 0.04), (0.24, sz[1]), stone("wall"), 0.05, rough=0.05, seed=4)
    slab.modifiers[0].segments = 5
    if see["stone"] == "book":
        closed_book((sum(sx) / 2 - 0.1, sum(sy) / 2 - 0.1, sz[1]), 0.5)


@material
def globe_light():
    n = Nodes("globe-light")
    p = n.coord.outputs["Object"]
    spots = n.noise(p, 0.07, 6, 0.6, 0.6)
    e = n.node("ShaderNodeEmission", {"Color": n.ramp(spots, (0.35, (0.84, 0.88, 0.86)), (0.65, (1.0, 0.985, 0.93))), "Strength": 1.35})
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(e.outputs[0], out.inputs[0])
    return n.mat


def closed_book(at, turn):
    """Green cloth, and a good deal of it has gone grey."""
    m = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z")
    cover, pages = plain("green-cloth", (0.03, 0.1, 0.055), 0.85, 0, 0.35), plain("pages", (0.62, 0.56, 0.42), 0.9, 0, 0.2)
    made = [
        FLOOR.box("book", (-0.085, 0.085), (-0.06, 0.06), (0.0, 0.004), cover, 0.0015),
        FLOOR.box("book", (-0.081, 0.083), (-0.056, 0.058), (0.004, 0.03), pages, 0.001),
        FLOOR.box("book", (-0.085, 0.085), (-0.06, 0.06), (0.03, 0.034), cover, 0.0015),
        FLOOR.box("book", (-0.085, 0.085), (-0.063, -0.055), (0.0, 0.034), cover, 0.003),
    ]
    for o in made:
        o.matrix_world = m @ o.matrix_world


# The other way


@material
def black_rock():
    """It takes the light of the sea only where it is wet."""
    n = Nodes("black-rock")
    p = n.geo.outputs["Position"]
    drawn = n.node("ShaderNodeVectorMath", {0: p, 1: (0.16, 0.16, 0.05)}, operation="MULTIPLY").outputs[0]
    large, small = n.noise(drawn, 1.4, 8, 0.65, 0.9), n.noise(drawn, 9, 8, 0.7)
    colour = n.ramp(n.math("ADD", n.math("MULTIPLY", large, 0.6), n.math("MULTIPLY", small, 0.4)), (0.36, (0.006, 0.007, 0.009)), (0.55, (0.022, 0.025, 0.03)), (0.7, (0.06, 0.066, 0.074)))
    z = n.node("ShaderNodeSeparateXYZ", {0: p}).outputs[2]
    surface = n.node("ShaderNodeBsdfPrincipled", {"Base Color": colour, "Roughness": n.value(large, 0.35, 0.65, 0.3, 0.8), "Normal": n.bump(n.math("ADD", large, small), 1.0, 0.9)}).outputs[0]
    # The mist stands at its foot.
    haze = n.node("ShaderNodeEmission", {"Color": (0.24, 0.29, 0.335), "Strength": 0.8}).outputs[0]
    veil_ = n.value(n.math("ADD", z, n.math("MULTIPLY", large, 9.0)), 0.0, 17.0, 0.86, 0.03)
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeMixShader", {0: veil_, 1: surface, 2: haze}).outputs[0], out.inputs[0])
    return n.mat


def steps(v, seed):
    """Rock breaks along lines: it is flat, and then it jumps."""
    k = math.floor(v)
    t = ease(v - k, 0.78, 1.0)
    deep = lambda b: rough((b * 1.7, seed * 2.3, 1), 1.0)
    return deep(k) * (1 - t) + deep(k + 1) * t


def cliffs(cx):
    verts, faces = [], []
    nx, nz = 420, 90
    for j in range(nz + 1):
        t = j / nz
        for i in range(nx + 1):
            x = -86 + 172 * i / nx
            top = 36.5 + 2.6 * math.sin(x * 0.07 + 1) + 5.0 * steps(x * 0.13, 9) + 1.5 * steps(x * 0.5, 4) + rough((x * 0.5, 4, 1), 0.7)
            z = -0.5 + (top + 0.5) * t
            # Columns and clefts from top to bottom.
            shelf = steps(z * 0.11 + 0.4 * rough((x * 0.05, 3, 3), 1.0), 2)
            y = 70 + 5.0 * rough((x * 0.06, z * 0.015, 1), 1.6) + 4.2 * steps(x * 0.16 + 0.5 * shelf, 6) + 1.9 * steps(x * 0.47 + 1.3 * shelf, 8) + 2.2 * shelf + rough((x * 0.6, z * 0.5, 8), 0.8) + 0.2 * z - 7 * (abs(x) / 86) ** 2
            verts.append((cx + x, y, z))
    w = nx + 1
    for j in range(nz):
        for i in range(nx):
            faces.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i))
    rock = mesh("cliffs", verts, faces, black_rock())
    rock.lightgroup = "still"
    # About where Hester's window would be.
    window = FLOOR.box("her-window", (cx - 17.2, cx - 16.88), (60.0, 60.1), (28.3, 28.85), glow("her-light", (1.0, 0.55, 0.2), 2.6), 0)
    window.lightgroup = "still"


def nails(u):
    """They have come right through the planks, and nothing has had time to rust."""
    steel = plain("point", (0.5, 0.5, 0.48), 0.25, 0.9, 0.05)
    rng = random.Random(8)
    for z in (0.3, 0.78, 1.02, 1.5, 1.78):
        for k in range(10):
            x = u[0] + 0.07 + 0.86 * (k + 0.5) / 10 + rng.uniform(-0.02, 0.02)
            zz = z + rng.choice((-0.035, 0.035)) + rng.uniform(-0.01, 0.01)
            long = rng.uniform(0.014, 0.034)
            RIGHT.rod("nail-point", (x, -0.044, zz), (x + rng.uniform(-0.006, 0.006), -0.046 - long, zz + rng.uniform(-0.006, 0.004)), 0.0032, steel, 6)
            # A little light wood that came out with it.
            RIGHT.box("torn", (x - 0.008, x + 0.008), (-0.0475, -0.044), (zz - 0.018, zz + 0.014), plain("torn", (0.3, 0.2, 0.11), 0.9, 0, 0.2), 0.001, rough=0.004, seed=k)


def strand(see):
    """What he has come from: a door, and nothing round it."""
    cx = 100
    dome((cx, 0, 1.7), heaven())
    prints = []
    for k in range(9):
        y = 4.72 - k * 0.46
        prints.append((-0.05 + (0.11 if k % 2 else -0.11) + 0.02 * math.sin(k * 3), y, math.pi + (0.1 if k % 2 else -0.1)))
    sands(cx, [*spaced(2.4, 6.0, 330, 1.0), *spaced(6.1, 90, 110, 2.2)], sand(), prints)
    cliffs(cx)
    x, y, _ = place("door")
    u = shell.place("gardenDoor")[0]
    moved(RIGHT, sum(u) / 2, (sum(x) / 2, y[0], ground(0, y[0]) - 0.01), math.pi + math.radians(4))
    shell.garden_door("now", "boards2", "stop")
    nails(u)
    metal = iron()
    for z in (0.25, 1.73):
        RIGHT.box("hinge-plate", (u[0] + 0.02, u[0] + 0.1), (-0.05, -0.045), (z - 0.03, z + 0.06), metal, 0.002)
    ax, ay, _ = place("argus")
    at = (sum(ax) / 2 + 0.04, sum(ay) / 2, ground(1.05, 4.7) + 0.005)
    hound("sitting", at, math.radians(-104), ((0.12, 0, 0.8), 0.22, 0.02), 1.04)
