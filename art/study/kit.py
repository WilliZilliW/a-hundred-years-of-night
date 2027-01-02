"""Small tools for building the room: materials, boxes on walls, turned legs, cloth."""

import json
import math
import pathlib
import random

import bmesh
import bpy
from mathutils import Matrix, Vector, noise

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
LAYOUT = json.loads((ROOT / "src/game/study/layout.json").read_text())
HEIGHT = LAYOUT["height"]


class Style:
    """What the time does to every surface."""

    dust = 0.0  # 0 clean, 1 a hundred years
    grey = 0.0  # how much colour is lost
    # Up to here iron is still iron under its dust, and brass is brass. After that they are rust and verdigris.
    sound = 0.3


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _cache.clear()
    Style.dust = Style.grey = 0.0


# Materials


class Nodes:
    """Writes shader nodes as plain expressions."""

    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.tree = self.mat.node_tree
        self.tree.nodes.clear()
        self.coord = self.tree.nodes.new("ShaderNodeTexCoord")
        self.info = self.tree.nodes.new("ShaderNodeObjectInfo")
        self.geo = self.tree.nodes.new("ShaderNodeNewGeometry")

    def node(self, kind, inputs=(), **settings):
        n = self.tree.nodes.new(kind)
        for key, value in settings.items():
            setattr(n, key, value)
        for key, value in dict(inputs).items():
            self.feed(n.inputs[key], value)
        return n

    def feed(self, socket, value):
        if isinstance(value, bpy.types.NodeSocket):
            self.tree.links.new(value, socket)
        else:
            if socket.type == "RGBA":
                value = (value,) * 3 if isinstance(value, (int, float)) else tuple(value)
                value = value if len(value) == 4 else (*value, 1)
            socket.default_value = value

    def math(self, op, a, b=0.0, clamp=False):
        return self.node("ShaderNodeMath", {0: a, 1: b}, operation=op, use_clamp=clamp).outputs[0]

    def place(self, scale=(1, 1, 1), shift=7.0):
        """Object coordinates, moved by a random amount so that no two boards look the same."""
        offset = self.node("ShaderNodeCombineXYZ", {i: self.math("MULTIPLY", self.info.outputs["Random"], shift * (i + 1)) for i in range(3)})
        moved = self.node("ShaderNodeVectorMath", {0: self.coord.outputs["Object"], 1: offset.outputs[0]}, operation="ADD")
        return self.node("ShaderNodeVectorMath", {0: moved.outputs[0], 1: scale}, operation="MULTIPLY").outputs[0]

    def noise(self, place, scale=5.0, detail=6.0, rough=0.55, distort=0.0):
        n = self.node("ShaderNodeTexNoise", {"Vector": place, "Scale": scale, "Detail": detail, "Roughness": rough, "Distortion": distort})
        return n.outputs[0]

    def ramp(self, value, *stops):
        n = self.node("ShaderNodeValToRGB", {0: value})
        ramp = n.color_ramp
        while len(ramp.elements) < len(stops):
            ramp.elements.new(0.5)
        for element, (at, colour) in zip(ramp.elements, stops):
            element.position = at
            element.color = (*colour, 1) if len(colour) == 3 else colour
        return n.outputs[0]

    def value(self, value, low, high, a=0.0, b=1.0):
        n = self.node("ShaderNodeMapRange", {0: value, 1: low, 2: high, 3: a, 4: b}, interpolation_type="SMOOTHSTEP")
        return n.outputs[0]

    def mix(self, factor, a, b, blend="MIX"):
        n = self.node("ShaderNodeMix", data_type="RGBA", blend_type=blend)
        self.feed(n.inputs[0], factor)
        self.feed(n.inputs[6], a)
        self.feed(n.inputs[7], b)
        return n.outputs[2]

    def bump(self, height, strength=0.3, distance=0.01):
        return self.node("ShaderNodeBump", {"Height": height, "Strength": strength, "Distance": distance}).outputs[0]

    def finish(self, colour, rough=0.6, height=None, strength=0.3, distance=0.01, metal=0.0, **principled):
        """The last coat: ageing and dust are the same for everything in the room."""
        if Style.grey > 0:
            grey = self.node("ShaderNodeRGBToBW", {0: colour}).outputs[0]
            faded = self.math("ADD", self.math("MULTIPLY", grey, 0.75), 0.07)
            colour = self.mix(Style.grey, colour, faded)
        if Style.dust > 0:
            up = self.node("ShaderNodeSeparateXYZ", {0: self.geo.outputs["Normal"]}).outputs[2]
            patch = self.noise(self.geo.outputs["Position"], 3.0, 8, 0.7)
            settled = self.value(self.math("ADD", up, self.math("MULTIPLY", self.math("SUBTRACT", patch, 0.5), 1.1)), 0.25, 0.8)
            film = self.math("MULTIPLY", self.value(patch, 0.3, 0.75), 0.35)
            amount = self.math("MULTIPLY", self.math("MAXIMUM", settled, film), Style.dust)
            speck = self.noise(self.geo.outputs["Position"], 40, 4)
            colour = self.mix(amount, colour, self.ramp(speck, (0.3, (0.24, 0.235, 0.22)), (0.7, (0.42, 0.41, 0.385))))
            rough = self.math("ADD", self.math("MULTIPLY", self.math("SUBTRACT", 0.98, rough), amount), rough)
            metal = self.value(amount, 0, 0.6, metal, 0.0) if metal else 0.0
        inputs = {"Base Color": colour, "Roughness": rough, "Metallic": metal, **principled}
        if height is not None:
            inputs["Normal"] = self.bump(height, strength, distance)
        shader = self.node("ShaderNodeBsdfPrincipled", inputs)
        out = self.node("ShaderNodeOutputMaterial")
        self.tree.links.new(shader.outputs[0], out.inputs[0])
        return self.mat


