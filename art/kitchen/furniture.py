"""What stands and hangs in the kitchen."""

import math
import random

import bpy
import shell
import things
from hester import shawl_wool
from kit import Nodes, Style, brass, cloth, iron, material, mesh, place, plain, rough, rusty, wood
from mathutils import Matrix, Vector
from shapes import poker
from tools import BACK, FLOOR, LEFT, RIGHT, china, lead, lofted, shards


def table(time, two):
    if time == "later":
        before = set(bpy.data.objects)
        things.table(time)
        x, y, z = place("table")
        # It has gone down on its knees at the far end.
        pivot = Vector((x[0] + 0.1, 0, 0))
        fall = Matrix.Translation(pivot) @ Matrix.Rotation(math.radians(17.5), 4, "Y") @ Matrix.Rotation(math.radians(2), 4, "X") @ Matrix.Translation(-pivot)
        for obj in set(bpy.data.objects) - before:
            if obj.name.split(".")[0] == "leg" and obj.matrix_world.translation.x > sum(x) / 2:
                obj.matrix_world = Matrix.Translation((0.12, -0.05, 0.05)) @ Matrix.Translation(obj.matrix_world.translation) @ Matrix.Rotation(math.radians(82), 4, "Y") @ Matrix.Rotation(0.4, 4, "X") @ Matrix.Translation(-obj.matrix_world.translation) @ obj.matrix_world
            else:
                obj.matrix_world = fall @ obj.matrix_world
        shards(FLOOR, "table-shard", (1.0, 1.9), (1.4, 2.3), 0.003, 14, 0.05, plain("old-china", (0.5, 0.5, 0.48), 0.5, 0, 0.3), 88)
        return
    things.table(time)
    top = place("table")[2][1]
    if time == "before":
        dinner(top)
        return
    laid(top, two)


def laid(top, two):
    for name in ("candleA", "candleB"):
        x, y, z = place(name)
        things.candlestick((sum(x) / 2, sum(y) / 2), top, z[1], "a" if name == "candleA" else "b")
    white, steel = china(), plain("steel", (0.4, 0.4, 0.4), 0.25, 0.9)
    linen = cloth("table-linen", (0.5, 0.47, 0.4), 280)
    setting((0.1, 1.7), top, white, steel)
    if two:
        setting((1.0, 1.72), top, white, steel, plate=False)
    # The teapot, under its cosy, and the loaf.
    x, y = (0.72, 1.62) if two else (1.02, 2.02)
    brown = plain("teapot", (0.09, 0.035, 0.018), 0.18, 0, 0.1)
    FLOOR.lathe("teapot", (x, y, top), [(0.05, 0), (0.055, 0.006), (0.09, 0.04), (0.096, 0.075), (0.075, 0.115), (0.045, 0.13), (0.045, 0.136), (0.03, 0.148), (0.008, 0.152), (0.012, 0.166), (0.002, 0.174)], brown, 36)
    spout = [(x - 0.08, y - 0.01, top + 0.05), (x - 0.12, y - 0.015, top + 0.07), (x - 0.14, y - 0.017, top + 0.115), (x - 0.155, y - 0.018, top + 0.128)]
    for (a, b), r in zip(zip(spout, spout[1:]), (0.018, 0.013, 0.01)):
        FLOOR.rod("teapot-spout", a, b, r, brown, 14)
    arc = [(x + 0.085 + 0.05 * math.sin(t), y, top + 0.075 + 0.042 * math.cos(t)) for t in [k / 12 * math.pi for k in range(13)]]
    for a, b in zip(arc, arc[1:]):
        FLOOR.rod("teapot-handle", a, b, 0.008, brown, 10)
    loaf((-0.2, 2.24), top)
    cake(top, white)
    grid = [[(0.2 + 0.2 * i / 14 + 0.006 * math.sin(j * 0.4), 2.12 + 0.17 * j / 14, top + 0.004 + 0.012 * abs(rough((i * 0.25, j * 0.25, 5), 1.4)) * math.sin(math.pi * i / 14) * math.sin(math.pi * j / 14)) for i in range(15)] for j in range(15)]
    FLOOR.sheet("cloth", grid, linen, 0.0025)
    # A bowl of apples for no reason but their colour.
    FLOOR.lathe("wooden-bowl", (1.36, 1.84, top), [(0.05, 0), (0.06, 0.006), (0.11, 0.05), (0.12, 0.07), (0.112, 0.07), (0.1, 0.045), (0.002, 0.014)], wood("oak", "x"), 34)
    rng = random.Random(8)
    for i in range(6):
        a = i / 5 * math.tau
        r = 0.055 if i < 5 else 0
        apple((1.36 + r * math.cos(a), 1.84 + r * math.sin(a), top + (0.05 if i < 5 else 0.095)), rng)


def apple(at, rng):
    red, green = (0.32, 0.035, 0.018), (0.3, 0.25, 0.04)
    t = rng.random()
    skin = plain(f"apple{round(t * 3)}", tuple(a + (b - a) * round(t * 3) / 3 for a, b in zip(red, green)), 0.28, 0, 0.18)
    r = 0.034
    FLOOR.lathe("apple", at, [(0.004, -r * 0.82), (r * 0.6, -r * 0.85), (r * 0.95, -r * 0.3), (r, r * 0.15), (r * 0.75, r * 0.7), (r * 0.35, r * 0.82), (0.003, r * 0.62)], skin, 20)
    FLOOR.rod("stalk", (at[0], at[1], at[2] + r * 0.6), (at[0] + 0.004, at[1], at[2] + r * 1.15), 0.0016, wood("dark"), 5)


