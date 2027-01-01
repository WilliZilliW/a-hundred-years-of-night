"""Pictures of the things that can be carried upstairs, from the same models as the rooms.

blender -b --factory-startup --python art/upstairs/icons.py -- <folder>
"""

import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import borrow  # First: it sets the layout.

import kit

kit.LAYOUT = borrow.LAYOUT

import bedroom
import roof
from bedroom import BACK, FLOOR
from kit import place
from mathutils import Vector
from shapes import bell
from shoot import shoot


def rose():
    u, d, _ = place("sack")
    bedroom.sack("before")
    return BACK.world(sum(u) / 2, sum(d) / 2, 0.36), 1.0


def hand_bell():
    bell(FLOOR, (0, 0, 0), 1.0)
    return Vector((0.006, 0.034, -0.062)), 0.27


def lump():
    x, y, z = place("lump")
    roof.lump()
    return Vector((sum(x) / 2, sum(y) / 2, sum(z) / 2)), 0.24


folder = pathlib.Path(sys.argv[sys.argv.index("--") + 1]).resolve()
folder.mkdir(parents=True, exist_ok=True)
for name, make in (("rose", rose), ("bell", hand_bell), ("lump", lump)):
    shoot(make, folder / f"{name}.png")
    print("DONE", name)
