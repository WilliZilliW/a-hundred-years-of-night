"""The picture of the one thing that is carried in the other house: Hester's ewer, in stone.

blender -b --factory-startup --python art/other/icons.py -- <folder>
"""

import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import green

green.use("household")
import chamber
from mathutils import Vector
from shoot import shoot


def ewer():
    green.Stone.glow = 2.2
    chamber.the_ewer(chamber.FLOOR, (0, 0, 0))
    return Vector((0.02, 0, 0.17)), 0.44


folder = pathlib.Path(sys.argv[sys.argv.index("--") + 1]).resolve()
folder.mkdir(parents=True, exist_ok=True)
shoot(ewer, folder / "ewer.png")
print("DONE ewer")
