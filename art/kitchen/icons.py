"""Pictures of the things that can be carried in the kitchen, from the same models as the room.

blender -b --factory-startup --python art/kitchen/icons.py -- <folder>
"""

import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import tools  # First: it sets the layout.

import bpy
import buttery
import fixtures
import furniture
import kit
from mathutils import Vector


def strip(points, wide, thick, mat):
    """A soft strip along a curve. It has a groove on both sides, where the glass was."""
    rings = []
    for i, p in enumerate(points):
        way = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
        side = way.cross(Vector((0, 0, 1)))
        side = side.normalized() if side.length > 0.05 else Vector((0, 1, 0))
        up = side.cross(way).normalized()
        shape = ((-1, -1), (-0.35, -0.7), (0.35, -0.7), (1, -1), (1, 1), (0.35, 0.7), (-0.35, 0.7), (-1, 1))
        rings.append([p + side * (a * wide / 2) + up * (b * thick / 2) for a, b in shape])
    return tools.lofted("strip", rings, mat)


def lead():
    """Strips out of an old window, bent double and wound round with one of their own."""
    soft = kit.plain("soft-lead", (0.34, 0.355, 0.38), 0.42, 0.8, 0.18)
    for k in range(9):
        a = k * 2.4
        r = 0.0115 * math.sqrt(k + 0.3)
        y, z = r * math.cos(a), 0.024 + r * math.sin(a) * 0.75
        long = 0.1 + 0.02 * math.sin(k * 1.9)
        way = [Vector((-long + 2 * long * i / 40, y + 0.007 * math.sin(i * 0.17 + k), z + 0.004 * math.sin(i * 0.23 + 2 * k))) for i in range(41)]
        if k % 3 == 0:
            # Some are bent back at the end.
            end = way[-1]
            way += [end + Vector((0.013 * math.sin(t), 0.009 * (1 - math.cos(t)), 0.009 * (1 - math.cos(t)))) for t in [i / 14 * math.pi for i in range(1, 15)]]
            way += [way[-1] + Vector((-0.05 * i / 10, 0.001 * i, 0)) for i in range(1, 11)]
        strip(way, 0.0115, 0.0065, soft)
    for x in (-0.03, 0.03):
        hoop = [Vector((x + 0.006 * math.sin(t * 0.5), 0.045 * math.cos(t), 0.026 + 0.034 * math.sin(t))) for t in [i / 48 * math.tau for i in range(52)]]
        strip(hoop, 0.0115, 0.005, soft)
    return Vector((0.0, 0.0, 0.026)), 0.27


def ladle(full=False):
    u, _, z = kit.place("ladle")
    buttery.ladle(tools.LARDER, full)
    return tools.LARDER.world((u[0] + u[1]) / 2, 0.28, z[0] + 0.03), 0.56


def pencil():
    u, _, z = kit.place("flatPencil")
    fixtures.pencils("before", True)
    return tools.BACK.world((u[0] + u[1]) / 2 + 0.02, 0.275, z[0] + 0.01), 0.31


def chisel():
    """The point and the mallet, as they lie on the builders' boards."""
    kit.Style.dust = 0.0
    furniture.point_and_mallet((0, 0, 0))
    return Vector((0.016, 0.024, 0.03)), 0.35


def shoot(make, file):
    """The same light and the same angle as for the study's things."""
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
    for name, way, power, colour, size in (("warm", (-0.9, 0.6, 1.1), 42, (1.0, 0.8, 0.56), 0.5), ("fill", (1.0, -1.1, 0.7), 13, (1.0, 0.9, 0.78), 1.0)):
        data = bpy.data.lights.new(name, "AREA")
        data.energy, data.color, data.size = power * width * width, colour, size * width
        lamp = bpy.data.objects.new(name, data)
        lamp.location = at + Vector(way) * width
        lamp.rotation_euler = (at - lamp.location).to_track_quat("-Z", "Y").to_euler()
        s.collection.objects.link(lamp)
    lens = bpy.data.cameras.new("icon")
    lens.type, lens.ortho_scale, lens.clip_start = "ORTHO", width, 0.001
    camera = bpy.data.objects.new("icon", lens)
    camera.location = at + Vector((0.12, -0.75, 1.0)) * width * 2
    camera.rotation_euler = (at - camera.location).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(camera)
    s.camera = camera
    s.render.filepath = str(file)
    bpy.ops.render.render(write_still=True)


folder = pathlib.Path(sys.argv[sys.argv.index("--") + 1]).resolve()
folder.mkdir(parents=True, exist_ok=True)
for name, make in (("lead", lead), ("ladle", ladle), ("hot", lambda: ladle(True)), ("pencil", pencil), ("chisel", chisel)):
    shoot(make, folder / f"{name}.png")
    print("DONE", name)
