"""What the last night puts into the study: two people who sit still, two props at the other door, and a new lock.

The study's own `room` asks for these. So this must not bring a layout of its own.
"""

import math
import pathlib
import random
import sys

ART = pathlib.Path(__file__).resolve().parents[1]
if str(ART / "other") not in sys.path:
    sys.path.append(str(ART / "other"))

import bpy
from kit import Nodes, brass, cloth, iron, material, place, plain, wood
from mathutils import Matrix
from plants import curve
from shell import FLOOR, LEFT, shoes


def him():
    """In his chair, where nobody has ever seen him. His hands lie on the arms of it, as he has put them there."""
    import man

    # New cloth has a bloom on it, which turns white next to a candle. He has had this coat for eleven years.
    whole, man.cloth = man.cloth, lambda name, *_: old_cloth(name)
    smooth, man.hair = man.hair, lambda on: (smooth(on), uncombed(on), cuffs())
    x, y, _ = place("armchair")
    try:
        man.seated((sum(x) / 2, sum(y) / 2), math.radians(24))
    finally:
        man.cloth, man.hair = whole, smooth


@material
def old_cloth(name):
    """Creased where he bends, and shiny nowhere."""
    dark = {"his-coat": (0.021, 0.019, 0.02), "his-trousers": (0.02, 0.018, 0.018), "his-hair": (0.036, 0.033, 0.03)}[name]
    n = Nodes(f"old-{name}")
    p = n.coord.outputs["Object"]
    crease = n.noise(n.node("ShaderNodeVectorMath", {0: p, 1: (1.0, 1.0, 2.6)}, operation="MULTIPLY").outputs[0], 5.5, 3, 0.45, 1.6)
    worn = n.mix(n.value(n.noise(p, 9, 5, 0.6), 0.4, 0.7, 0, 0.7), dark, tuple(v * 1.9 for v in dark))
    return n.finish(worn, 1.0, crease, 0.9, 0.035, **{"Specular IOR Level": 0.1})


def cuffs():
    """Two fingers of a shirt. Hester sees to those."""
    linen = plain("old-cuff", (0.34, 0.32, 0.27), 0.95, 0, 0.2)
    for side in (-1, 1):
        ring = lambda r, d: [(side * 0.3 + r * math.cos(t), d, 0.52 + 0.171 + r * 0.9 * math.sin(t)) for t in [k / 32 * math.tau for k in range(33)]]
        FLOOR.sheet("old-cuff", [ring(0.047, 0.245), ring(0.0475, 0.275), ring(0.046, 0.296), ring(0.041, 0.297)], linen, 0.002)


def uncombed(on):
    """Nobody has cut it since the summer, and he has run his hands through it all evening."""
    rng = random.Random(21)
    shades = [plain(f"old-lock-{k}", c, 0.8, 0, 0.2) for k, c in enumerate(((0.022, 0.02, 0.018), (0.07, 0.066, 0.06), (0.15, 0.143, 0.132)))]
    for k in range(420):
        a = math.radians(rng.uniform(-136, 136))
        side, back = math.sin(a), -math.cos(a)
        # From the crown down over the ears and the collar, and each of them ends where it likes.
        low, out = rng.uniform(0.03, 0.12) + 0.02 * abs(side), rng.uniform(0.0, 0.02)
        points = [(rng.uniform(-0.02, 0.02), rng.uniform(-0.02, 0.03), 0.277), (0.045 * side, 0.045 * back, 0.269), (0.085 * side, 0.088 * back, 0.235), ((0.108 + out * 0.4) * side, (0.117 + out * 0.4) * back, 0.165), ((0.108 + out) * side, (0.116 + out) * back, (0.165 + low) / 2), ((0.1 + out * 1.6) * side, (0.108 + out * 1.6) * back, low)]
        turn = rng.uniform(-0.016, 0.016)
        way = curve([on((x + turn * i * 0.4, y, z)) for i, (x, y, z) in enumerate(points)], 0.016)
        for i, (p, q) in enumerate(zip(way, way[1:])):
            FLOOR.rod("old-lock", tuple(p), tuple(q), 0.0021 * (1 - 0.6 * i / len(way)), shades[k % 3], 5)


# Where she sits, and how far she is turned to the fire.
HER = ((-1.95, 2.1), math.radians(38))


def her():
    """She has brought her own chair, and sits at his fire with her back to everybody."""
    import hester

    chair()
    before = set(bpy.data.objects)
    hester.seated((0.005, -0.02), -15)
    knitting()
    bpy.context.view_layer.update()
    hester.turned(before, (0, 0, 0), HER[1], (*HER[0], 0))


