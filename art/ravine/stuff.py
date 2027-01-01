"""What the ravine and the hill are made of: broken rock, smooth rock, brown water, rope, and the hand that holds a candle."""

import math
import random

import borrow
import bpy
import shell  # It measures the study's walls while it loads. After that the layout can be changed.
import kit

kit.LAYOUT = borrow.LAYOUT

from kit import Frame, Nodes, cloth, glow, material, mesh, plain, rough
from mathutils import Matrix, Vector
from plants import curve

FLOOR = Frame()


def ease(x, a, b):
    t = min(max((x - a) / (b - a), 0), 1)
    return t * t * (3 - 2 * t)


ROCKS = {
    # Broken last week, and wet.
    "cliff": ((0.045, 0.037, 0.029), (0.18, 0.15, 0.115), (0.4, 0.35, 0.275)),
    "hill": ((0.02, 0.019, 0.018), (0.085, 0.08, 0.071), (0.19, 0.178, 0.155)),
}


@material
def rock(kind="hill", smooth_to=None, soot=()):
    """`smooth_to` is how high it has been worn smooth. `soot`: where lights have stood."""
    n = Nodes(f"rock-{kind}")
    p = n.geo.outputs["Position"]
    low, middle, high = ROCKS[kind]
    large, small, fine = n.noise(p, 0.75, 7, 0.62, 0.5), n.noise(p, 6, 8, 0.7), n.noise(p, 46, 6, 0.7)
    flat = n.node("ShaderNodeVectorMath", {0: p, 1: (0.22, 0.22, 2.4)}, operation="MULTIPLY").outputs[0]
    beds = n.noise(flat, 1.3, 6, 0.6, 0.35)
    tone = n.math("ADD", n.math("MULTIPLY", large, 0.5), n.math("MULTIPLY", beds, 0.5))
    colour = n.ramp(tone, (0.34, low), (0.5, middle), (0.66, high))
    colour = n.mix(n.value(small, 0.52, 0.7, 0, 0.6), colour, low)
    if kind == "cliff":
        # Iron in it, and clay that has run down.
        colour = n.mix(n.value(n.noise(flat, 0.7, 5, 0.6, 1.0), 0.55, 0.68, 0, 0.5), colour, (0.17, 0.085, 0.035))
    shine, strength = n.value(large, 0.3, 0.7, 0.42, 0.85), 0.8
    if smooth_to is not None:
        z = n.node("ShaderNodeSeparateXYZ", {0: p}).outputs[2]
        worn = n.value(n.math("ADD", z, n.math("MULTIPLY", n.math("SUBTRACT", large, 0.5), 0.35)), smooth_to - 0.16, smooth_to + 0.1, 1.0, 0.0)
        colour = n.mix(n.math("MULTIPLY", worn, 0.55), colour, n.ramp(tone, (0.36, (0.035, 0.033, 0.029)), (0.52, (0.09, 0.084, 0.073)), (0.66, (0.17, 0.158, 0.135))))
        shine = n.value(worn, 0, 1, 0.8, 0.34)
        strength = n.value(worn, 0, 1, 0.85, 0.28)
    for at in soot:
        d = n.node("ShaderNodeVectorMath", {0: p, 1: at}, operation="DISTANCE").outputs[1]
        colour = n.mix(n.value(d, 0.06, 0.34, 0.9, 0.0), colour, (0.004, 0.004, 0.004))
    return n.finish(colour, shine, n.math("ADD", small, n.math("MULTIPLY", fine, 0.35)), strength, 0.02 if kind == "hill" else 0.045)


@material
def silt():
    """What the river has left on the floor. It is fine, and it takes every mark."""
    n = Nodes("silt")
    p = n.geo.outputs["Position"]
    large, fine = n.noise(p, 1.4, 6, 0.6, 0.6), n.noise(p, 130, 3, 0.6)
    tone = n.math("ADD", n.math("MULTIPLY", large, 0.75), n.math("MULTIPLY", fine, 0.25))
    return n.finish(n.ramp(tone, (0.34, (0.07, 0.056, 0.04)), (0.66, (0.17, 0.14, 0.105))), n.value(large, 0.35, 0.65, 0.5, 0.85), fine, 0.15, 0.004)


