"""What the list of pictures and the painting take from the study, without Blender."""

import importlib.util
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
STUDY = HERE.parent / "study"
ROOT = HERE.parent.parent
for place in (STUDY, HERE):
    if str(place) in sys.path:
        sys.path.remove(str(place))
    sys.path.insert(0, str(place))


def study(name):
    """A module of the study that this folder has one of its own of the same name."""
    spec = importlib.util.spec_from_file_location(f"study_{name}", STUDY / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
