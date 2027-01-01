"""Lends the tools of the other rooms to Hester's room, and puts its own layout in their place.

Import this first. It puts the scripts of this folder before all others.
"""

import importlib.util
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
ART = HERE.parent
STUDY = ART / "study"
ROOT = ART.parent
LAYOUT = json.loads((ROOT / "src/game/household/layout.json").read_text())

# The names that the scripts of the other rooms ask for.
LAYOUT["onWall"]["grate"] = LAYOUT["onWall"]["hearth"]
LAYOUT["onWall"]["stairDoor"] = LAYOUT["onWall"]["door"]
LAYOUT["walls"]["larder"] = {"origin": [99, 3.0], "along": [1, 0], "length": 2.4}

for folder in (ART / "upstairs", ART / "kitchen", STUDY, HERE):
    if str(folder) in sys.path:
        sys.path.remove(str(folder))
    sys.path.insert(0, str(folder))


def study(name):
    """One of the study's scripts that has the same name as one of these."""
    spec = importlib.util.spec_from_file_location(f"study_{name}", STUDY / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
