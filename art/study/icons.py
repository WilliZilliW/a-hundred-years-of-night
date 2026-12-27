"""Pictures of the things that can be carried, from the same models as the room.

blender -b --factory-startup --python art/study/icons.py -- <folder>
"""

import math
import pathlib
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import kit  # noqa: E402
import shell  # noqa: E402

FLAT = kit.Frame()


def key():
    """Half unwrapped, as it was found."""
    shell.key(FLAT, (0, 0, 0), kit.plain("new-iron", (0.42, 0.4, 0.37), 0.32, 1.0, 0.08), 0.11, 0.75)
    return (0.0, 0.0, 0.0), 0.128


def stone():
    u, d, z = kit.place("stop")
    shell.stop("stop", FLAT, kit.stone("dressed"), worn=False)
    return ((u[0] + u[1]) / 2, (d[0] + d[1]) / 2, z[1] - 0.03), (u[1] - u[0]) * 1.25


def planks():
    """Three boards and two props, laid across each other."""
    raw = kit.wood("raw", "x")
    for i, (y, turn) in enumerate(((-0.27, 0.03), (0.0, -0.05), (0.26, 0.04))):
        a, b = Vector((-0.8, y - turn * 2, 0.0)), Vector((0.8, y + turn * 2, 0.0))
        FLAT.beam("board", tuple(a), tuple(b), 0.19, 0.03, raw, 0.004)
    for x in (-0.24, 0.24):
        a, b = (x - 0.2, -0.75, 0.075), (x + 0.24, 0.78, 0.075)
        FLAT.beam("prop", a, b, 0.095, 0.08, raw, 0.006)
        shell.shoes(FLAT, a, b, kit.iron())
    return (0.0, 0.0, 0.03), 1.95


def shoot(make, file):
    kit.reset()
    at, width = make()
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples = 96
    s.cycles.use_denoising = True
    s.render.resolution_x = s.render.resolution_y = 256
    s.render.film_transparent = True
    s.view_settings.view_transform = "AgX"
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    k = width * width
    for name, way, power, colour, size in (("warm", (-0.9, 0.6, 1.1), 42, (1.0, 0.8, 0.56), 0.5), ("fill", (1.0, -1.1, 0.7), 13, (1.0, 0.9, 0.78), 1.0)):
        data = bpy.data.lights.new(name, "AREA")
        data.energy, data.color, data.size = power * k, colour, size * width
        lamp = bpy.data.objects.new(name, data)
        lamp.location = Vector(at) + Vector(way) * width
        lamp.rotation_euler = (Vector(at) - lamp.location).to_track_quat("-Z", "Y").to_euler()
        s.collection.objects.link(lamp)
    lens = bpy.data.cameras.new("icon")
    lens.type, lens.ortho_scale, lens.clip_start = "ORTHO", width, 0.001
    camera = bpy.data.objects.new("icon", lens)
    camera.location = Vector(at) + Vector((0.12, -0.75, 1.0)) * width * 2
    camera.rotation_euler = (Vector(at) - camera.location).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(camera)
    s.camera = camera
    s.render.filepath = str(file)
    bpy.ops.render.render(write_still=True)


folder = pathlib.Path(sys.argv[sys.argv.index("--") + 1]).resolve()
folder.mkdir(parents=True, exist_ok=True)
for name, make in (("key", key), ("stop", stone), ("planks", planks)):
    shoot(make, folder / f"{name}.png")
    print("DONE", name)