_cache = {}


def material(make):
    """Makes each material once per scene."""

    def get(*args):
        key = (make.__name__, *args)
        found = _cache.get(key)
        try:
            if found and found.name in bpy.data.materials:
                return found
        except ReferenceError:
            pass
        _cache[key] = make(*args)
        return _cache[key]

    return get


GRAIN = {"x": (0.7, 11, 11), "y": (11, 0.7, 11), "z": (11, 11, 0.7)}
WOODS = {
    "oak": ((0.018, 0.009, 0.004), (0.075, 0.036, 0.014), (0.15, 0.078, 0.032), 0.42),
    "dark": ((0.008, 0.004, 0.002), (0.034, 0.015, 0.007), (0.075, 0.034, 0.015), 0.34),
    "door": ((0.02, 0.011, 0.005), (0.085, 0.046, 0.02), (0.15, 0.088, 0.042), 0.62),
    "raw": ((0.17, 0.095, 0.04), (0.36, 0.22, 0.11), (0.52, 0.35, 0.19), 0.78),
    "rotten": ((0.02, 0.017, 0.013), (0.075, 0.064, 0.05), (0.17, 0.15, 0.125), 0.95),
}


@material
def wood(kind="oak", axis="z"):
    n = Nodes(f"wood-{kind}-{axis}")
    dark, middle, light, rough = WOODS[kind]
    p = n.place(GRAIN[axis])
    rings = n.noise(p, 1.6, 8, 0.62, 1.6)
    fine = n.noise(p, 9, 5, 0.7)
    grain = n.math("ADD", n.math("MULTIPLY", rings, 0.72), n.math("MULTIPLY", fine, 0.28))
    tone = n.math("ADD", grain, n.math("MULTIPLY", n.math("SUBTRACT", n.info.outputs["Random"], 0.5), 0.16))
    colour = n.ramp(tone, (0.34, dark), (0.52, middle), (0.7, light))
    wear = n.noise(n.coord.outputs["Object"], 2.3, 5, 0.6)
    colour = n.mix(n.value(wear, 0.55, 0.75, 0, 0.35), colour, dark)
    cracks = n.value(rings, 0.40, 0.44)
    height = n.math("ADD", n.math("MULTIPLY", grain, 0.6), n.math("MULTIPLY", cracks, 0.5 if kind in ("rotten", "door", "raw") else 0.2))
    return n.finish(colour, n.value(wear, 0.3, 0.7, rough * 0.8, min(rough * 1.25, 1)), height, 0.55 if kind == "rotten" else 0.35, 0.006)


