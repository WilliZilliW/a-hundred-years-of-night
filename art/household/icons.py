"""Pictures of the two things that are carried in Hester's chapter, from the same models as the rooms.

blender -b --factory-startup --python art/household/icons.py -- <folder> [name...]
"""

import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import borrow  # First: it puts this folder before all others.
import chamber
import things
from mathutils import Vector
from shoot import shoot


def ewer():
    chamber.the_ewer(chamber.FLOOR, (0, 0, 0))
    return Vector((0.02, 0, 0.17)), 0.44


def fat():
    things.fat_pot((0, 0), fingers=True)
    return Vector((0, 0, 0.1)), 0.31


assert borrow.HERE.name == "household"
folder = pathlib.Path(sys.argv[sys.argv.index("--") + 1]).resolve()
wanted = sys.argv[sys.argv.index("--") + 2 :]
folder.mkdir(parents=True, exist_ok=True)
for name, make in (("ewer", ewer), ("fat", fat)):
    if wanted and name not in wanted:
        continue
    shoot(make, folder / f"{name}.png")
    print("DONE", name)