def setting(at, top, white, steel, plate=True):
    x, y = at
    if plate:
        FLOOR.lathe("dinner-plate", (x, y, top), [(0.07, 0), (0.075, 0.004), (0.115, 0.016), (0.115, 0.019), (0.074, 0.008), (0.002, 0.007)], white, 44)
        for dx, w in ((-0.15, 0.012), (0.145, 0.014)):
            FLOOR.beam("cutlery", (x + dx, y - 0.09, top + 0.003), (x + dx, y + 0.1, top + 0.004), w, 0.003, steel, 0.001)
    cx, cy = (x + 0.02, y + 0.17) if plate else (x, y)
    FLOOR.lathe("saucer", (cx, cy, top), [(0.03, 0), (0.05, 0.004), (0.072, 0.014), (0.07, 0.016), (0.045, 0.007), (0.001, 0.006)], white, 34)
    FLOOR.lathe("cup", (cx, cy, top + 0.007), [(0.02, 0), (0.022, 0.005), (0.036, 0.03), (0.043, 0.06), (0.04, 0.06), (0.033, 0.03), (0.002, 0.01)], white, 30)
    FLOOR.lathe("tea", (cx, cy, top + 0.056), [(0.0385, 0), (0.001, 0.0004)], plain("tea", (0.09, 0.028, 0.008), 0.08), 24)
    ring = [(cx + 0.04 + 0.016 * math.sin(t), cy, top + 0.04 + 0.016 * math.cos(t)) for t in [k / 10 * math.pi for k in range(11)]]
    for a, b in zip(ring, ring[1:]):
        FLOOR.rod("cup-handle", a, b, 0.0028, white, 8)


def loaf(at, top):
    x, y = at
    crust = plain("crust", (0.36, 0.17, 0.055), 0.9, 0, 0.4)
    FLOOR.cushion("loaf", (x - 0.12, x + 0.1), (y - 0.055, y + 0.055), (top, top + 0.1), crust, puff=0.45, lumps=0.015)
    FLOOR.box("board", (x - 0.16, x + 0.2), (y - 0.09, y + 0.09), (top - 0.001, top + 0.012), wood("raw", "x"), 0.005)
    FLOOR.cushion("slice", (x + 0.11, x + 0.18), (y - 0.05, y + 0.05), (top + 0.012, top + 0.026), plain("crumb", (0.62, 0.48, 0.28), 0.95, 0, 0.1), puff=0.4)


def cake(top, white):
    """No bigger than a hand, with one slice out of it."""
    x, y, z = place("cake")
    cx, cy = sum(x) / 2, sum(y) / 2
    FLOOR.lathe("cake-stand", (cx, cy, top), [(0.05, 0), (0.045, 0.006), (0.014, 0.014), (0.014, 0.034), (0.1, 0.04), (0.118, 0.046), (0.118, 0.05), (0.001, 0.047)], white, 40)
    r, low, high = 0.074, top + 0.05, top + 0.112
    # The slice is missing on the side that one sees.
    first, last = math.radians(-62), math.radians(246)
    n = 44
    angles = [first + (last - first) * i / n for i in range(n + 1)]
    ring = lambda q, h: [Vector((cx + q * math.cos(a), cy + q * math.sin(a), h + rough((a * 3, h * 40, 2), 0.004))) for a in angles]
    rows = [ring(r, low), ring(r * 1.01, low + 0.03), ring(r * 0.98, high - 0.006), ring(r * 0.9, high)]
    verts, faces = [], []
    for row in rows:
        verts += row
    k = n + 1
    for j in range(len(rows) - 1):
        faces += [(j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i) for i in range(n)]
    c0, c1 = len(verts), len(verts) + 1
    verts += [Vector((cx, cy, low)), Vector((cx, cy, high))]
    faces += [(3 * k + i, 3 * k + i + 1, c1) for i in range(n)]
    mesh("cake", verts, faces, plain("sugar", (0.74, 0.66, 0.5), 0.8, 0, 0.1), smooth=False)
    inside = []
    for i in (0, n):
        inside.append([rows[j][i] * 0.998 + Vector((cx, cy, rows[j][i].z)) * 0.002 for j in range(4)])
    for side in inside:
        v = side + [Vector((cx, cy, high)), Vector((cx, cy, low))]
        mesh("cake-inside", v, [tuple(range(6))], plain("sponge", (0.42, 0.24, 0.09), 1.0, 0, 0.35))
    for i in range(7):
        a = first + 0.35 + (last - first - 0.7) * i / 6
        FLOOR.lathe("currant", (cx + 0.052 * math.cos(a), cy + 0.052 * math.sin(a), high), [(0.006, 0), (0.007, 0.004), (0.001, 0.009)], plain("currant", (0.07, 0.012, 0.02), 0.35), 10)