@material
def plaster(kind="now"):
    """Old distemper with damp in it, fresh lime, or what is left after a hundred years."""
    n = Nodes(f"plaster-{kind}")
    p = n.geo.outputs["Position"]
    large, small, fine = n.noise(p, 0.9, 6, 0.62, 0.6), n.noise(p, 5, 8, 0.65), n.noise(p, 45, 5, 0.6)
    if kind == "now":
        colour = n.ramp(large, (0.28, (0.055, 0.052, 0.03)), (0.5, (0.105, 0.1, 0.058)), (0.72, (0.16, 0.145, 0.085)))
        z = n.node("ShaderNodeSeparateXYZ", {0: p}).outputs[2]
        damp = n.math("MULTIPLY", n.value(n.math("ADD", z, n.math("MULTIPLY", large, 1.6)), 2.6, 3.7), 0.75)
        colour = n.mix(damp, colour, (0.032, 0.026, 0.015))
        stain = n.value(small, 0.56, 0.72, 0, 0.55)
        colour = n.mix(stain, colour, (0.05, 0.04, 0.022))
    elif kind == "before":
        colour = n.ramp(large, (0.3, (0.55, 0.49, 0.38)), (0.7, (0.74, 0.69, 0.58)))
        colour = n.mix(n.value(small, 0.5, 0.75, 0, 0.35), colour, (0.42, 0.37, 0.29))
    else:
        colour = n.ramp(large, (0.3, (0.12, 0.12, 0.112)), (0.5, (0.25, 0.25, 0.235)), (0.75, (0.36, 0.36, 0.34)))
        colour = n.mix(n.value(small, 0.52, 0.68, 0, 0.7), colour, (0.085, 0.085, 0.08))
        # Cracks wander, and most of them stop halfway.
        bend = n.node("ShaderNodeTexNoise", {"Vector": p, "Scale": 2.2, "Detail": 8, "Roughness": 0.7}).outputs[1]
        path = n.node("ShaderNodeVectorMath", {0: p, 1: n.node("ShaderNodeVectorMath", {0: bend, 1: (0.55, 0.55, 0.55)}, operation="MULTIPLY").outputs[0]}, operation="ADD").outputs[0]
        veins = n.node("ShaderNodeTexVoronoi", {"Vector": path, "Scale": 0.85}, feature="DISTANCE_TO_EDGE").outputs[0]
        there = n.value(n.noise(p, 1.3, 3, 0.5), 0.5, 0.62)
        colour = n.mix(n.math("MULTIPLY", n.value(veins, 0.002, 0.007, 0.85, 0), there), colour, (0.035, 0.035, 0.033))
    height = n.math("ADD", n.math("MULTIPLY", small, 0.8), n.math("MULTIPLY", fine, 0.25))
    return n.finish(colour, 0.93, height, 0.5 if kind != "now" else 0.35, 0.012)


@material
def stone(kind="flag"):
    n = Nodes(f"stone-{kind}")
    p = n.place((1, 1, 1), 11)
    large, small = n.noise(p, 2.2, 7, 0.65), n.noise(p, 16, 8, 0.7)
    light = {"flag": 0.8, "wall": 1.15, "dressed": 1.9, "hearth": 0.55, "stop": 0.72}[kind]
    if Style.dust == 0 and Style.grey == 0 and kind == "wall":
        light = 1.9
    tone = n.math("ADD", large, n.math("MULTIPLY", n.math("SUBTRACT", n.info.outputs["Random"], 0.5), 0.35))
    warm = (0.8 if kind != "dressed" else 1.0)
    colour = n.ramp(
        tone,
        (0.25, (0.05 * light, 0.046 * light, 0.038 * light * warm)),
        (0.55, (0.13 * light, 0.118 * light, 0.098 * light * warm)),
        (0.8, (0.22 * light, 0.2 * light, 0.165 * light * warm)),
    )
    colour = n.mix(n.value(small, 0.55, 0.7, 0, 0.5), colour, (0.045 * light, 0.042 * light, 0.036 * light))
    rough = n.value(large, 0.3, 0.7, 0.35, 0.7) if kind == "flag" else 0.92
    height = n.math("ADD", large, n.math("MULTIPLY", small, 0.5))
    return n.finish(colour, rough, height, 0.35 if kind == "flag" else 0.7, 0.01)


