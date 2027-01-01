"""Takes the picture of one thing that can be carried, for every room that came after the study."""

import bpy
import kit
from mathutils import Vector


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