def dinner(top):
    """Three caps, a loaf and a plumb line. They have gone out to eat in the sun."""
    loaf((0.3, 2.12), top)
    for i, (x, y, colour, turn) in enumerate(((-0.12, 1.68, (0.16, 0.13, 0.1), 0.4), (0.16, 1.86, (0.09, 0.1, 0.12), 2.6), (1.22, 1.78, (0.22, 0.17, 0.11), -1.0))):
        cap((x, y, top), cloth(f"cap{i}", colour, 180), turn)
    iron_, twine = plain("plumb", (0.36, 0.27, 0.12), 0.35, 0.9, 0.15), plain("twine", (0.5, 0.4, 0.24), 1.0)
    FLOOR.lathe("bob", (0.62, 1.7, top + 0.018), [(0.001, -0.05), (0.016, -0.012), (0.018, 0.018), (0.012, 0.03), (0.004, 0.034), (0.004, 0.044)], iron_, 22, "x")
    pts = [(0.665 + 0.045 * k, 1.7 + 0.05 * math.sin(k * 0.9) * (k / 8), top + 0.004) for k in range(11)]
    for a, b in zip(pts, pts[1:]):
        FLOOR.rod("line", a, b, 0.002, twine, 5)
    for i, (x, y) in enumerate(((0.55, 1.95), (0.92, 1.92))):
        tin = plain("enamel", (0.6, 0.59, 0.54), 0.3, 0, 0.12)
        FLOOR.lathe("mug", (x, y, top), [(0.036, 0), (0.041, 0.004), (0.042, 0.09), (0.038, 0.09), (0.036, 0.074), (0.001, 0.073)], tin, 26)
    FLOOR.box("cheese", (0.02, 0.12), (2.1, 2.17), (top, top + 0.05), plain("cheese", (0.62, 0.42, 0.14), 0.7, 0, 0.08), 0.008)


def point_and_mallet(at=None):
    """What the holes for the bars have been cut with. `at` is the middle, on a table."""
    x, y, z = place("point")
    if at is None:
        at = (sum(x) / 2, sum(y) / 2, z[0])
    cx, cy, top = at
    steel = plain("point-steel", (0.3, 0.3, 0.31), 0.34, 0.92, 0.22)
    bright = plain("point-tip", (0.62, 0.62, 0.62), 0.2, 0.95, 0.05)
    # The point: eight-sided, spread at the head by the mallet, and bright where it cuts.
    before = set(bpy.data.objects)
    FLOOR.lathe("point", (cx, cy, top + 0.011), [(0.0105, -0.105), (0.0128, -0.101), (0.0105, -0.094), (0.0092, -0.088), (0.0092, 0.05), (0.0062, 0.078)], steel, 8, "x")
    FLOOR.lathe("point-tip", (cx, cy, top + 0.011), [(0.0062, 0.078), (0.0012, 0.104)], bright, 8, "x")
    move = Matrix.Translation((cx, cy - 0.055, 0)) @ Matrix.Rotation(math.radians(9), 4, "Z") @ Matrix.Translation((-cx, -cy, 0))
    for obj in set(bpy.data.objects) - before:
        obj.matrix_world = move @ obj.matrix_world
    # The mallet: a round head of beech, worn hollow round the middle.
    before = set(bpy.data.objects)
    beech, ash = wood("raw", "x"), wood("door", "x")
    FLOOR.lathe("mallet", (cx + 0.09, cy, top + 0.053), [(0.044, -0.07), (0.05, -0.064), (0.052, -0.04), (0.0475, -0.008), (0.0475, 0.014), (0.052, 0.042), (0.05, 0.062), (0.044, 0.068)], beech, 36, "y")
    FLOOR.lathe("mallet-handle", (cx + 0.09, cy, top + 0.053), [(0.012, 0.03), (0.0125, -0.05), (0.0105, -0.1), (0.0135, -0.19), (0.0165, -0.215), (0.013, -0.23), (0.004, -0.234)], ash, 20, "x")
    move = Matrix.Translation((cx + 0.09, cy + 0.035, top + 0.053)) @ Matrix.Rotation(math.radians(-7), 4, "Z") @ Matrix.Rotation(math.radians(-8.5), 4, "Y") @ Matrix.Translation((-cx - 0.09, -cy, -top - 0.053))
    for obj in set(bpy.data.objects) - before:
        obj.matrix_world = move @ obj.matrix_world


@material
def ringed(name, level, high, low_colour, top_colour, shine, dusty=True):
    """What the rings are in. The tops of them catch what light there is, or nobody would see them across a room."""
    n = Nodes(name)
    z = n.node("ShaderNodeSeparateXYZ", {0: n.geo.outputs["Position"]}).outputs[2]
    dust = Style.dust
    if not dusty:  # What is in it is dust already.
        Style.dust = 0.0
    mat = n.finish(n.mix(n.value(z, level + high * 0.1, level + high * 0.75), low_colour, top_colour), shine)
    Style.dust = dust
    return mat


