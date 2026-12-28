"""Lends the study's tools to the great cellar, and puts the cellar's own layout in their place.

Import this first. It puts the cellar's own scripts before the study's.
"""

import contextlib
import importlib.util
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
STUDY = HERE.parent / "study"
ROOT = HERE.parent.parent
LAYOUT = json.loads((ROOT / "src/game/cellar/layout.json").read_text())

for folder in (str(STUDY), str(HERE)):
    if folder in sys.path:
        sys.path.remove(folder)
    sys.path.insert(0, folder)


def study(name):
    """One of the study's scripts that has the same name as one of the cellar's."""
    spec = importlib.util.spec_from_file_location(f"study_{name}", STUDY / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@contextlib.contextmanager
def dust(amount):
    """What is made in here has this much dust on it. The materials are made anew, so that each has its own."""
    import kit

    before, cache = kit.Style.dust, dict(kit._cache)
    kit.Style.dust = amount
    kit._cache.clear()
    try:
        yield
    finally:
        kit.Style.dust = before
        kit._cache.clear()
        kit._cache.update(cache)
