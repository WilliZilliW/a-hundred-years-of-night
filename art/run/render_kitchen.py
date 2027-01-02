"""Renders what the eighth chapter sees of the kitchen. It is built with the kitchen's tools and measures.

blender -b --factory-startup --python art/run/render_kitchen.py -- <folder> <job.json>
"""

import importlib.util
import pathlib
import runpy
import sys

HERE = pathlib.Path(__file__).resolve().parent


def script(name, file):
    spec = importlib.util.spec_from_file_location(name, file)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


more = script("run_borrow", HERE / "borrow.py")
borrow = script("borrow", HERE.parent / "kitchen" / "borrow.py")
more.with_more(borrow.LAYOUT, more.MORE["kitchen"])
# The study's script asks for `room`, and gets this kitchen.
script("room", HERE / "kitchen.py")
runpy.run_path(str(borrow.STUDY / "render.py"))