def basin(state):
    """The big basin, in the middle of the floor. `rings`, `still` or `dry`."""
    x, y, z = place("basin")
    cx, cy, high, big = sum(x) / 2, sum(y) / 2, z[1], (x[1] - x[0]) / 2
    old = state == "dry"
    white = plain("basin-white", (0.62, 0.61, 0.56), 0.16, 0, 0.05) if not old else plain("basin-old", (0.42, 0.41, 0.37), 0.8, 0, 0.4)
    blue = plain("basin-blue", (0.03, 0.055, 0.16), 0.2, 0, 0.05) if not old else plain("basin-chipped", (0.1, 0.075, 0.06), 0.9, 0, 0.5)
    wall = 0.006
    outside = [(big * 0.62, 0.0), (big * 0.66, 0.006), (big * 0.8, high * 0.42), (big * 0.9, high * 0.82), (big * 0.94, high - 0.006)]
    inside = [(big * 0.94 - wall, high - 0.006), (big * 0.9 - wall, high * 0.82), (big * 0.8 - wall, high * 0.42), (big * 0.66 - wall, 0.016), (0.001, 0.012)]
    FLOOR.lathe("basin", (cx, cy, 0.0), outside + inside, white, 72)
    # A round thing from the lathe is shut at both ends. The rim must not be, or the water would be under a lid.
    rim = [(big * 0.94 - wall, -0.008), (big * 0.945, -0.002), (big * 0.985, 0.0), (big, -0.005), (big * 0.985, -0.011), (big * 0.94, -0.012)]
    turns = [k / 72 * math.tau for k in range(72)]
    mesh(
        "basin-rim",
        [(cx + r * math.cos(a), cy + r * math.sin(a), high + h) for r, h in rim for a in turns],
        [(j * 72 + i, j * 72 + (i + 1) % 72, (j + 1) * 72 + (i + 1) % 72, (j + 1) * 72 + i) for j in range(len(rim) - 1) for i in range(72)],
        blue,
        smooth=True,
    )
    for side in (-1, 1):
        arc = [(cx + side * (big * 0.93 + 0.034 * math.sin(t)), cy + 0.052 * math.cos(t), high * 0.72 + 0.008 * math.sin(t)) for t in [k / 12 * math.pi for k in range(13)]]
        for a, b in zip(arc, arc[1:]):
            FLOOR.rod("basin-handle", a, b, 0.0062, blue, 10)
    level = high * 0.76 if not old else 0.062
    reach = big * (0.885 if not old else 0.79) - wall
    rows, sides, verts = 90, 96, []
    for j in range(rows + 1):
        r = reach * j / rows
        # They run out from the middle, where nothing has touched the water.
        wave = {"rings": 0.0075, "still": 0.0, "dry": 0.0095}[state] * math.cos(r / reach * math.tau * 4.0) * (0.6 + 0.4 * math.exp(-2.0 * r / reach)) * min(1, (reach - r) / 0.02)
        for i in range(sides):
            a = i / sides * math.tau
            verts.append((cx + r * math.cos(a), cy + r * math.sin(a), level + wave + (rough((r * 9 * math.cos(a), r * 9 * math.sin(a), 2), 0.002) if old else 0)))
    faces = [(j * sides + i, j * sides + (i + 1) % sides, (j + 1) * sides + (i + 1) % sides, (j + 1) * sides + i) for j in range(rows) for i in range(sides)]
    water = ringed("water", level, 0.0075, (0.008, 0.011, 0.013), (0.15, 0.15, 0.142), 0.07) if not old else ringed("basin-dust", level, 0.0095, (0.1, 0.098, 0.093), (0.46, 0.45, 0.42), 1.0, False)
    mesh("water", verts, faces, water, smooth=True)


def cap(at, mat, turn):
    x, y, z = at
    before = set(bpy.data.objects)
    grid = []
    for j in range(13):
        t = j / 12
        ring = []
        for i in range(33):
            a = i / 32 * math.tau
            r = 0.115 * math.sin(max(t, 0.001) * math.pi / 2) ** 0.7
            ring.append((r * math.cos(a) * 1.08, r * math.sin(a), 0.075 - 0.06 * t**2.6 + 0.008 * math.sin(a * 8) * t * (1 - t) * 2 + rough((a, t * 3, x), 0.014)))
        grid.append(ring)
    FLOOR.sheet("cap", grid, mat, 0.003)
    peak = [[((0.1 + 0.065 * k / 5) * math.cos(b), (0.1 + 0.065 * k / 5) * math.sin(b) * 0.95, 0.014 - 0.008 * k / 5) for b in [math.radians(-52 + 104 * i / 16) for i in range(17)]] for k in range(6)]
    FLOOR.sheet("peak", peak, mat, 0.005)
    move = Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, "Z")
    for obj in set(bpy.data.objects) - before:
        obj.matrix_world = move @ obj.matrix_world


