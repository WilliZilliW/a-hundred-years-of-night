"""What can be moved in the great cellar: the trapdoor, two stones and one candle."""

import math

import borrow
import rock  # Before anything is measured.
import bpy
import kit
import marks
import things
from kit import Nodes, material, mesh, place, plain, rough, stone
from mathutils import Matrix, Vector

FLOOR, RIGHT = rock.FLOOR, rock.RIGHT


# The stones


def block(frame, u, d, z, turn=None, seed=0):
    return frame.box("squared-stone", u, d, z, rock.hewn("squared"), 0.013, turn=turn, rough=0.0035, seed=seed)


def by_wall(row):
    """`row` is what is left there. The third place is always empty."""
    here = {"both": ("flameStone", "pairStone"), "second": ("pairStone",), "none": ()}[row]
    rock.dust_by_wall([name for name in ("flameStone", "pairStone", "thirdPlace") if name not in here])
    for name in here:
        u, d, z = place(name)
        # As much dust as on the floor, so that they can be seen from the arch.
        with borrow.dust(0.92):
            block(RIGHT, u, d, z, seed=len(name))
        middle = (u[0] + u[1]) / 2
        (marks.flame if name == "flameStone" else marks.pair)(RIGHT, middle, d[1] + 0.0012, (z[0] + z[1]) / 2, 0.043)


