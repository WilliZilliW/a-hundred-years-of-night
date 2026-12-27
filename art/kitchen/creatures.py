"""The two who live down here: Hester, who is only ever seen from behind, and the old dog."""

import math
import random

import bpy
from furniture import shawl_wool
from kit import cloth, place, plain, rough
from mathutils import Matrix, Vector
from tools import FLOOR, lofted


def flesh(name, limbs, size=0.011):
    """Round forms that melt together. `limbs` are lists of (point, radius)."""
    data = bpy.data.metaballs.new(name)
    data.resolution = data.render_resolution = size
    data.threshold = 0.5
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    for limb in limbs:
        for (a, ra), (b, rb) in zip(limb, limb[1:]):
            a, b = Vector(a), Vector(b)
            n = max(2, int((b - a).length / (min(ra, rb) * 0.35)))
            for k in range(n + 1):
                e = data.elements.new()
                t = k / n
                e.co, e.radius, e.stiffness = a.lerp(b, t), (ra + (rb - ra) * t) * 1.45, 2.0
    bpy.context.view_layer.update()
    made = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(obj)
    return made


def fur(name, skin, count, long, mat, flow, move, seed=1, thin=0.0026):
    """Locks of hair all over a body, combed the way that `flow` says."""
    rng = random.Random(seed)
    skin.calc_loop_triangles()
    tris = [(skin.vertices[t.vertices[0]].co, skin.vertices[t.vertices[1]].co, skin.vertices[t.vertices[2]].co, t.area) for t in skin.loop_triangles]
    normals = [Vector(t.normal) for t in skin.loop_triangles]
    picks = rng.choices(range(len(tris)), [t[3] for t in tris], k=count)
    verts, faces = [], []
    for i in picks:
        a, b, c, _ = tris[i]
        r, s = math.sqrt(rng.random()), rng.random()
        p = a * (1 - r) + b * (r * (1 - s)) + c * (r * s)
        n = normals[i]
        way = Vector(flow(p))
        way = way - n * way.dot(n)
        if way.length < 1e-4:
            continue
        way = (way.normalized() + Vector([rough(p * 9, 0.7, 1, k * 3.1) + rng.uniform(-0.25, 0.25) for k in range(3)])).normalized()
        side = way.cross(n).normalized() * thin * rng.uniform(0.7, 1.4)
        l = long(p) * rng.uniform(0.6, 1.25)
        up = n * l * rng.uniform(0.2, 0.5)
        q = p + way * l * 0.5 + up
        e = p + way * l + up * 0.7
        e.z, q.z = max(e.z, 0.002), max(q.z, 0.003)
        k = len(verts)
        verts += [p - side, p + side, q + side * 0.8, q - side * 0.8, e]
        faces += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)]
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(v) for v in verts], [], faces)
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    data.materials.append(mat)
    obj.matrix_world = move
    return obj


