"""Where each thing of the study is in the whole picture, for the night in which they go away one after another.

blender -b --factory-startup --python art/study/masks.py -- <out.webp>

One small picture with five tiles, four in the upper row. Each tile holds three things, one in each colour. The list
here and the one in `src/game/looks.ts` have the same order.
"""

import json
import pathlib
import subprocess
import sys
import tempfile

import bpy
import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import room  # noqa: E402
import shell  # noqa: E402
import things  # noqa: E402

THINGS = ["chair", "mirror", "shelf", "hearth", "cabinet", "window", "inner", "table", "side", "clock", "door", "dogOnRug", "dogAtDoor", "lights", "novel"]
WIDE, HIGH = 480, 270
found = {}


def watch(module, name, thing):
    """Everything that this function makes belongs to the thing."""
    make = getattr(module, name)

    def watched(*args, **kwargs):
        before = set(bpy.data.objects.keys())
        result = make(*args, **kwargs)
        kind = thing(*args) if callable(thing) else thing
        found.setdefault(kind, set()).update(set(bpy.data.objects.keys()) - before)
        return result

    setattr(module, name, watched)


for module, name, thing in (
    (things, "armchair", "chair"),
    (things, "mirror", "mirror"),
    (things, "shelf", "shelf"),
    (things, "hearth", "hearth"),
    (things, "mantel_things", "hearth"),
    (shell, "cabinet", "cabinet"),
    (shell, "end_window", "window"),
    (things, "inner_door", "inner"),
    (things, "table", "table"),
    (things, "on_table", "table"),
    (shell, "side_window", "side"),
    (things, "clock", "clock"),
    (shell, "garden_door", "door"),
    (shell, "stop", lambda name, *_: "inner" if name == "innerStop" else "door"),
    (things, "her_novel", "novel"),
):
    watch(module, name, thing)


def seen(facts, dog=None):
    """The number of the thing in every point of the picture."""
    found.clear()
    plain_ = {"door": "boards2", "floor": "stop", "sideWindow": "lights", "blind": 0, "cabinet": "empty"}
    before = None
    if dog:
        room.build("now", **plain_)
        before = {o.name.split(".")[0] for o in bpy.data.objects}
        found.clear()
    room.build("now", **plain_, **facts)
    numbers = {}
    for o in bpy.data.objects:
        o.pass_index = 0
        for thing, names in found.items():
            if o.name in names:
                numbers[o.name] = thing
        base = o.name.split(".")[0]
        if base == "point":
            numbers[o.name] = "lights"
        elif dog and base not in before and o.name not in numbers:
            numbers[o.name] = dog
    for name, thing in numbers.items():
        bpy.data.objects[name].pass_index = THINGS.index(thing) + 1
    room.camera("room")
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples, s.cycles.use_denoising, s.cycles.pixel_filter_type = 1, False, "BOX"
    s.cycles.max_bounces = 0
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = 1920, 1080, 100
    s.view_layers[0].use_pass_object_index = True
    tree = bpy.data.node_groups.new("index", "CompositorNodeTree")
    s.compositing_node_group = tree
    source, out = tree.nodes.new("CompositorNodeRLayers"), tree.nodes.new("CompositorNodeOutputFile")
    folder = pathlib.Path(tempfile.mkdtemp())
    out.directory, out.file_name = str(folder) + "/", "index"
    out.format.media_type, out.format.file_format, out.format.color_depth = "MULTI_LAYER_IMAGE", "OPEN_EXR_MULTILAYER", "32"
    out.file_output_items.new("FLOAT", "index")
    tree.links.new(source.outputs["Object Index"], out.inputs["index"])
    bpy.ops.render.render(write_still=False)
    import OpenImageIO as oiio

    image = oiio.ImageInput.open(str(next(folder.glob("*.exr"))))
    data = image.read_image(0, 0, 0, image.spec().nchannels, "float")
    image.close()
    return np.rint(data[..., 0]).astype(int)


def small(mask):
    return mask.astype(np.float32).reshape(HIGH, 4, WIDE, 4).mean((1, 3))


def soft(x, times):
    """A blur that does not run over the edge of the picture and come in again on the other side."""
    edge = 40
    x = np.pad(x, edge, mode="edge")
    for _ in range(times):
        for axis in (0, 1):
            x = (np.roll(x, 1, axis) + 2 * x + np.roll(x, -1, axis)) / 4
    return x[edge:-edge, edge:-edge]


def main():
    on_rug, at_door = seen({"dog": "rug", "novel": True}, "dogOnRug"), seen({"dog": "door"}, "dogAtDoor")
    tiles = []
    for i, thing in enumerate(THINGS):
        m = small((at_door if thing == "dogAtDoor" else on_rug) == i + 1)
        if thing == "lights":
            # Two points, and a little of the dark round each, so that they can be seen when there is no wall behind them.
            m = np.clip(soft(m, 4) * 30, 0, 1)
        # What goes is a little larger than it is, and has no edge. The mist makes one of its own.
        m = soft(m, 1) if i > 8 else soft(np.clip(soft(m, 9) * 12, 0, 1), 46)
        print(thing, round(float(m.sum())), flush=True)
        tiles.append(m)
    sheet = np.zeros((HIGH * 2, WIDE * 4, 3), np.float32)
    for i, m in enumerate(tiles):
        k = i // 3
        sheet[k // 4 * HIGH : (k // 4 + 1) * HIGH, k % 4 * WIDE : (k % 4 + 1) * WIDE, i % 3] = m
    out = pathlib.Path(sys.argv[sys.argv.index("--") + 1])
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".ppm") as f:
        f.write(f"P6\n{sheet.shape[1]} {sheet.shape[0]}\n255\n".encode())
        f.write(np.ascontiguousarray((np.clip(sheet, 0, 1) * 255 + 0.5).astype(np.uint8)).tobytes())
        f.flush()
        subprocess.run(["cwebp", "-quiet", "-q", "92", "-m", "6", "-sharp_yuv", f.name, "-o", str(out)], check=True)
    index_file = out.parents[1] / "index.json"
    index = json.loads(index_file.read_text())
    index[out.stem]["masks"] = True
    index_file.write_text(json.dumps(index, separators=(",", ":")))


main()
