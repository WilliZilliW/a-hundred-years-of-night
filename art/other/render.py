"""Renders the other house into separate lights. The work is done by the study's render.py.

ROOM=study blender -b --factory-startup --python art/other/render.py -- <folder> <job.json>

ROOM is one of: front, study, kitchen, upstairs, household, dawn. Every one is built by itself.
"""

import os
import pathlib
import runpy
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import houses

# The study's script asks for `room`, and gets the one that is made here.
sys.modules["room"] = houses.get(os.environ["ROOM"])
runpy.run_path(str(houses.ART / "study" / "render.py"))