def dog(nose, tail, listening=True):
    """An old rough-haired hound, lying down, all legs and ribs. He is built along x, with his nose at 0."""
    y = -0.02
    body = [
        # The muzzle, long and square, the brow, and the back of the skull.
        [((0.018, y, 0.058), 0.028), ((0.07, y, 0.062), 0.033), ((0.12, y, 0.07), 0.038), ((0.165, y, 0.086), 0.047)],
        [((0.05, y, 0.034), 0.019), ((0.16, y, 0.045), 0.028)],
        [((0.18, y, 0.108), 0.05), ((0.23, y, 0.118), 0.056), ((0.265, y, 0.112), 0.05)],
        # A thin neck, a deep chest, and a waist.
        [((0.27, y, 0.1), 0.046), ((0.34, y, 0.115), 0.05), ((0.4, y, 0.135), 0.065)],
        [((0.44, y, 0.135), 0.092), ((0.53, y, 0.14), 0.105), ((0.62, y, 0.135), 0.098), ((0.72, y, 0.12), 0.078), ((0.8, y, 0.12), 0.078), ((0.88, y, 0.118), 0.084), ((0.93, y, 0.105), 0.07)],
        # His shoulder blade and his hip stand up under the coat.
        [((0.45, y - 0.045, 0.2), 0.045), ((0.43, y - 0.08, 0.13), 0.05)],
        [((0.87, y - 0.05, 0.17), 0.05), ((0.84, y - 0.09, 0.11), 0.062), ((0.75, y - 0.12, 0.07), 0.045), ((0.7, y - 0.13, 0.045), 0.03)],
        [((0.88, y - 0.13, 0.026), 0.022), ((0.76, y - 0.15, 0.022), 0.02), ((0.63, y - 0.15, 0.02), 0.024)],
        # The forelegs, stretched out on each side of the nose.
        [((0.43, y - 0.085, 0.09), 0.045), ((0.41, y - 0.115, 0.038), 0.03), ((0.26, y - 0.125, 0.024), 0.02), ((0.13, y - 0.12, 0.022), 0.023), ((0.09, y - 0.118, 0.02), 0.022)],
        [((0.4, y + 0.1, 0.038), 0.03), ((0.2, y + 0.1, 0.024), 0.02), ((0.07, y + 0.09, 0.02), 0.022)],
        [((0.95, y, 0.1), 0.03), ((1.03, y - 0.03, 0.035), 0.019), ((1.1, y - 0.1, 0.02), 0.015), ((1.12, y - 0.2, 0.016), 0.012), ((1.07, y - 0.29, 0.014), 0.008)],
    ]
    skin = flesh("dog", body, 0.0095)
    a, b = Vector((*nose, 0)), Vector((*tail, 0))
    way = b - a
    size = way.length / 1.05
    move = Matrix.Translation(a) @ Matrix.Rotation(math.atan2(way.y, way.x), 4, "Z") @ Matrix.Scale(size, 4)
    if way.x < 0:
        # The side with the legs is always the one that is seen.
        move = move @ Matrix.Scale(-1, 4, (0, 1, 0))
    dark = plain("dog-skin", (0.03, 0.024, 0.019), 0.95)
    obj = bpy.data.objects.new("dog", skin)
    bpy.context.scene.collection.objects.link(obj)
    skin.materials.clear()
    skin.materials.append(dark)
    for f in skin.polygons:
        f.use_smooth = True
    obj.matrix_world = move

    def flow(p):
        if p.x < 0.1:
            return (1, 0, 0.1)
        if p.z < 0.06 and p.x < 0.5:
            return (-1, 0, -0.2)
        return (1, 0, -0.9 if p.z < 0.2 else -0.1)

    def long(p):
        if p.x < 0.28:
            return 0.008 + 0.05 * max(p.x, 0)
        if p.z < 0.05:
            return 0.013
        return 0.034

    # Grizzled: a dark coat with a grey one growing through it, and an old white face.
    fur("dog-under", skin, 16000, long, cloth("dog-dark", (0.075, 0.058, 0.043), 30), flow, move)
    fur("dog-fur", skin, 13000, long, cloth("dog-coat", (0.17, 0.135, 0.1), 30), flow, move, 3)
    fur("dog-grey", skin, 4200, lambda p: long(p) * 1.15, cloth("dog-pale", (0.33, 0.29, 0.235), 30), flow, move, 2)
    face = lambda p: 0.013 if p.x < 0.15 else 0.0
    fur("dog-face", skin, 30000, face, cloth("dog-white", (0.4, 0.36, 0.3), 30), flow, move, 5, 0.002)
    parts = []
    # His ears hang to the floor. The one on this side is lifted when he listens.
    leather = cloth("dog-ear", (0.045, 0.034, 0.026), 40)
    for s in (-1, 1):
        root = Vector((0.225, y + s * 0.046, 0.158))
        tip = Vector((0.275, y + s * 0.1, 0.035))
        if listening and s < 0:
            tip = Vector((0.305, y + s * 0.125, 0.105))
        grid = []
        for j in range(12):
            t = j / 11
            c = root.lerp(tip, t) + Vector((0, s * 0.022 * math.sin(t * math.pi), 0.02 * math.sin(t * math.pi)))
            w = 0.037 * math.sin(math.pi * (0.2 + 0.68 * t)) ** 0.7
            grid.append([tuple(c + Vector((w * q, s * 0.008 * q * q, 0.25 * w * q))) for q in [k / 4 - 1 for k in range(9)]])
        parts.append(FLOOR.sheet("ear", grid, leather, 0.005))
    black = plain("nose", (0.008, 0.007, 0.007), 0.18)
    parts.append(FLOOR.lathe("nose", (-0.012, y, 0.07), [(0.002, -0.017), (0.015, -0.009), (0.018, 0.002), (0.011, 0.013), (0.002, 0.016)], black, 16))
    for s in (-1, 1):
        parts.append(FLOOR.lathe("dog-eye", (0.152, y + s * 0.043, 0.118), [(0.001, -0.0095), (0.0085, -0.005), (0.0098, 0), (0.0085, 0.005), (0.001, 0.0095)], plain("dog-eye", (0.02, 0.011, 0.006), 0.05), 16))
        parts.append(FLOOR.cushion("dog-brow", (0.146, 0.182), (y + s * 0.036 - 0.012, y + s * 0.036 + 0.012), (0.126, 0.139), dark, puff=0.45))
    bpy.context.view_layer.update()
    for p in parts:
        p.matrix_world = move @ p.matrix_world