def on_lid(pair, cut):
    with borrow.dust(0.3):
        x, y, z = place("flameOnLid")
        block(FLOOR, x, y, z, seed=3)
        middle = (z[0] + z[1]) / 2
        # The flame has room beside it, as if somebody had thought of that.
        marks.flame(FLOOR, -0.075, y[0] - 0.0012, middle, 0.045)
        if cut:
            marks.ring(FLOOR, 0.075, y[0] - 0.0012, middle, 0.043, 0.0068)
            crumbs()
        if pair == "none":
            return
        x, y, z = place("pairOnLid")
        askew = pair == "askew"
        turn = Matrix.Translation((0.035, -0.012, 0)) @ Matrix.Rotation(math.radians(-7), 4, "Z") if askew else Matrix.Identity(4)
        centre = Matrix.Translation(((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, 0))
        before = set(bpy.data.objects)
        block(FLOOR, x, y, z, seed=8)
        marks.pair(FLOOR, 0.0, y[0] - 0.0012, (z[0] + z[1]) / 2, 0.043)
        for obj in set(bpy.data.objects) - before:
            obj.matrix_world = centre @ turn @ centre.inverted() @ obj.matrix_world


def crumbs():
    """What the point has taken out of the stone."""
    import random

    rng = random.Random(12)
    pale = plain("chips", (0.15, 0.14, 0.12), 1.0)
    y = place("flameOnLid")[1][0]
    for _ in range(70):
        x, d, s = rng.gauss(0.075, 0.045), y - 0.002 - abs(rng.gauss(0.0, 0.02)), rng.uniform(0.0006, 0.0026)
        FLOOR.box("chip", (x - s, x + s), (d - s, d + s), (0.02, 0.02 + s), pale, 0, turn=(rng.uniform(0, 3), "Z", (x, d, 0)), rough=s * 0.3, seed=rng.random())


# The trapdoor


@material
def black_wood(wiped=True):
    """As black as a stove. He wiped it with his sleeve, so there is still some dust towards the corners."""
    n = Nodes(f"black-wood-{wiped}")
    p = n.place(kit.GRAIN["y"])
    grain = n.math("ADD", n.math("MULTIPLY", n.noise(p, 1.6, 8, 0.62, 1.6), 0.7), n.math("MULTIPLY", n.noise(p, 9, 5, 0.7), 0.3))
    colour = n.ramp(grain, (0.36, (0.0022, 0.0021, 0.002)), (0.66, (0.0085, 0.0078, 0.007)))
    shine = n.value(grain, 0.35, 0.65, 0.42, 0.62)
    if wiped:
        x, y, _ = place("trapdoor")
        at = n.geo.outputs["Position"]
        axes = n.node("ShaderNodeSeparateXYZ", {0: at})
        inside = lambda value, low, high: n.math("MINIMUM", n.math("SUBTRACT", value, low), n.math("SUBTRACT", high, value))
        a, b = inside(axes.outputs[0], *x), inside(axes.outputs[1], *y)
        # Round in the corners, like the reach of an arm.
        edge = n.math("DIVIDE", n.math("MULTIPLY", a, b), n.math("ADD", n.math("ADD", a, b), 0.02))
        smear = n.node("ShaderNodeVectorMath", {0: at, 1: (5, 13, 1)}, operation="MULTIPLY").outputs[0]
        ragged = n.math("ADD", n.math("MULTIPLY", n.math("SUBTRACT", n.noise(smear, 1.0, 6, 0.65), 0.5), 0.085), n.math("MULTIPLY", n.math("SUBTRACT", n.noise(at, 40, 4, 0.6), 0.5), 0.02))
        left = n.value(n.math("ADD", edge, ragged), -0.012, 0.012, 1.0, 0.0)
        thin = n.value(n.math("ADD", edge, ragged), 0.0, 0.06, 0.1, 0.012)
        dusty = n.math("MAXIMUM", left, thin)
        colour = n.mix(dusty, colour, (0.33, 0.324, 0.305))
        shine = n.math("ADD", shine, n.math("MULTIPLY", dusty, 0.45))
    return n.finish(colour, shine, grain, 0.4, 0.005, **{"Specular IOR Level": 0.22})


def curb():
    """The rim that the lid lies in, level with the floor."""
    x, y, _ = place("trapdoor")
    pale, wide = stone("wall"), 0.13
    for i, (a, b, c, e) in enumerate((
        (x[0] - wide, 0.04, y[0] - wide, y[0]), (0.04, x[1] + wide, y[0] - wide, y[0]),
        (x[0] - wide, -0.11, y[1], y[1] + wide), (-0.11, x[1] + wide, y[1], y[1] + wide),
        (x[0] - wide, x[0], y[0], 2.52), (x[0] - wide, x[0], 2.52, y[1]),
        (x[1], x[1] + wide, y[0], 2.36), (x[1], x[1] + wide, 2.36, y[1]),
    )):
        FLOOR.box("curb", (a + 0.002, b - 0.002), (c + 0.002, e - 0.002), (-0.2, 0.007), pale, 0.007, rough=0.002, seed=i)


def lid(raised=0.0):
    """`raised` in degrees. It turns at its far side."""
    x, y, z = place("trapdoor")
    before = set(bpy.data.objects)
    with borrow.dust(0.0):
        black = black_wood(not raised)
        planks = 5
        for i in range(planks):
            a, b = [x[0] + 0.008 + (x[1] - x[0] - 0.016) * (i + k) / planks for k in (0, 1)]
            FLOOR.box("plank", (a + 0.0022, b - 0.0022), (y[0] + 0.008, y[1] - 0.008), (-0.055, z[1] - 0.0015 * (i % 2)), black, 0.006, rough=0.0015, seed=i)
        if raised:
            for c in (0.16, 0.66):
                FLOOR.box("batten", (x[0] + 0.06, x[1] - 0.06), (y[0] + c, y[0] + c + 0.11), (-0.1, -0.055), black, 0.008, rough=0.002, seed=c)
        iron_ring()
    if raised:
        pivot = Vector((0, y[1], 0))
        turn = Matrix.Translation(pivot) @ Matrix.Rotation(math.radians(-raised), 4, "X") @ Matrix.Translation(-pivot)
        for obj in set(bpy.data.objects) - before:
            obj.matrix_world = turn @ obj.matrix_world


def iron_ring():
    """As wide as a saucer, and as round as if it had been drawn with a compass."""
    x, y, _ = place("lidRing")
    cx, cy, top = (x[0] + x[1]) / 2, (y[0] + y[1]) / 2 - 0.01, place("trapdoor")[2][1]
    metal = plain("ring-iron", (0.13, 0.125, 0.12), 0.42, 0.9, 0.2)
    big, thin, n, m = 0.066, 0.0078, 64, 14
    verts = []
    for i in range(n):
        a = i / n * math.tau
        for k in range(m):
            b = k / m * math.tau
            r = big + thin * math.cos(b)
            verts.append((cx + r * math.cos(a), cy + r * math.sin(a), top + 0.0105 + thin * math.sin(b) + 0.05 * max(0.0, r * math.sin(a))))
    faces = [(i * m + k, i * m + (k + 1) % m, ((i + 1) % n) * m + (k + 1) % m, ((i + 1) % n) * m + k) for i in range(n) for k in range(m)]
    mesh("iron-ring", verts, faces, metal, smooth=True)
    arc = [(cx, cy + big + 0.021 * math.cos(t), top + 0.021 * math.sin(t)) for t in [i / 12 * math.pi for i in range(13)]]
    for a, b in zip(arc, arc[1:]):
        FLOOR.rod("staple", a, b, 0.0062, metal, 10)
    FLOOR.lathe("staple-plate", (cx, cy + big, top - 0.001), [(0.036, 0), (0.036, 0.003), (0.03, 0.005)], metal, 20)


@material
def swallowed():
    """Rock that is there for as far as the light is let down."""
    n = Nodes("swallowed")
    p = n.geo.outputs["Position"]
    large, small = n.noise(p, 3.2, 7, 0.65), n.noise(p, 15, 8, 0.7)
    colour = n.ramp(large, (0.3, (0.05, 0.048, 0.045)), (0.7, (0.15, 0.142, 0.13)))
    colour = n.mix(n.value(small, 0.52, 0.7, 0, 0.6), colour, (0.025, 0.024, 0.023))
    z = n.node("ShaderNodeSeparateXYZ", {0: p}).outputs[2]
    gone = n.value(n.math("ADD", z, n.math("MULTIPLY", n.math("SUBTRACT", large, 0.5), 0.3)), -0.62, -0.1)
    return n.finish(n.mix(gone, (0, 0, 0), colour), 1.0, n.math("ADD", large, small), 0.8, 0.02, **{"Specular IOR Level": 0.0})


def shaft():
    """No steps. The rock goes down a little way in the light, and then there is nothing."""
    x, y, _ = place("trapdoor")
    rim = [(x[0], y[0]), (x[1], y[0]), (x[1], y[1]), (x[0], y[1])]
    ring = []
    for (a, b), (c, d) in zip(rim, rim[1:] + rim[:1]):
        ring += [(a + (c - a) * k / 22, b + (d - b) * k / 22) for k in range(22)]
    cx, cy = sum(x) / 2, sum(y) / 2
    levels, verts = [-0.17 - 0.06 * k for k in range(44)], []
    for z in levels:
        for a, b in ring:
            way = Vector((a - cx, b - cy)).normalized()
            out = 0.012 + min(1, (-0.15 - z) / 0.15) * (0.03 + abs(rough((a * 3, b * 3, z * 3), 0.16)) + rough((a * 9, b * 9, z * 9), 0.05))
            verts.append((a + way.x * out, b + way.y * out, z))
    w = len(ring)
    faces = [(k * w + i, k * w + (i + 1) % w, (k + 1) * w + (i + 1) % w, (k + 1) * w + i) for k in range(len(levels) - 1) for i in range(w)]
    mesh("shaft", verts, faces, swallowed(), smooth=True)


# The candle


def candle(name, base):
    """It has not burnt down by a hair."""
    x, y, z = place(name)
    frame = rock.LEFT if name == "stepCandle" else FLOOR
    p = frame.world(sum(x) / 2, sum(y) / 2, 0)
    with borrow.dust(0.0):
        things.tallow = lambda group: tallow(z[1])
        things.candlestick((p.x, p.y), base, z[1], "a")
    return Vector((p.x, p.y, z[1]))


def tallow(top):
    n = Nodes("wax")
    z = n.node("ShaderNodeSeparateXYZ", {0: n.geo.outputs["Position"]}).outputs[2]
    warm = n.value(z, top - 0.11, top + 0.004)
    strength = n.math("MULTIPLY", n.math("POWER", warm, 2.4), 1.5)
    n.finish((0.74, 0.62, 0.4), 0.45, **{"Subsurface Weight": 0.35, "Subsurface Radius": (0.02, 0.008, 0.003), "Emission Color": (1.0, 0.42, 0.1, 1), "Emission Strength": strength})
    return n.mat