def chair():
    """The chair with the rungs, out of the kitchen. Its script is made for the kitchen's own measures, and only this one thing is wanted."""
    source = (ART / "kitchen" / "furniture.py").read_text()
    start = source.index("def chair(")
    names = {"bpy": bpy, "math": math, "Matrix": Matrix, "FLOOR": FLOOR, "wood": wood, "plain": plain}
    exec(source[start : source.index("\ndef ", start)], names)
    names["chair"](HER[0], HER[1], "dark")


def knitting():
    """Blue. What there is of it hangs over her knee."""
    wool = cloth("blue-wool", (0.035, 0.07, 0.16), 90)
    grid = [[(0.1 + 0.2 * i / 10, 0.3 + 0.07 * math.sin(j / 9 * 1.5) + 0.012 * math.sin(i * 1.1 + j * 0.4), 0.56 - 0.3 * (j / 9) ** 1.4) for i in range(11)] for j in range(10)]
    FLOOR.sheet("knitting", grid, wool, 0.008)
    bone = plain("bone", (0.6, 0.55, 0.42), 0.4, 0, 0.05)
    FLOOR.rod("needle", (0.02, 0.27, 0.57), (0.34, 0.36, 0.6), 0.0032, bone, 8)
    FLOOR.rod("needle", (0.06, 0.36, 0.56), (0.36, 0.26, 0.61), 0.0032, bone, 8)


# The stone behind the old door is as wide as two props need.
OLD = (3.68, 3.93)


def prop(u, mat=None, metal=None):
    """From the hollow in the stone up to the second ledge of the door."""
    a, b = (u, 0.68, 0.09), (u, 0.075, 1.5)
    LEFT.beam("old-prop", a, b, 0.085, 0.075, mat or wood("raw", "z"), 0.006)
    shoes(LEFT, a, b, metal or iron())


def old_props(count):
    for u in OLD[:count]:
        prop(u)


def lock(keyed=True):
    """New, and still with the maker's grease on it. Its key hangs on a string, so that nobody can lose it. And then somebody takes it."""
    top = place("table")[2][1]
    cx, cy = 0.02, 0.93
    steel, yellow = plain("new-steel", (0.36, 0.37, 0.39), 0.28, 0.85, 0.06), brass()
    FLOOR.box("lock-case", (cx - 0.1, cx + 0.1), (cy - 0.06, cy + 0.06), (top + 0.001, top + 0.034), steel, 0.005)
    FLOOR.box("lock-plate", (cx - 0.115, cx - 0.095), (cy - 0.075, cy + 0.075), (top + 0.001, top + 0.042), yellow, 0.002)
    FLOOR.box("lock-tongue", (cx - 0.14, cx - 0.113), (cy + 0.005, cy + 0.045), (top + 0.01, top + 0.028), yellow, 0.002)
    FLOOR.lathe("lock-rose", (cx + 0.02, cy, top + 0.034), [(0.021, 0), (0.02, 0.003), (0.008, 0.0035), (0.001, 0.0036)], yellow, 24)
    for x in (-0.075, 0.075):
        for y in (-0.042, 0.042):
            FLOOR.lathe("lock-screw", (cx + x, cy + y, top + 0.034), [(0.006, 0), (0.005, 0.002), (0.001, 0.0022)], yellow, 12)
    if not keyed:
        return
    from shell import key

    key(FLOOR, (cx + 0.21, cy - 0.055, top + 0.006), steel, 0.11, 0.5)
    twine = plain("twine", (0.4, 0.28, 0.14), 1.0)
    points = [(cx + 0.166, cy - 0.079), (cx + 0.15, cy - 0.06), (cx + 0.155, cy - 0.02), (cx + 0.135, cy + 0.03), (cx + 0.1, cy + 0.045), (cx + 0.075, cy + 0.042)]
    for a, b in zip(points, points[1:]):
        FLOOR.rod("string", (*a, top + 0.004 + 0.03 * (a[0] < cx + 0.12)), (*b, top + 0.004 + 0.03 * (b[0] < cx + 0.12)), 0.0016, twine, 6)


def fallen(which):
    """The iron has skidded out of the hollow. One of them has rolled as far as the hearth, and the other one lies where it fell."""
    a, b = (((3.1, 0.9, 0.046), (4.45, 1.42, 0.05)), ((4.62, 1.0, 0.046), (3.3, 1.95, 0.05)))[which]
    LEFT.beam("fallen-prop", a, b, 0.085, 0.075, wood("raw", "z"), 0.006)
    shoes(LEFT, a, b, iron())
