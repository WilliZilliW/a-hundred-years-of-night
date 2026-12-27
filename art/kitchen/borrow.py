"""Lends the study's tools to the kitchen. Both rooms are built and painted with the same hands.

Import this first. It puts the kitchen's own scripts before the study's, and its layout in their place.
"""

import importlib.util
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
STUDY = HERE.parent / "study"
ROOT = HERE.parent.parent
LAYOUT = json.loads((ROOT / "src/game/kitchen/layout.json").read_text())

for folder in (str(STUDY), str(HERE)):
    if folder in sys.path:
        sys.path.remove(folder)
    sys.path.insert(0, folder)


def study(name):
    """One of the study's scripts that has the same name as one of the kitchen's."""
    spec = importlib.util.spec_from_file_location(f"study_{name}", STUDY / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
