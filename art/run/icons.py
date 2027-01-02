"""Pictures of the four things that are carried in the eighth chapter.

blender -b --factory-startup --python art/run/icons.py -- <folder> [name...]
"""

import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import borrow  # noqa: F401  First: it puts this folder before all others.
import carried
from mathutils import Vector
from shell import FLOOR
from shoot import shoot


def scissors():
    carried.lying(lambda: carried.shears(FLOOR, 34, alone=True), (0.012, -0.004, 0), 38)
    return Vector((0.014, 0, 0)), 0.3


def wire():
    carried.coil(FLOOR)
    return Vector((0.014, 0.002, 0.01)), 0.17


def collar():
    carried.dog_ring(FLOOR)
    return Vector((0, 0, 0.004)), 0.095


def cone():
    carried.lying(lambda: carried.weight(FLOOR), (-0.01, 0, 0), 32)
    return Vector((0, 0, 0.02)), 0.27


folder = pathlib.Path(sys.argv[sys.argv.index("--") + 1]).resolve()
wanted = sys.argv[sys.argv.index("--") + 2 :]
folder.mkdir(parents=True, exist_ok=True)
for name, make in (("scissors", scissors), ("wire", wire), ("dogring", collar), ("weight", cone)):
    if wanted and name not in wanted:
        continue
    shoot(make, folder / f"{name}.png")
    print("DONE", name)
