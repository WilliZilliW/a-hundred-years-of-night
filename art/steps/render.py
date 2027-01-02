"""Renders the 20th of December into separate lights. The work is done by the study's render.py.

ROOM=grey blender -b --factory-startup --python art/steps/render.py -- <folder> <job.json>

ROOM is one of: grey, bound, kitchen. Every one is built by itself.
"""

import os
import pathlib
import runpy
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import house

# The study's script asks for `room`, and gets the one that is made here.
sys.modules["room"] = house.get(os.environ["ROOM"])
runpy.run_path(str(house.ART / "study" / "render.py"))
