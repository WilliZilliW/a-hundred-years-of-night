"""Renders the shore and the torn leaf into separate lights. The work is done by the study's render.py.

blender -b --factory-startup --python art/shore/render.py -- <folder> <job.json>
"""

import pathlib
import runpy
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import borrow
import room

# The study's script asks for `room` too, and gets the one that is already here.
assert room.__file__.startswith(str(borrow.HERE))
runpy.run_path(str(borrow.STUDY / "render.py"))
