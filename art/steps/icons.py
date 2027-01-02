"""The pictures of the two things that are carried on the 20th: Hester's clothes-line, and the hammer with its nails.

blender -b --factory-startup --python art/steps/icons.py -- <folder>
"""

import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "study"))
sys.path.append(str(HERE))
import bpy
import goods
import rope
from mathutils import Matrix, Vector
from shell import FLOOR
from shoot import shoot


def line():
    points = rope.coil((0, 0, 0.0), 0.12, 8, 1, 1.15, 0.008)
    x, y, z = points[-1]
    points += [(x + 0.03, y - 0.05, z + 0.01), (0.05, -0.12, 0.05), (0.1, -0.165, 0.02), (0.165, -0.15, 0.012)]
    rope.line("clothes-line", points, 0.0092, twist=110)
    return Vector((0.01, -0.02, 0.03)), 0.37


def hammer():
    goods.hammer(FLOOR, True)
    bpy.context.view_layer.update()
    turn = Matrix.Rotation(0.75, 4, "Z")
    for o in list(bpy.data.objects):
        o.matrix_world = turn @ o.matrix_world
    before = set(bpy.data.objects)
    goods.nails(FLOOR, 5, 0.02, 4, True, 0.2, 0.0)
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - before:
        o.matrix_world = Matrix.Translation((0.085, -0.075, 0)) @ o.matrix_world
    return Vector((0.0, -0.005, 0.015)), 0.37


folder = pathlib.Path(sys.argv[sys.argv.index("--") + 1]).resolve()
folder.mkdir(parents=True, exist_ok=True)
for make in (line, hammer):
    shoot(make, folder / f"{make.__name__}.png")
    print("DONE", make.__name__)
