"""Lends the study's tools to the eighth chapter. It is the same room, so its measures stay in force, with a few more places
and cameras in them.

Import this first. It puts the scripts of this folder before the study's.
"""

import importlib.util
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
STUDY = HERE.parent / "study"
ROOT = HERE.parent.parent
MORE = json.loads((ROOT / "src/game/run/layout.json").read_text())
# One view of the room has one picture for every age that the room goes through.
AGES = {"run": (1, 2, 3, 4, 5, "end"), "runclock": (1, 2, 3, 4, 5, "end"), "runkitchen": (1, 2)}

for folder in (str(STUDY), str(HERE)):
    if folder in sys.path:
        sys.path.remove(folder)
    sys.path.insert(0, folder)


def with_more(layout, more=MORE):
    """The measures of a room, and those that this chapter adds to them."""
    for part in ("cameras", "onWall", "onFloor"):
        layout[part].update(more[part])
    for view, ages in AGES.items():
        if view in more["cameras"]:
            layout["cameras"].update({f"{view}{age}": more["cameras"][view] for age in ages})
    return layout


LAYOUT = with_more(json.loads((ROOT / "src/game/study/layout.json").read_text()))


def study(name):
    """One of the study's scripts that has the same name as one of these."""
    spec = importlib.util.spec_from_file_location(f"study_{name}", STUDY / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