@material
def river(kind="still", foam=0.0, way=(1.0, 1.0, 1.0), at=None, calm=0.0):
    """Brown water. `foam` is how much of it is white, and `way` how the white is drawn out.

    `at` is the place where it is whitest, and how far that reaches. Further away there is only `calm` of it left.
    """
    n = Nodes(f"river-{kind}")
    p = n.geo.outputs["Position"]
    drawn = n.node("ShaderNodeVectorMath", {0: p, 1: way}, operation="MULTIPLY").outputs[0]
    wave, small = n.noise(drawn, 1.3, 6, 0.6, 0.6), n.noise(drawn, 7, 7, 0.68, 0.8)
    colour = n.ramp(wave, (0.3, (0.035, 0.024, 0.012)), (0.7, (0.085, 0.06, 0.031)))
    shine = 0.07
    if foam:
        both = n.math("ADD", n.math("MULTIPLY", wave, 0.45), n.math("MULTIPLY", small, 0.55))
        white = n.value(both, 0.62 - foam * 0.3, 0.74 - foam * 0.26)
        if at:
            x, y, reach = at
            away = n.node("ShaderNodeVectorMath", {0: n.node("ShaderNodeVectorMath", {0: p, 1: (x, y, 0)}, operation="SUBTRACT").outputs[0], 1: (1, 1, 0)}, operation="MULTIPLY").outputs[0]
            far = n.node("ShaderNodeVectorMath", {0: away}, operation="LENGTH").outputs["Value"]
            white = n.math("MULTIPLY", white, n.value(far, reach * 0.3, reach, 1.0, calm))
        colour = n.mix(white, colour, (0.62, 0.6, 0.54))
        shine = n.value(white, 0, 1, 0.08, 0.8)
    return n.finish(colour, shine, n.math("ADD", wave, n.math("MULTIPLY", small, 0.35)), 0.35 if kind == "still" else 0.8, 0.05)


@material
def film():
    """Clear water, no thicker than paper."""
    n = Nodes("film")
    p = n.geo.outputs["Position"]
    return n.finish(n.ramp(n.noise(p, 3, 5, 0.6), (0.3, (0.022, 0.018, 0.013)), (0.7, (0.05, 0.041, 0.03))), 0.03, n.noise(p, 9, 5, 0.6, 1.2), 0.16, 0.006)


@material
def hemp(wet=False):
    n = Nodes("hemp")
    p = n.geo.outputs["Position"]
    a, b = n.noise(p, 22, 6, 0.7), n.noise(p, 160, 3, 0.6)
    k = 0.5 if wet else 1.0
    return n.finish(n.ramp(n.math("ADD", n.math("MULTIPLY", a, 0.5), n.math("MULTIPLY", b, 0.5)), (0.34, (0.12 * k, 0.085 * k, 0.045 * k)), (0.66, (0.42 * k, 0.33 * k, 0.2 * k))), 0.9, b, 0.6, 0.003)


def rope(points, radius=0.014, wet=False, step=None, sides=7):
    """Three strands, laid round each other."""
    way = curve(points, step or radius * 0.9)
    verts, faces = [], []
    side = None
    twist, along = 0.0, 0.0
    frames = []
    for i, p in enumerate(way):
        t = (way[min(i + 1, len(way) - 1)] - way[max(i - 1, 0)]).normalized()
        side = (side - t * side.dot(t)) if side else t.cross(Vector((0.3, 0.5, 0.8)))
        side.normalize()
        if i:
            along += (p - way[i - 1]).length
        frames.append((p, side.copy(), t.cross(side), along / (radius * 7.5) * math.tau))
    for s in range(3):
        start = len(verts)
        for i, (p, a, b, turn) in enumerate(frames):
            q = turn + s * math.tau / 3
            middle = p + (a * math.cos(q) + b * math.sin(q)) * radius * 0.52
            for k in range(sides):
                c = k / sides * math.tau
                verts.append(middle + (a * math.cos(c) + b * math.sin(c)) * radius * 0.56)
            if i:
                o = start + (i - 1) * sides
                faces += [(o + k, o + (k + 1) % sides, o + sides + (k + 1) % sides, o + sides + k) for k in range(sides)]
    return mesh("rope", verts, faces, hemp(wet), smooth=True)


def boulder(name, at, size, mat, seed, flat=0.8, detail=26):
    """A broken stone: round underneath, with a few sides that have split off flat."""
    rng = random.Random(seed)
    cuts = [(Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-0.4, 1))).normalized(), rng.uniform(0.55, 0.85)) for _ in range(7)]
    verts, faces = [], []
    rows = detail // 2
    for j in range(rows + 1):
        b = math.pi * j / rows
        for i in range(detail):
            a = i / detail * math.tau
            v = Vector((math.sin(b) * math.cos(a), math.sin(b) * math.sin(a), math.cos(b)))
            r = 1 + rough(v * 1.6, 0.5, 1, seed) + rough(v * 5, 0.12, 1, seed + 3)
            q = v * r
            for way, d in cuts:
                over = q.dot(way) - d
                if over > 0:
                    q -= way * over * 0.9
            verts.append(Vector(at) + Vector((q.x * size[0], q.y * size[1], q.z * size[2] * flat)))
    for j in range(rows):
        for i in range(detail):
            k = (i + 1) % detail
            faces.append((j * detail + i, j * detail + k, (j + 1) * detail + k, (j + 1) * detail + i))
    return mesh(name, verts, faces, mat, smooth=False)


