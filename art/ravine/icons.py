"""Pictures of the things that are carried down into the ravine, from the same models as the place itself.

blender -b --factory-startup --python art/ravine/icons.py -- <folder> [name...]
"""

import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import borrow  # First: it sets the layout.

import bpy
import stuff  # Second: it knows in which order the study's scripts can be loaded.
from mathutils import Matrix, Vector
from shoot import shoot


def coil():
    """Forty feet of it, as it hangs on a nail in the coach-house."""
    turns, points = 7, []
    for i in range(turns * 30 + 1):
        a = i / 30 * math.tau
        k = i / 30
        r = 0.155 + 0.012 * math.sin(k * 2.4) + 0.006 * math.sin(a * 3 + k)
        points.append(Vector((r * math.cos(a), r * math.sin(a), 0.01 + 0.0125 * k + 0.008 * math.sin(a * 2 + k * 1.7))))
    stuff.rope(points, 0.0125)
    # The last turn goes round the others, and holds them together.
    wrap = []
    for i in range(3 * 16 + 1):
        a = i / 16 * math.tau
        wrap.append(Vector((0.155 + 0.05 * math.cos(a), -0.03 + 0.021 * i / 16, 0.052 + 0.062 * math.sin(a))))
    stuff.rope([*wrap, Vector((0.25, 0.06, 0.03)), Vector((0.27, 0.0, 0.012))], 0.0125)
    return Vector((0.02, 0, 0.04)), 0.48


def bundle():
    """Kitchen candles, tied up with kitchen string."""
    places = [(0, 0), (1, 0), (2, 0), (3, 0), (0.5, 0.87), (1.5, 0.87), (2.5, 0.87), (1, 1.74), (2, 1.74)]
    for k, (u, v) in enumerate(places):
        before = set(bpy.data.objects)
        # Each is made in a place of its own, so that the wax has run down differently on each.
        stuff.candle((k, 0, 0), 0.17 + 0.004 * (k % 3))
        lay = Matrix.Translation(Vector((0.004 * (k % 4), (u - 1.5) * 0.0255, 0.0128 + v * 0.0255))) @ Matrix.Rotation(math.radians(90), 4, "Y") @ Matrix.Translation((-k, 0, 0))
        for o in set(bpy.data.objects) - before:
            o.matrix_world = lay @ o.matrix_world
    for x in (-0.055, -0.105):
        ring = [Vector((x + 0.004 * math.sin(a * 2), 0.0 + (0.058 - 0.022 * max(math.sin(a), 0)) * math.cos(a), 0.03 + 0.035 * math.sin(a))) for a in [k / 28 * math.tau for k in range(29)]]
        stuff.rope(ring, 0.0019)
    return Vector((-0.08, 0, 0.03)), 0.25


def burning():
    top = Vector((0, 0, 0.1))
    stuff.candle(top, 0.1, None, True)
    stuff.small_flame(top + Vector((0, 0, 0.006)), "", 0.05, 1.1)
    bpy.context.scene.collection.objects.link(glow := bpy.data.objects.new("glow", bpy.data.lights.new("glow", "POINT")))
    glow.location, glow.data.energy, glow.data.color, glow.data.shadow_soft_size = top + Vector((0, 0, 0.03)), 0.06, (1.0, 0.5, 0.17), 0.006
    return Vector((0, 0, 0.075)), 0.19


def end():
    """The lower end, with the turns that keep it from coming apart."""
    points = [(-0.19, 0.1, 0.012), (-0.1, 0.07, 0.014), (0.0, 0.05, 0.012), (0.08, 0.0, 0.014), (0.06, -0.07, 0.013), (-0.03, -0.075, 0.014), (-0.08, -0.02, 0.03), (-0.02, 0.035, 0.038), (0.07, 0.07, 0.016), (0.15, 0.06, 0.013)]
    stuff.rope([Vector(p) for p in points], 0.0135, True)
    tip = Vector((0.145, 0.061, 0.013))
    stuff.rope([tip + Vector((-0.02 + 0.0022 * k / 8, 0.0145 * math.cos(k / 8 * math.tau), 0.0145 * math.sin(k / 8 * math.tau))) for k in range(8 * 11)], 0.0015)
    return Vector((-0.02, 0.0, 0.015)), 0.4


folder = pathlib.Path(sys.argv[sys.argv.index("--") + 1]).resolve()
wanted = sys.argv[sys.argv.index("--") + 2 :]
folder.mkdir(parents=True, exist_ok=True)
for name, make in (("rope", coil), ("candles", bundle), ("candle", burning), ("rope-end", end)):
    if wanted and name not in wanted:
        continue
    shoot(make, folder / f"{name}.png")
    print("DONE", name)