@material
def plain(name, colour, rough=0.6, metal=0.0, grit=0.15):
    n = Nodes(name)
    spots = n.noise(n.place(), 14, 6, 0.65)
    c = n.mix(n.value(spots, 0.4, 0.75, 0, grit * 3), colour, tuple(v * 0.35 for v in colour))
    return n.finish(c, n.value(spots, 0.3, 0.7, max(rough - 0.12, 0.05), min(rough + 0.15, 1)), spots, 0.15 + grit, 0.003, metal)


def iron():
    return plain("iron", (0.055, 0.052, 0.05), 0.5, 0.85, 0.25) if Style.dust < Style.sound else rusty()


@material
def rusty(covered=1.0):
    """`covered` is how much of the dust of the room lies on it."""
    n = Nodes("rust")
    p = n.place()
    a = n.noise(p, 9, 8, 0.7)
    colour = n.ramp(a, (0.3, (0.05, 0.02, 0.01)), (0.55, (0.2, 0.07, 0.025)), (0.75, (0.33, 0.14, 0.055)))
    dust, grey = Style.dust, Style.grey
    Style.dust, Style.grey = dust * covered, grey * covered
    try:
        return n.finish(colour, 0.95, n.noise(p, 40, 6, 0.7), 0.8, 0.004)
    finally:
        Style.dust, Style.grey = dust, grey


def brass():
    return plain("brass", (0.52, 0.34, 0.11), 0.32, 0.95, 0.2) if Style.dust < Style.sound else plain("verdigris", (0.12, 0.23, 0.17), 0.9, 0.0, 0.4)


@material
def cloth(name, colour, weave=220.0, rough=0.95):
    n = Nodes(name)
    p = n.coord.outputs["Object"]
    big = n.noise(p, 3, 6, 0.6)
    threads = n.noise(p, weave, 2, 0.5)
    c = n.mix(n.value(big, 0.35, 0.75, 0, 0.6), colour, tuple(v * 0.45 for v in colour))
    c = n.mix(n.value(threads, 0.35, 0.65, 0, 0.3), c, tuple(v * 0.4 for v in colour))
    return n.finish(c, rough, n.math("ADD", big, n.math("MULTIPLY", threads, 0.3)), 0.4, 0.006, **{"Sheen Weight": 0.3})


@material
def sunlit(name, colour, weave=220.0):
    """Cloth with the sun behind it. Half of the light goes through."""
    mat = cloth(name, colour, weave)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    out = next(n for n in nodes if n.type == "OUTPUT_MATERIAL")
    front = out.inputs["Surface"].links[0].from_socket
    through, both = nodes.new("ShaderNodeBsdfTranslucent"), nodes.new("ShaderNodeMixShader")
    through.inputs["Color"].default_value = (0.8, 0.62, 0.36, 1)
    both.inputs["Fac"].default_value = 0.6
    links.new(front, both.inputs[1])
    links.new(through.outputs[0], both.inputs[2])
    links.new(both.outputs[0], out.inputs["Surface"])
    return mat


@material
def glow(name, colour, strength):
    n = Nodes(name)
    e = n.node("ShaderNodeEmission", {"Color": colour, "Strength": strength})
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(e.outputs[0], out.inputs[0])
    return n.mat


@material
def pane(kind="night"):
    n = Nodes(f"pane-{kind}")
    p = n.geo.outputs["Position"]
    smear = n.noise(p, 6, 7, 0.65, 1.0)
    if kind == "dirty":
        return n.finish(n.ramp(smear, (0.3, (0.12, 0.12, 0.105)), (0.7, (0.3, 0.3, 0.27))), 0.9, smear, 0.3, 0.004)
    return n.finish((0.004, 0.005, 0.007), n.value(smear, 0.35, 0.75, 0.04, 0.22), smear, 0.05, 0.004)


# Shapes


def link(obj, name, mat=None, bevel=0.0, smooth=False):
    obj.name = name
    bpy.context.scene.collection.objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    if bevel:
        m = obj.modifiers.new("bevel", "BEVEL")
        m.width, m.segments, m.limit_method = bevel, 2, "ANGLE"
    if smooth:
        for face in obj.data.polygons:
            face.use_smooth = True
    return obj