# The candle, and the hand


def hand_at(view):
    """Where the wick is, in the world. In the picture it is always in the same place."""
    spot, cam = borrow.LAYOUT["hand"], borrow.LAYOUT["cameras"][view]
    (cx, cy, cz), (fx, fy) = cam["position"], cam["facing"]
    right, up, ahead = (spot["x"] - 960) / cam["focal"] * spot["ahead"], (cam["horizon"] - spot["y"]) / cam["focal"] * spot["ahead"], spot["ahead"]
    return Vector((cx + fx * ahead + fy * right, cy + fy * ahead - fx * right, cz + up))


def candle(at, long, group=None, old=False):
    """`at` is the top of the wax. It has run down on one side."""
    from things import tallow

    x, y, top = at
    rng = random.Random(int(abs(x * 97 + y * 31)))
    wax = tallow(group, top) if group else plain("cold-wax", (0.5, 0.43, 0.3), 0.5)
    sides, rows, r = 26, 26, 0.0115
    drips = [(rng.uniform(0, math.tau), rng.uniform(0.2, 0.9), rng.uniform(0.12, 0.24)) for _ in range(6)]
    verts, faces = [], []
    for j in range(rows + 1):
        t = j / rows
        for i in range(sides):
            a = i / sides * math.tau
            out = r * (1.03 - 0.05 * t)
            for angle, down, wide in drips:
                near = math.cos(a - angle)
                if t > 1 - down and near > 1 - wide:
                    out += 0.0032 * ((near - 1 + wide) / wide) ** 0.7 * (1 + 0.8 * math.exp(-(((t - 1 + down) / 0.05) ** 2)))
            dip = 0.0035 * math.sin(a * 2 + 1) if j == rows else 0
            verts.append((x + out * math.cos(a), y + out * math.sin(a), top - long + long * t + dip))
    for j in range(rows):
        for i in range(sides):
            k = (i + 1) % sides
            faces.append((j * sides + i, j * sides + k, (j + 1) * sides + k, (j + 1) * sides + i))
    verts.append((x, y, top - 0.005))
    faces += [(rows * sides + i, rows * sides + (i + 1) % sides, len(verts) - 1) for i in range(sides)]
    body = mesh("candle", verts, faces, wax, smooth=True)
    if group:
        body.lightgroup = group
    FLOOR.rod("wick", (x, y, top - 0.005), (x + 0.001, y, top + 0.009), 0.001, plain("wick", (0.01, 0.008, 0.006), 1.0), 6)
    return body


@material
def skin():
    n = Nodes("old-skin")
    p = n.coord.outputs["Object"]
    spots, lines = n.noise(p, 60, 5, 0.6), n.noise(p, 320, 4, 0.65)
    c = n.ramp(spots, (0.3, (0.3, 0.17, 0.11)), (0.6, (0.46, 0.29, 0.2)), (0.8, (0.52, 0.35, 0.26)))
    return n.finish(c, 0.55, n.math("ADD", spots, n.math("MULTIPLY", lines, 0.6)), 0.3, 0.0015, **{"Subsurface Weight": 0.18, "Subsurface Radius": (0.012, 0.004, 0.002)})