def hester():
    """She sits with her back to the room, as always. A white cap, and a shawl."""
    x, y, _ = place("herChair")
    cx, cy = sum(x) / 2 + 0.005, sum(y) / 2 - 0.02
    wool, gown = shawl_wool(), cloth("gown", (0.06, 0.055, 0.065), 130)
    linen = cloth("cap", (0.72, 0.7, 0.63), 300)
    ring = lambda ax, ay, ox, oy, z, fold=0.0, k=1.0, n=72: [
        (cx + ox + (ax + fold * math.sin(i / n * math.tau * 17 + 2 * math.sin(k * 3))) * math.cos(i / n * math.tau), cy + oy + (ay + fold * math.sin(i / n * math.tau * 17 + 1 + k)) * math.sin(i / n * math.tau), z + fold * 0.6 * math.cos(i / n * math.tau * 5 + k)) for i in range(n)
    ]
    # The gown: waist, lap and hem.
    lofted("gown", [ring(0.15, 0.11, 0, 0.0, 0.92), ring(0.155, 0.125, 0, 0.0, 0.7), ring(0.2, 0.17, 0, 0.03, 0.55), ring(0.215, 0.27, 0, 0.13, 0.5, 0.004), ring(0.225, 0.2, 0, 0.27, 0.42, 0.01), ring(0.25, 0.17, 0, 0.31, 0.2, 0.016), ring(0.28, 0.18, 0, 0.32, 0.012, 0.02)], gown)
    # The shawl lies over her shoulders and comes to a point behind.
    rows = []
    for j, (ax, ay, z) in enumerate(((0.05, 0.05, 1.15), (0.075, 0.07, 1.125), (0.14, 0.095, 1.095), (0.19, 0.115, 1.055), (0.218, 0.13, 1.0), (0.232, 0.142, 0.93), (0.243, 0.152, 0.85), (0.25, 0.158, 0.78))):
        r = []
        for i in range(96):
            a = i / 96 * math.tau
            behind = max(0.0, -math.sin(a)) ** 3
            fold = 0.0085 * (j / 7) * math.sin(a * 15 + 1.3 * math.sin(j * 0.7)) + 0.004 * math.sin(a * 31 + j)
            r.append((cx + (ax + fold) * math.cos(a), cy + (ay + fold) * math.sin(a), z - 0.13 * behind * (j / 7) ** 1.5 - 0.012 * abs(math.cos(a)) * j / 7))
        rows.append(r)
    obj = lofted("her-shawl", rows, wool, closed=False)
    m = obj.modifiers.new("solid", "SOLIDIFY")
    m.thickness = 0.008
    rng = random.Random(6)
    for i in range(96):
        a = Vector(rows[-1][i])
        if math.sin(i / 96 * math.tau) < 0.2:
            FLOOR.rod("fringe", tuple(a), tuple(a + Vector((rng.uniform(-0.008, 0.008), rng.uniform(-0.006, 0.006), -0.04))), 0.002, wool, 4)
    # Neck, hair and cap. Her head is bent a little, over a book.
    tilt = Matrix.Translation((cx, cy + 0.012, 1.14)) @ Matrix.Rotation(math.radians(-11), 4, "X") @ Matrix.Rotation(math.radians(4), 4, "Y")
    before = set(bpy.data.objects)
    skin, hair = plain("skin", (0.42, 0.27, 0.19), 0.6, 0, 0.1), cloth("hair", (0.4, 0.385, 0.36), 60)
    FLOOR.lathe("neck", (0, 0, -0.03), [(0.05, 0), (0.043, 0.03), (0.042, 0.08)], skin, 24)
    head = [(0.001, 0.0), (0.045, 0.004), (0.072, 0.035), (0.086, 0.08), (0.088, 0.115), (0.078, 0.155), (0.05, 0.185), (0.001, 0.198)]
    FLOOR.lathe("hair", (0, 0, 0.03), head, hair, 36).scale.y = 1.12
    FLOOR.lathe("bun", (0, -0.085, 0.058), [(0.001, -0.035), (0.026, -0.028), (0.038, 0), (0.026, 0.028), (0.001, 0.035)], hair, 24)
    grid = []
    for j in range(20):
        t = j / 19
        r = []
        for i in range(81):
            a = i / 80 * math.tau
            # Gathered at the edge, smooth on the crown.
            full = 0.093 + 0.014 * math.sin(math.pi * min(t * 1.2, 1)) + 0.0052 * t**2 * math.sin(a * 26)
            q = full * math.sin((0.02 + 0.62 * t) * math.pi) if t < 0.9 else full * (0.93 + 0.9 * (t - 0.9))
            r.append((q * math.cos(a), q * 1.13 * math.sin(a), 0.118 + 0.117 * math.cos((0.02 + 0.6 * t) * math.pi)))
        grid.append(r)
    FLOOR.sheet("cap", grid, linen, 0.0022)
    band = [(0.0985 * math.cos(a), 0.111 * math.sin(a), 0.091) for a in [k / 48 * math.tau for k in range(49)]]
    ribbon = cloth("ribbon", (0.05, 0.075, 0.12), 260)
    for a, b in zip(band, band[1:]):
        FLOOR.beam("ribbon", a, b, 0.004, 0.02, ribbon, 0)
    for s in (-1, 1):
        FLOOR.beam("ribbon-end", (0.008 * s, -0.113, 0.088), (0.03 * s, -0.118, 0.0), 0.017, 0.0022, ribbon, 0)
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - before:
        o.matrix_world = tilt @ o.matrix_world