def mesh(name, verts, faces, mat=None, matrix=None, **options):
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(v) for v in verts], [], faces)
    data.validate()
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(data)
    bm.free()
    obj = link(bpy.data.objects.new(name, data), name, mat, **options)
    if matrix is not None:
        obj.matrix_world = matrix
    return obj


CUBE = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]


class Frame:
    """Builds things in the coordinates of a wall (u, d, z) or of the floor (x, y, z)."""

    def __init__(self, wall=None):
        self.wall = wall
        if wall:
            data = LAYOUT["walls"][wall]
            (ox, oy), (ax, ay) = data["origin"], data["along"]
            self.length = data["length"]
            # Local x is u, local y points out of the room, so that the axes stay right-handed.
            self.matrix = Matrix(((ax, -ay, 0, ox), (ay, ax, 0, oy), (0, 0, 1, 0), (0, 0, 0, 1)))
        else:
            self.matrix = Matrix.Identity(4)

    def local(self, u, d, z):
        return Vector((u, -d if self.wall else d, z))

    def world(self, u, d, z):
        return self.matrix @ self.local(u, d, z)

    def box(self, name, u, d, z, mat, bevel=0.004, turn=None, taper=None, rough=0.0, seed=0):
        """turn: (angle, axis, pivot) in local coordinates. rough: moves the corners a little."""
        rng = random.Random(f"{name}{seed}{u}{z}")
        verts = []
        for zz in z:
            for uu, dd in ((u[0], d[0]), (u[1], d[0]), (u[1], d[1]), (u[0], d[1])):
                verts.append(self.local(uu, dd, zz) + Vector([rng.uniform(-rough, rough) for _ in range(3)]))
        if taper:
            middle = sum(verts[4:], Vector()) / 4
            verts[4:] = [middle + (v - middle) * taper for v in verts[4:]]
        # The origin sits in the middle, so that each piece can have its own grain.
        centre = sum(verts, Vector()) / 8
        matrix = self.matrix @ Matrix.Translation(centre)
        if turn:
            angle, axis, pivot = turn
            pivot = self.local(*pivot)
            matrix = self.matrix @ Matrix.Translation(pivot) @ Matrix.Rotation(angle, 4, axis) @ Matrix.Translation(centre - pivot)
        size = max(max(v[i] for v in verts) - min(v[i] for v in verts) for i in range(3))
        return mesh(name, [v - centre for v in verts], CUBE, mat, matrix, bevel=min(bevel, size / 4))

    def lathe(self, name, at, profile, mat, sides=24, axis="z"):
        """Turns a profile of (radius, height) round its axis, as on a lathe."""
        verts, faces = [], []
        for r, h in profile:
            for i in range(sides):
                a = 2 * math.pi * i / sides
                c, s = r * math.cos(a), r * math.sin(a)
                verts.append({"z": (c, s, h), "x": (h, c, s), "y": (c, h, s)}[axis])
        for j in range(len(profile) - 1):
            for i in range(sides):
                k = (i + 1) % sides
                faces.append((j * sides + i, j * sides + k, (j + 1) * sides + k, (j + 1) * sides + i))
        faces.append(tuple(range(sides))[::-1])
        faces.append(tuple(range((len(profile) - 1) * sides, len(profile) * sides)))
        return mesh(name, verts, faces, mat, self.matrix @ Matrix.Translation(self.local(*at)), smooth=True)

    def rod(self, name, a, b, radius, mat, sides=10):
        """A round bar between two points."""
        a, b = self.local(*a), self.local(*b)
        way = b - a
        turn = way.to_track_quat("Z", "Y").to_matrix().to_4x4()
        verts, faces = [], []
        for h in (0, way.length):
            for i in range(sides):
                t = 2 * math.pi * i / sides
                verts.append((radius * math.cos(t), radius * math.sin(t), h))
        faces = [(i, (i + 1) % sides, sides + (i + 1) % sides, sides + i) for i in range(sides)]
        faces += [tuple(range(sides))[::-1], tuple(range(sides, 2 * sides))]
        return mesh(name, verts, faces, mat, self.matrix @ Matrix.Translation(a) @ turn, smooth=True)

    def beam(self, name, a, b, width, thick, mat, bevel=0.004):
        """A square timber between two points."""
        a, b = self.local(*a), self.local(*b)
        way = b - a
        turn = way.to_track_quat("Z", "Y").to_matrix().to_4x4()
        w, t, h = width / 2, thick / 2, way.length / 2
        verts = [(x, y, z) for z in (-h, h) for x, y in ((-w, -t), (w, -t), (w, t), (-w, t))]
        return mesh(name, verts, CUBE, mat, self.matrix @ Matrix.Translation((a + b) / 2) @ turn, bevel=bevel)

    def sheet(self, name, grid, mat, thickness=0.0, smooth=True, subdivide=0):
        """A bent surface from a grid of (u, d, z) points."""
        rows, columns = len(grid), len(grid[0])
        verts = [self.local(*p) for row in grid for p in row]
        faces = [
            (r * columns + c, r * columns + c + 1, (r + 1) * columns + c + 1, (r + 1) * columns + c)
            for r in range(rows - 1)
            for c in range(columns - 1)
        ]
        obj = mesh(name, verts, faces, mat, self.matrix, smooth=smooth)
        if thickness:
            m = obj.modifiers.new("solid", "SOLIDIFY")
            m.thickness, m.offset = thickness, 0
        if subdivide:
            m = obj.modifiers.new("smooth", "SUBSURF")
            m.levels = m.render_levels = subdivide
        return obj

    def cushion(self, name, u, d, z, mat, puff=0.35, levels=3, lumps=0.0, turn=None):
        """A box that has been sat on: rounded by subdivision."""
        obj = self.box(name, u, d, z, mat, bevel=0, turn=turn)
        obj.modifiers.clear()
        size = min(u[1] - u[0], d[1] - d[0], z[1] - z[0])
        m = obj.modifiers.new("round", "BEVEL")
        m.width, m.segments = size * puff, 3
        s = obj.modifiers.new("smooth", "SUBSURF")
        s.levels = s.render_levels = levels
        if lumps:
            texture = bpy.data.textures.new(name, "CLOUDS")
            texture.noise_scale = 0.22
            w = obj.modifiers.new("lumps", "DISPLACE")
            w.texture, w.strength, w.texture_coords = texture, lumps, "GLOBAL"
        for face in obj.data.polygons:
            face.use_smooth = True
        return obj

    def writing(self, name, text, at, size, mat, facing="wall", tilt=0.0, font=None, align="CENTER"):
        curve = bpy.data.curves.new(name, "FONT")
        curve.body, curve.size, curve.align_x, curve.align_y = text, size, align, "CENTER"
        curve.space_line = 1.15
        curve.extrude = 0.0004
        curve.offset = size * 0.012
        if font:
            curve.font = font
        obj = link(bpy.data.objects.new(name, curve), name, mat)
        turn = Matrix.Rotation(math.radians(90), 4, "X") if facing == "wall" else Matrix.Identity(4)
        obj.matrix_world = self.matrix @ Matrix.Translation(self.local(*at)) @ Matrix.Rotation(tilt, 4, "Y" if facing == "wall" else "Z") @ turn
        return obj


def place(name):
    """The sides of something from the shared layout."""
    spot = LAYOUT["onWall"].get(name) or LAYOUT["onFloor"][name]
    return tuple(tuple(spot[k]) for k in (("u", "d", "z") if "wall" in spot else ("x", "y", "z")))


def rough(point, amount, scale=1.0, seed=0.0):
    return noise.noise(Vector(point) * scale + Vector((seed, seed * 1.7, seed * 0.3))) * amount


def lamp(name, kind, at, energy, colour, group, size=0.02, turn=None, **settings):
    data = bpy.data.lights.new(name, kind)
    data.energy, data.color = energy, colour
    if kind in ("POINT", "SPOT"):
        data.shadow_soft_size = size
    for key, value in settings.items():
        setattr(data, key, value)
    obj = bpy.data.objects.new(name, data)
    obj.location = at
    if turn:
        obj.rotation_euler = turn
    obj.lightgroup = group
    obj.visible_camera = False
    bpy.context.scene.collection.objects.link(obj)
    return obj
