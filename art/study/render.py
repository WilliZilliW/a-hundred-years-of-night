"""Renders one picture into separate lights.

blender -b --factory-startup --python art/study/render.py -- <folder> <job.json>

A job is a list of {name, time, view, facts, region?, lights?}. The result is one .npz for each: the linear
light of every source, and what the drawing needs (normals, depth, colour).
"""

import json
import pathlib
import sys
import time as clock

import bpy
import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import room  # noqa: E402

GROUPS = {"now": ["still", "a", "a2", "b", "b2", "fire"], "before": ["still", "a"], "later": ["still"]}


def setup(lights, samples, scale, region, crop=False):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "METAL"
    s.cycles.device = "GPU"
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.012
    s.cycles.use_denoising = False
    s.cycles.max_bounces, s.cycles.diffuse_bounces, s.cycles.glossy_bounces = 6, 4, 3
    s.cycles.sample_clamp_indirect = 4
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.cycles.seed = 1
    s.render.resolution_x, s.render.resolution_y = 1920, 1080
    s.render.resolution_percentage = scale
    s.render.film_transparent = False
    if region:
        x0, y0, x1, y1 = region
        s.render.use_border = True
        s.render.use_crop_to_border = crop
        s.render.border_min_x, s.render.border_max_x = x0 / 1920, x1 / 1920
        s.render.border_min_y, s.render.border_max_y = 1 - y1 / 1080, 1 - y0 / 1080
    layer = s.view_layers[0]
    layer.use_pass_normal = layer.use_pass_z = layer.use_pass_diffuse_color = True
    layer.use_pass_material_index = True
    layer.cycles.denoising_store_passes = True
    # Small things that are known by their colour. The painting must not brush them away.
    for m in bpy.data.materials:
        m.pass_index = 1 if m.name.split(".")[0] in ("rust", "primer", "stain", "point", "eye-glint") else 0
    for g in lights:
        layer.lightgroups.add(name=g)
    return s, layer


def compose(s, layer, lights, file):
    """Every light is cleaned of noise on its own, with the same guide."""
    tree = bpy.data.node_groups.new("clean", "CompositorNodeTree")
    s.compositing_node_group = tree
    s.render.use_compositing = True
    source = tree.nodes.new("CompositorNodeRLayers")
    out = tree.nodes.new("CompositorNodeOutputFile")
    out.directory, out.file_name = str(file.parent) + "/", file.name
    out.format.media_type = "MULTI_LAYER_IMAGE"
    out.format.file_format = "OPEN_EXR_MULTILAYER"
    out.format.color_depth = "16"
    out.format.exr_codec = "ZIP"

    def save(name, kind, socket):
        out.file_output_items.new(kind, name)
        tree.links.new(socket, out.inputs[name])

    for g in lights:
        clean = tree.nodes.new("CompositorNodeDenoise")
        tree.links.new(source.outputs[f"Combined_{g}"], clean.inputs["Image"])
        tree.links.new(source.outputs["Denoising Albedo"], clean.inputs["Albedo"])
        tree.links.new(source.outputs["Denoising Normal"], clean.inputs["Normal"])
        save(g, "RGBA", clean.outputs[0])
    save("normal", "VECTOR", source.outputs["Normal"])
    save("depth", "FLOAT", source.outputs["Depth"])
    save("colour", "RGBA", source.outputs["Diffuse Color"])
    save("accent", "FLOAT", source.outputs["Material Index"])


def read(folder, stem):
    import OpenImageIO as oiio

    files = sorted(folder.glob(stem + "*.exr"))
    image = oiio.ImageInput.open(str(files[-1]))
    parts, index = {}, 0
    while image.seek_subimage(index, 0):
        # Every light is its own part of the file.
        spec = image.spec()
        data = image.read_image(index, 0, 0, spec.nchannels, "half")
        for i, name in enumerate(spec.channelnames):
            base, _, channel = name.rpartition(".")
            layer = base.split(".")[-1] if base else (spec.get_string_attribute("name") or name)
            parts.setdefault(layer, {})[channel or name] = data[..., i]
        index += 1
    image.close()
    for f in files:
        f.unlink()
    result = {}
    for name, c in parts.items():
        keys = [k for k in ("R", "G", "B") if k in c] or [k for k in ("X", "Y", "Z") if k in c] or list(c)[:1]
        result[name] = np.stack([c[k] for k in keys], -1).astype(np.float16)
    return result


def main():
    args = sys.argv[sys.argv.index("--") + 1 :]
    folder = pathlib.Path(args[0])
    folder.mkdir(parents=True, exist_ok=True)
    built = None
    for job in json.loads(pathlib.Path(args[1]).read_text()):
        start = clock.time()
        key = json.dumps([job["time"], job.get("facts", {})], sort_keys=True)
        if key != built:
            room.build(job["time"], **job.get("facts", {}))
            built = key
        ready = clock.time()
        room.camera(job["view"])
        lights = job.get("lights", GROUPS[job["time"]])
        s, layer = setup(lights, job.get("samples", 256), job.get("scale", 100), job.get("region"), job.get("crop", False))
        compose(s, layer, lights, folder / (job["name"] + "-raw"))
        bpy.ops.render.render(write_still=False)
        np.savez(folder / (job["name"] + ".npz"), **read(folder, job["name"] + "-raw"))
        built = None  # The passes and nodes are made for one picture only.
        print(f"DONE {job['name']}: built in {ready - start:.0f} s, rendered in {clock.time() - ready:.0f} s", flush=True)


main()