def brazier():
    """A basket of charcoal on three legs, with a kettle at the edge of it."""
    x, y, z = place("brazier")
    cx, cy = sum(x) / 2, sum(y) / 2
    metal = plain("black-iron", (0.03, 0.028, 0.027), 0.55, 0.7, 0.3)
    for i in range(3):
        a = i / 3 * math.tau + 0.5
        FLOOR.rod("brazier-leg", (cx + 0.25 * math.cos(a), cy + 0.25 * math.sin(a), 0), (cx + 0.18 * math.cos(a), cy + 0.18 * math.sin(a), 0.78), 0.012, metal, 10)
    for h, r in ((0.5, 0.17), (0.64, 0.2), (0.78, 0.225)):
        ring = [(cx + r * math.cos(t), cy + r * math.sin(t), h) for t in [k / 36 * math.tau for k in range(37)]]
        for a, b in zip(ring, ring[1:]):
            FLOOR.rod("hoop", a, b, 0.009, metal, 8)
    for i in range(16):
        a = i / 16 * math.tau
        FLOOR.rod("basket", (cx + 0.165 * math.cos(a), cy + 0.165 * math.sin(a), 0.49), (cx + 0.225 * math.cos(a), cy + 0.225 * math.sin(a), 0.8), 0.006, metal, 8)
    FLOOR.lathe("tray", (cx, cy, 0.47), [(0.001, 0), (0.165, 0), (0.17, 0.02), (0.16, 0.012), (0.001, 0.01)], metal, 30)
    rng = random.Random(3)
    for i in range(190):
        r, a, s = 0.18 * math.sqrt(rng.random()), rng.uniform(0, math.tau), rng.uniform(0.016, 0.034)
        h = rng.uniform(0.5, 0.77)
        r *= 0.86 + 0.25 * (h - 0.5)
        hot = rng.random() < 0.72 - 0.8 * (r - 0.1)
        ash = plain("white-ash", (0.52, 0.49, 0.45), 1.0, 0, 0.2) if rng.random() < 0.4 else plain("coal", (0.03, 0.027, 0.025), 0.8)
        c = (cx + r * math.cos(a), cy + r * math.sin(a))
        e = FLOOR.box("charcoal", (c[0] - s, c[0] + s), (c[1] - s, c[1] + s), (h - s * 0.7, h + s * 0.7), things.ember() if hot else ash, s * 0.4, turn=(rng.uniform(0, 3), "Z", (*c, 0)), rough=s * 0.35, seed=i)
        if hot:
            # What glows and belongs to no light would be missing from the picture.
            e.lightgroup = "still"
    # The kettle.
    kx, ky, kz = cx + 0.06, cy + 0.02, 0.79
    skin = plain("sooty-kettle", (0.04, 0.036, 0.034), 0.4, 0.6, 0.35)
    FLOOR.lathe("kettle", (kx, ky, kz), [(0.08, 0), (0.1, 0.012), (0.105, 0.07), (0.085, 0.115), (0.05, 0.13), (0.05, 0.138), (0.012, 0.148), (0.014, 0.165), (0.002, 0.172)], skin, 34)
    pts = [(kx + 0.09, ky, kz + 0.05), (kx + 0.135, ky, kz + 0.09), (kx + 0.16, ky, kz + 0.135)]
    pts = [(2 * kx - a, b, c) for a, b, c in pts]
    for (a, b), r in zip(zip(pts, pts[1:]), (0.017, 0.012)):
        FLOOR.rod("kettle-spout", a, b, r, skin, 12)
    arc = [(kx + 0.085 * math.cos(t), ky, kz + 0.115 + 0.095 * math.sin(t)) for t in [k / 14 * math.pi for k in range(15)]]
    for a, b in zip(arc, arc[1:]):
        FLOOR.rod("kettle-handle", a, b, 0.006, skin, 8)
    # Bright grey drops on the flags all round it.
    for i in range(46):
        a, r, s = rng.uniform(0, math.tau), 0.2 + abs(rng.gauss(0, 0.16)), rng.uniform(0.005, 0.02)
        FLOOR.lathe("lead-drop", (cx + r * math.cos(a), cy + r * math.sin(a), 0.0), [(s, 0), (s * 0.85, 0.0025), (0.001, 0.004)], lead(), 14)


def her_chair(time, count=1):
    """A chair with a high back made of rungs, that stands with its back to the room."""
    x, y, _ = place("herChair")
    cx, cy = sum(x) / 2, sum(y) / 2
    if time == "later":
        frame_of_a_chair((cx, cy), -0.12, 0)
        if count == 2:
            frame_of_a_chair((cx - 0.72, cy + 0.1), 0.2, 1)
        return
    chair((cx, cy), 0.08, "dark")


def chair(at, turn, kind, seat=True, broken=0, high=1.02):
    before = set(bpy.data.objects)
    v, h = wood(kind, "z"), wood(kind, "x")
    w, d = 0.235, 0.215
    for s in (-1, 1):
        # The back posts lean a little, the front ones carry the arms.
        FLOOR.beam("back-post", (s * w, -d, 0), (s * (w + 0.005), -d, 0.45), 0.036, 0.036, v, 0.01)
        FLOOR.beam("back-post", (s * (w + 0.005), -d, 0.45), (s * (w + 0.015), -d - 0.075, high), 0.034, 0.034, v, 0.01)
        FLOOR.lathe("finial", (s * (w + 0.015), -d - 0.077, high - 0.005), [(0.012, 0), (0.02, 0.016), (0.012, 0.036), (0.002, 0.042)], v, 14)
        FLOOR.beam("front-post", (s * (w + 0.015), d, 0), (s * (w + 0.015), d, 0.66), 0.036, 0.036, v, 0.01)
        if not (broken and s < 0):
            FLOOR.beam("arm", (s * (w + 0.01), -d - 0.03, 0.67), (s * (w + 0.02), d + 0.03, 0.665), 0.05, 0.025, wood(kind, "y"), 0.009)
        for q in (0.16, 0.3):
            FLOOR.rod("side-rung", (s * w, -d, q), (s * (w + 0.012), d, q), 0.011, wood(kind, "y"), 10)
    for q in (0.2, 0.33):
        FLOOR.rod("front-rung", (-w, d, q), (w, d, q), 0.011, h, 10)
    FLOOR.rod("back-rung", (-w, -d, 0.24), (w, -d, 0.24), 0.011, h, 10)
    for i, q in enumerate((0.56, 0.71, 0.86)):
        if broken and i == broken - 1 + 1:
            continue
        lean = -d - 0.075 * (q - 0.45) / 0.57
        grid = [[(-w + 2 * w * k / 10, lean - 0.03 * math.sin(k / 10 * math.pi), q + dz + (0.018 * math.sin(k / 10 * math.pi) if dz > 0 else 0)) for k in range(11)] for dz in (-0.035, 0.035)]
        FLOOR.sheet("ladder", grid, h, 0.011)
    for a, b in (((-w, -d), (w, -d)), ((-w, d), (w, d)), ((-w, -d), (-w, d)), ((w, -d), (w, d))):
        FLOOR.rod("seat-rail", (*a, 0.445), (*b, 0.445), 0.014, h, 10)
    if seat:
        rush = plain("rush", (0.36, 0.26, 0.11), 0.9, 0, 0.35)
        for k in range(24):
            t = -d + 2 * d * (k + 0.5) / 24
            FLOOR.beam("rush", (-w + 0.005, t, 0.452), (w - 0.005, t, 0.452 + 0.004 * math.sin(k)), 0.017, 0.022, rush, 0.005)
    move = Matrix.Translation((*at, 0)) @ Matrix.Rotation(turn, 4, "Z")
    made = set(bpy.data.objects) - before
    for obj in made:
        obj.matrix_world = move @ obj.matrix_world
    return made


