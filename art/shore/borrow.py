"""Lends the study's tools to the shore. The clock and the door are the study's own, so its layout stays in force, and
the layout of the shore is only used for the places here.

Import this first. It puts the scripts of this folder before the study's.
"""

import importlib.util
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
STUDY = HERE.parent / "study"
ROOT = HERE.parent.parent
LAYOUT = json.loads((ROOT / "src/game/shore/layout.json").read_text())
LEAF = json.loads((ROOT / "src/game/shore/strips.json").read_text())

for folder in (str(HERE.parent / "ravine"), str(STUDY), str(HERE)):
    if folder in sys.path:
        sys.path.remove(folder)
    sys.path.insert(0, folder)


def study(name):
    """One of the study's scripts that has the same name as one of these."""
    spec = importlib.util.spec_from_file_location(f"study_{name}", STUDY / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def font(name):
    """One of the fonts that the game itself uses."""
    import bpy

    for f in bpy.data.fonts:
        if name in f.filepath:
            return f
    folder = name.split("-latin-")[0]
    return bpy.data.fonts.load(str(ROOT / f"node_modules/@fontsource/{folder}/files/{name}.woff2"))