def hand_with_candle(view):
    """His right hand, held out in front of him, as he sees it himself. Returns what it is made of."""
    before = set(bpy.data.objects)
    wick = hand_at(view)
    top = wick.z - 0.009
    candle((wick.x, wick.y, top), 0.2, "a")
    cam = borrow.LAYOUT["cameras"][view]
    fx, fy = cam["facing"]
    # x to the right, y away from him, z up, with the candle at 0.
    place_ = Matrix(((fy, fx, 0, wick.x), (-fx, fy, 0, wick.y), (0, 0, 1, top), (0, 0, 0, 1)))
    data = bpy.data.metaballs.new("fist")
    data.resolution = data.render_resolution = 0.0024
    data.threshold = 0.5
    fist = bpy.data.objects.new("fist", data)
    bpy.context.scene.collection.objects.link(fist)
    data.materials.append(skin())
    fist.matrix_world = place_

    def limb(points, radii):
        for (a, b), (ra, rb) in zip(zip(points, points[1:]), zip(radii, radii[1:])):
            a, b = Vector(a), Vector(b)
            n = max(2, int((b - a).length / 0.0035))
            for k in range(n + 1):
                e = data.elements.new()
                t = k / n
                e.co, e.radius, e.stiffness = a.lerp(b, t), (ra + (rb - ra) * t) * 1.45, 2.0

    # Four fingers go round behind the candle, and their tips come back into sight on the left.
    for i in range(4):
        z = -0.066 - 0.0205 * i
        k = [0.96, 1.0, 0.98, 0.86][i]
        out = [0.0, 0.002, 0.001, -0.002][i]
        limb(
            [(0.043, -0.004, z + 0.002), (0.041, 0.024, z + 0.004), (0.016, 0.0335 + out, z + 0.002), (-0.016 * k, 0.029 + out, z - 0.001), (-0.0262 * k, 0.008, z - 0.004), (-0.021 * k, -0.0125, z - 0.006)],
            [0.0122, 0.0112, 0.0104, 0.0098, 0.0094, 0.0084],
        )
    # The palm, the ball of the thumb, and the thumb up along the wax.
    for z in (-0.07, -0.088, -0.106, -0.124):
        limb([(0.048, -0.004, z), (0.044, -0.02, z - 0.002), (0.03, -0.027, z - 0.004)], [0.0145, 0.0165, 0.0125])
    limb([(0.042, -0.026, -0.118), (0.03, -0.032, -0.088), (0.013, -0.0275, -0.062), (0.001, -0.0215, -0.04)], [0.0175, 0.0142, 0.0112, 0.0092])
    limb([(0.046, -0.02, -0.12), (0.058, -0.03, -0.15), (0.075, -0.046, -0.19)], [0.024, 0.0235, 0.025])
    nail = plain("nail", (0.55, 0.4, 0.31), 0.35, 0, 0.05)
    obj = FLOOR.lathe("nail", (0, 0, 0), [(0.0005, 0.0), (0.0062, 0.0008), (0.0066, 0.0016), (0.0005, 0.0026)], nail, 16)
    obj.matrix_world = place_ @ Matrix.Translation((0.0005, -0.0292, -0.039)) @ Matrix.Rotation(math.radians(72), 4, "X") @ Matrix.Rotation(0.3, 4, "Y") @ Matrix.Diagonal((1, 1.45, 1, 1))
    # A cuff that has been white, and a sleeve of thick wool.
    wool, linen = cloth("sleeve", (0.055, 0.045, 0.036), 420), cloth("cuff", (0.5, 0.46, 0.38), 700)
    axis = (Vector((0.16, -0.14, -0.4)) - Vector((0.07, -0.042, -0.18)))
    for name, a, b, r, mat, thick in (("cuff", -0.02, 0.05, 0.0345, linen, 0.002), ("sleeve", 0.02, 1.0, 0.043, wool, 0.005)):
        start = Vector((0.07, -0.042, -0.18))
        t = axis.normalized()
        u = t.cross(Vector((0, 1, 0))).normalized()
        v = t.cross(u)
        rows = []
        m = 10 if name == "cuff" else 46
        for j in range(m + 1):
            s = a + (b - a) * j / m
            c = start + axis * s
            ring = []
            for i in range(57):
                q = i / 56 * math.tau
                fold = 0.0022 * math.sin(s * 34 + 2 * math.sin(q * 2)) * math.sin(q * 3 + s * 9) if name == "sleeve" else 0.0006 * math.sin(q * 9)
                w = r * (1 + 0.35 * max(s, 0)) + fold
                ring.append(tuple(place_ @ (c + (u * math.cos(q) + v * math.sin(q)) * w)))
            rows.append(ring)
        FLOOR.sheet(name, rows, mat, thick)
    bpy.context.view_layer.update()
    return set(bpy.data.objects) - before


def hide(objects):
    """He still stands there, and throws the same shadow. He is only not in the picture."""
    for o in objects:
        o.visible_camera = False


def small_flame(at, group, size=0.036, strength=30.0):
    """A flame that stands too far off to be drawn by the game."""
    x, y, z = at
    obj = FLOOR.lathe("flame", (x, y, z), [(0.001, 0.0), (size * 0.2, size * 0.14), (size * 0.23, size * 0.3), (size * 0.13, size * 0.66), (0.0008, size)], glow(f"flame-{strength:.0f}", (1.0, 0.56, 0.2), strength), 12)
    obj.lightgroup = group
    obj.visible_shadow = obj.visible_diffuse = obj.visible_glossy = False
    return obj