def frame_of_a_chair(at, turn, which):
    chair(at, turn, "rotten", seat=False, broken=which + 1, high=1.02)
    straw = plain("rotten-rush", (0.17, 0.15, 0.115), 1.0, 0, 0.3)
    rng = random.Random(30 + which)
    for _ in range(46):
        x, y, t, s = at[0] + rng.gauss(0, 0.13), at[1] + rng.gauss(0, 0.13), rng.uniform(0, 3), rng.uniform(0.04, 0.13)
        FLOOR.rod("old-rush", (x, y, 0.006), (x + s * math.cos(t), y + s * math.sin(t), 0.008 + 0.02 * rng.random()), 0.003, straw, 4)


def where_she_sat():
    """The frame of it, with its back to the door, and a poker as thin as a knitting needle."""
    u, _, _ = place("backDoor")
    at = RIGHT.world(sum(u) / 2, 0.36, 0)
    turn = math.atan2(0.8, -0.6)
    frame_of_a_chair((at[0], at[1]), turn, 0)
    along, out = Vector((math.cos(turn), math.sin(turn), 0)), Vector((-0.8, -0.6, 0))
    a, b = Vector(at) - along * 0.42 + out * 0.02, Vector(at) + along * 0.46 + out * 0.1
    a.z, b.z = 0.475, 0.47
    poker(FLOOR, tuple(a), tuple(b), iron())


def behind_her_chair(z):
    """How far back the rungs of her chair reach at a height."""
    return -0.215 - 0.075 * (min(z, 1.02) - 0.45) / 0.57 - 0.048


def on_her_chair():
    """Her shawl over one corner of the back, and her book on the seat, face down."""
    x, y, _ = place("herChair")
    cx, cy = sum(x) / 2, sum(y) / 2
    before = set(bpy.data.objects)
    wool = shawl_wool()
    grid = []
    for j in range(34):
        t = j / 33
        row = []
        for i in range(41):
            s = i / 40 - 0.5
            # Folded to a triangle. The point hangs down behind, a little to one side.
            long = 0.13 + 0.42 * max(0.0, 1 - abs(s + 0.06) * 2.1) ** 0.8
            over = -0.17 + (long + 0.17) * t
            fold = math.sin(s * 34 + 1.6 * math.sin(t * 2.2)) * (0.25 + t)
            u = -0.02 + s * (0.44 - 0.1 * t)
            top = 0.955 + 0.02 * math.sin(s * 5 + 1)
            if over < 0:
                d, z = behind_her_chair(top) + 0.085 - 0.006 * fold, top + over
            else:
                z = top - over
                d = behind_her_chair(z) - 0.012 - 0.011 * fold
            near = max(0.0, 1 - abs(over) / 0.045)
            d += (0.045 if over >= 0 else -0.04) * near
            z += 0.018 * near
            row.append((u, d, z))
        grid.append(row)
    FLOOR.sheet("shawl", grid, wool, 0.006)
    rng = random.Random(4)
    for u, d, z in grid[-1]:
        FLOOR.rod("fringe", (u, d, z), (u + rng.uniform(-0.006, 0.006), d - 0.004, z - 0.038), 0.0022, wool, 4)
    FLOOR.cushion("seat-cushion", (-0.2, 0.2), (-0.19, 0.2), (0.46, 0.51), cloth("seat-cushion", (0.1, 0.13, 0.12), 120), puff=0.45)
    FLOOR.box("book", (-0.09, 0.09), (-0.06, 0.08), (0.51, 0.54), plain("book", (0.03, 0.05, 0.075), 0.5, 0, 0.2), 0.004)
    move = Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(0.08, 4, "Z")
    for obj in set(bpy.data.objects) - before:
        obj.matrix_world = move @ obj.matrix_world


def second_chair():
    """Against the wall, with a basket on it."""
    at = LEFT.world(3.2, 0.3, 0)
    turn = math.atan2(-0.6, 0.8) + math.pi
    chair((at[0], at[1]), turn, "oak", True, high=0.96)
    straw = plain("wicker", (0.3, 0.19, 0.08), 0.85, 0, 0.4)
    for j in range(9):
        r, h = 0.115 + 0.006 * j, 0.465 + 0.02 * j
        ring = [(at[0] + r * (1 + 0.02 * math.sin(16 * t + (j % 2) * math.pi)) * math.cos(t), at[1] + r * (1 + 0.02 * math.sin(16 * t + (j % 2) * math.pi)) * math.sin(t), h) for t in [k / 32 * math.tau for k in range(33)]]
        for a, b in zip(ring, ring[1:]):
            FLOOR.rod("wicker", a, b, 0.0105, straw, 6)
    arc = [(at[0] + 0.15 * math.cos(t) * 0.6, at[1] + 0.15 * math.cos(t) * 0.8, 0.62 + 0.17 * math.sin(t)) for t in [k / 14 * math.pi for k in range(15)]]
    for a, b in zip(arc, arc[1:]):
        FLOOR.rod("basket-handle", a, b, 0.009, straw, 8)
    FLOOR.cushion("mending", (at[0] - 0.09, at[0] + 0.1), (at[1] - 0.09, at[1] + 0.09), (0.56, 0.67), cloth("mending", (0.5, 0.47, 0.4), 200), puff=0.45, lumps=0.05)


