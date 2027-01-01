"""Pictures of the three things that are carried in the seventh chapter, from the same models as the shore.

blender -b --factory-startup --python art/shore/icons.py -- <folder> [name...]
"""

import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import borrow  # First: it puts this folder before all others.
import beach
import bpy
import paper
from mathutils import Matrix, Vector
from shoot import shoot


def novel():
    beach.closed_book((0, 0, 0.0), math.radians(-24))
    return Vector((0, 0, 0.015)), 0.27


def hairpin():
    paper.hairpin(0, 0, 0.004, math.radians(-38))
    return Vector((0, 0, 0)), 0.115


def leaf():
    # A piece of one strip is enough to tell what it is.
    grid = [[(0.0023 * i - 0.1, 0.02 - 0.04 * j / 10 + paper.tear(1 + j // 10, 0.0023 * i - 0.1) * 1.3, 0.004 + 0.004 * math.sin(i * 0.09) + 0.0012 * math.sin(i * 0.21 + j * 0.5)) for i in range(88)] for j in range(11)]
    paper.FLOOR.sheet("strip", grid, paper.old_paper("leaf-paper", (0.63, 0.55, 0.38), (0.4, 0.3, 0.17), 0.45), 0.0003)
    font = borrow.font("la-belle-aurore-latin-400-normal")
    for i, words in enumerate(("before the year is out", "and that I have only just", "She laughed, and said")):
        paper.write("hand", words, -0.09, 0.008 - 0.0125 * i, 0.0155, paper.ink_of(0.9), font, z=0.0105)
    for o in list(bpy.data.objects):
        o.matrix_world = Matrix.Rotation(math.radians(-17), 4, "Z") @ o.matrix_world
    return Vector((0, 0, 0)), 0.225


folder = pathlib.Path(sys.argv[sys.argv.index("--") + 1]).resolve()
wanted = sys.argv[sys.argv.index("--") + 2 :]
folder.mkdir(parents=True, exist_ok=True)
for name, make in (("novel", novel), ("hairpin", hairpin), ("leaf", leaf)):
    if wanted and name not in wanted:
        continue
    shoot(make, folder / f"{name}.png")
    print("DONE", name)