def hanging(time):
    """From the beams: onions, herbs, a ham and a few things of copper."""
    if time != "now":
        if time == "later":
            for x in (-1.9, -0.6, 1.5):
                FLOOR.rod("old-hook", (x, 3.6, 2.56), (x, 3.6, 2.44), 0.006, rusty(), 6)
        return
    metal, green, brown = iron(), plain("herbs", (0.1, 0.11, 0.05), 1.0, 0, 0.5), plain("dry", (0.23, 0.16, 0.07), 1.0, 0, 0.5)
    rng = random.Random(21)
    for x, y, kind in ((-1.95, 3.6, "herbs"), (-1.62, 3.6, "onions"), (-0.72, 5.0, "herbs"), (1.18, 3.6, "ham"), (1.62, 3.6, "herbs"), (2.0, 3.6, "onions"), (-2.35, 3.6, "ham")):
        FLOOR.rod("hook", (x, y, 2.56), (x, y, 2.47), 0.005, metal, 6)
        if kind == "herbs":
            mat = green if rng.random() < 0.5 else brown
            for _ in range(70):
                a, r, s = rng.uniform(0, math.tau), rng.uniform(0.02, 0.09), rng.uniform(0.16, 0.3)
                FLOOR.rod("stem", (x, y, 2.48), (x + r * math.cos(a), y + r * math.sin(a), 2.48 - s), 0.0032, mat, 4)
        elif kind == "onions":
            skin = plain("onion", (0.42, 0.2, 0.065), 0.4, 0, 0.25)
            for k in range(11):
                a = k * 2.4
                r = 0.026 + 0.008 * rng.random()
                at = (x + 0.035 * math.cos(a), y + 0.035 * math.sin(a), 2.42 - 0.042 * k)
                FLOOR.lathe("onion", at, [(0.002, -r), (r * 0.8, -r * 0.6), (r * 1.05, 0), (r * 0.7, r * 0.7), (r * 0.16, r * 1.2), (0.002, r * 1.6)], skin, 16)
        else:
            FLOOR.lathe("ham", (x, y, 2.08), [(0.002, 0), (0.06, 0.012), (0.1, 0.07), (0.105, 0.14), (0.075, 0.24), (0.035, 0.33), (0.028, 0.37), (0.035, 0.395), (0.002, 0.4)], plain("ham", (0.17, 0.065, 0.03), 0.55, 0, 0.35), 24).scale.y = 0.72


def coats():
    """His coat and her cloak on the hooks by the steps."""
    LEFT.box("coat-rail", (3.02, 3.36), (0.0, 0.022), (1.66, 1.74), wood("dark", "x"), 0.006)
    for x, colour, long in ((3.1, (0.045, 0.047, 0.05), 0.86), (3.27, (0.07, 0.03, 0.028), 0.98)):
        LEFT.rod("peg", (x, 0.02, 1.69), (x, 0.085, 1.72), 0.009, wood("dark", "z"), 8)
        grid = []
        for j in range(26):
            t = j / 25
            row = []
            for i in range(27):
                s = i / 26 - 0.5
                wide = 0.05 + 0.15 * min(1, t * 3.2) + 0.05 * t
                row.append((x + s * wide * 1.35, 0.035 + 0.075 * (1 - (2 * s) ** 2) * min(1, 0.4 + t * 2) + 0.014 * math.sin(s * 24 + 2 * math.sin(t * 2)) * (0.3 + t), 1.71 - long * t + 0.02 * math.cos(s * 6) * (1 - t)))
            grid.append(row)
        LEFT.sheet("coat", grid, cloth(f"coat{long}", colour, 160), 0.008)


def litter(time):
    if time == "before":
        lime = plain("lime-crumb", (0.5, 0.47, 0.4), 1.0)
        shell.crumbs(BACK, (0.1, 4.8), (0.1, 1.6), 0, 120, 0.007, 41, lime)
        shell.crumbs(RIGHT, (0.2, 3.4), (0.4, 1.8), 0, 80, 0.007, 42, lime)
        rng = random.Random(44)
        for _ in range(80):
            x, y, a = rng.uniform(-1.6, 2.0), rng.uniform(0.9, 4.4), rng.uniform(0, 3)
            FLOOR.beam("shaving", (x, y, 0.006), (x + math.cos(a) * 0.05, y + math.sin(a) * 0.05, 0.008), 0.012, 0.0012, wood("raw", "z"), 0)
    elif time == "now":
        # A mat before the fire.
        x, y = (-0.75, 0.95), (4.62, 5.12)
        grid = [[(x[0] + (x[1] - x[0]) * i / 44, y[0] + (y[1] - y[0]) * j / 24, 0.012 + 0.008 * abs(rough((i * 0.3, j * 0.3, 1), 1.0))) for i in range(45)] for j in range(25)]
        FLOOR.sheet("mat", grid, rag_mat(), 0.008)
    else:
        shell.crumbs(BACK, (0.1, 4.8), (0.05, 1.2), 0, 220, 0.009, 53)
        shell.crumbs(RIGHT, (0.1, 3.8), (0.05, 1.6), 0, 180, 0.009, 52)
        shell.crumbs(LEFT, (2.0, 4.5), (0.05, 1.4), 0, 170, 0.009, 54)
        shell.crumbs(FLOOR, (-3.0, 3.0), (0.4, 5.0), 0, 260, 0.005, 55)
        rng = random.Random(56)
        dead = plain("leaf", (0.13, 0.11, 0.085), 1.0, 0, 0.5)
        for _ in range(110):
            x, y = rng.uniform(-2.5, 3.0), rng.uniform(0.6, 5.2)
            a, s = rng.uniform(0, 6), rng.uniform(0.012, 0.03)
            p = lambda q, r, h: (x + (math.cos(a) * q - math.sin(a) * r) * s, y + (math.sin(a) * q + math.cos(a) * r) * s, h * s + 0.003)
            FLOOR.sheet("dead-leaf", [[p(-1, -0.1, 0.1), p(-0.3, -0.6, 0.5), p(0.5, -0.45, 0.5), p(1.2, 0, 0.2)], [p(-1, 0.1, 0.1), p(-0.3, 0.6, 0.55), p(0.5, 0.45, 0.4), p(1.2, 0.02, 0.2)]], dead)


def rag_mat():
    """Strips of everything that they have ever worn out, in rows."""
    from kit import Nodes, _cache

    if "rag-mat" in _cache and _cache["rag-mat"].name in bpy.data.materials:
        return _cache["rag-mat"]
    n = Nodes("rag-mat")
    p = n.geo.outputs["Position"]
    y = n.node("ShaderNodeSeparateXYZ", {0: p}).outputs[1]
    row = n.math("FLOOR", n.math("MULTIPLY", y, 26))
    pick = n.node("ShaderNodeTexWhiteNoise", {"W": row}, noise_dimensions="1D").outputs[0]
    colour = n.ramp(pick, (0.0, (0.12, 0.03, 0.025)), (0.3, (0.05, 0.06, 0.08)), (0.55, (0.2, 0.15, 0.08)), (0.8, (0.07, 0.075, 0.05)), (1.0, (0.24, 0.2, 0.14)))
    fine = n.noise(p, 90, 3, 0.6)
    colour = n.mix(n.value(fine, 0.4, 0.7, 0, 0.5), colour, (0.03, 0.025, 0.02))
    _cache["rag-mat"] = n.finish(colour, 0.98, fine, 0.6, 0.005)
    return _cache["rag-mat"]


def bag(u=None, mid=0.23):
    """Packed for longer than a night. `u`: along the wall, and `mid`: how far from it, if it is not in its place."""
    u = u or place("bag")[0]
    hide, strap = plain("bag-hide", (0.12, 0.05, 0.02), 0.45, 0, 0.3), plain("strap", (0.035, 0.016, 0.009), 0.5, 0, 0.2)
    rows = []
    mu, md = (u[0] + u[1]) / 2, mid
    for h, wide, deep in ((0.0, 0.2, 0.125), (0.02, 0.213, 0.135), (0.14, 0.217, 0.138), (0.26, 0.2, 0.1), (0.33, 0.182, 0.045), (0.345, 0.18, 0.028)):
        ring = []
        for i in range(40):
            t = i / 40 * math.tau
            c, s = math.cos(t), math.sin(t)
            q = 4.0
            r = (abs(c) ** q + abs(s) ** q) ** (-1 / q)
            ring.append(RIGHT.world(mu + wide * r * c + rough((i * 0.4, h * 8, 1), 0.012), md + deep * r * s + rough((i * 0.4, h * 8, 6), 0.014), h + 0.004))
        rows.append(ring)
    obj = lofted("bag", rows, hide)
    m = obj.modifiers.new("smooth", "SUBSURF")
    m.levels = m.render_levels = 2
    RIGHT.box("bag-frame", (mu - 0.18, mu + 0.18), (md - 0.016, md + 0.016), (0.342, 0.36), brass(), 0.005)
    for x in (mu - 0.11, mu + 0.11):
        pts = [(x, md + 0.145, 0.02), (x, md + 0.15, 0.15), (x, md + 0.112, 0.27), (x, md + 0.05, 0.352), (x, md, 0.374), (x, md - 0.05, 0.35)]
        for a, b in zip(pts, pts[1:]):
            RIGHT.beam("bag-strap", a, b, 0.032, 0.006, strap, 0.002)
        RIGHT.box("buckle", (x - 0.022, x + 0.022), (md + 0.146, md + 0.158), (0.13, 0.175), brass(), 0.004)
    arc = [(mu + 0.075 * math.cos(t), md, 0.365 + 0.075 * math.sin(t)) for t in [k / 12 * math.pi for k in range(13)]]
    for a, b in zip(arc, arc[1:]):
        RIGHT.rod("bag-handle", a, b, 0.0095, strap, 10)
    # The good umbrella, through the straps.
    black = cloth("umbrella", (0.02, 0.022, 0.03), 200)
    RIGHT.rod("umbrella-stick", (u[0] - 0.12, md + 0.06, 0.4), (u[1] + 0.16, md + 0.05, 0.375), 0.0075, wood("oak", "x"), 10)
    RIGHT.rod("umbrella", (u[0] - 0.04, md + 0.06, 0.4), (u[1] + 0.12, md + 0.05, 0.377), 0.02, black, 12)
    hook = [(u[0] - 0.12 - 0.035 * math.sin(t), md + 0.06, 0.4 - 0.035 + 0.035 * math.cos(t)) for t in [k / 8 * math.pi for k in range(9)]]
    for a, b in zip(hook, hook[1:]):
        RIGHT.rod("umbrella-hook", a, b, 0.0085, wood("oak", "x"), 10)
