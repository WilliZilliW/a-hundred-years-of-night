"""The old dog: an old rough-haired hound, all legs and ribs. Lying down, sitting, or on his feet."""

import math
import random

import bpy
from kit import Frame, cloth, plain, rough
from mathutils import Matrix, Vector

FLOOR = Frame()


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


def lying():
    """What `dog` is made of."""
    names = ("dog", "dog-under", "dog-fur", "dog-grey", "dog-face", "ear", "nose", "dog-eye", "dog-brow")
    return [o for o in bpy.data.objects if o.name.split(".")[0] in names]


# On his feet, and sitting. He is built along x, with his shoulders over 0.

BOTH = (-1, 1)


def standing(step=0.0, crouch=0.0):
    """`step` lifts one forefoot, as he does when he would like to be understood."""
    limbs = [
        [((0.02, 0, 0.5), 0.112), ((-0.16, 0, 0.495), 0.122), ((-0.34, 0, 0.53), 0.1), ((-0.5, 0, 0.56), 0.083), ((-0.62, 0, 0.56), 0.09), ((-0.7, 0, 0.52), 0.066)],
        [((-0.02, 0, 0.6), 0.066), ((-0.3, 0, 0.62), 0.045), ((-0.6, 0, 0.62), 0.05)],
        [((-0.72, 0, 0.55), 0.028), ((-0.81, 0, 0.44), 0.02), ((-0.85, 0, 0.3), 0.015), ((-0.82, 0, 0.2), 0.009)],
    ]
    for s in BOTH:
        up = step if s < 0 else 0.0
        limbs += [
            [((0.02, s * 0.075, 0.5), 0.062), ((0.0, s * 0.088, 0.37), 0.042), ((0.035 + up * 0.5, s * 0.09, 0.22 + up * 0.35), 0.027), ((0.035 + up * 0.15, s * 0.09, 0.07 + up), 0.022), ((0.08 + up * 0.1, s * 0.09, 0.026 + up), 0.026)],
            [((-0.61, s * 0.075, 0.49), 0.085), ((-0.55, s * 0.1, 0.35), 0.056), ((-0.69, s * 0.1, 0.23), 0.03), ((-0.655, s * 0.1, 0.07), 0.022), ((-0.6, s * 0.1, 0.026), 0.027)],
        ]
    return limbs


def sitting():
    limbs = [
        [((-0.34, 0, 0.13), 0.125), ((-0.26, 0, 0.24), 0.128), ((-0.13, 0, 0.39), 0.122), ((-0.02, 0, 0.5), 0.11)],
        [((-0.2, 0, 0.42), 0.06), ((-0.04, 0, 0.6), 0.066)],
        [((-0.42, 0, 0.06), 0.03), ((-0.55, 0.06, 0.025), 0.02), ((-0.66, 0.16, 0.02), 0.014), ((-0.7, 0.26, 0.018), 0.008)],
    ]
    for s in BOTH:
        limbs += [
            [((0.01, s * 0.07, 0.49), 0.058), ((0.025, s * 0.082, 0.35), 0.041), ((0.055, s * 0.082, 0.19), 0.028), ((0.06, s * 0.082, 0.06), 0.023), ((0.105, s * 0.082, 0.026), 0.028)],
            [((-0.28, s * 0.12, 0.16), 0.092), ((-0.12, s * 0.165, 0.17), 0.058), ((-0.18, s * 0.17, 0.05), 0.034), ((0.0, s * 0.17, 0.026), 0.028)],
        ]
    return limbs


# The head by itself, with the back of the skull at 0 and the nose along x.
SKULL = [
    [((0.0, 0, 0.0), 0.054), ((0.05, 0, 0.006), 0.06), ((0.095, 0, -0.002), 0.05)],
    [((0.1, 0, -0.018), 0.045), ((0.15, 0, -0.034), 0.037), ((0.2, 0, -0.042), 0.033), ((0.245, 0, -0.046), 0.028)],
    [((0.1, 0, -0.06), 0.028), ((0.21, 0, -0.072), 0.019)],
]


def hound(pose, at, heading, head=((0.16, 0, 0.8), 0.0, 0.1), size=1.0, wet=False, **how):
    """`at` is the ground under his shoulders. `head`: where it is, how far it is turned to his left, and how far it is bent down."""
    base, turned, bent = head
    limbs = {"standing": standing, "sitting": sitting}[pose](**how)
    set_ = Matrix.Translation(base) @ Matrix.Rotation(turned, 4, "Z") @ Matrix.Rotation(bent, 4, "Y")
    shoulder = Vector((0.03, 0, 0.57))
    nape = Vector(base)
    middle = (shoulder + nape) / 2 + Vector((0.02, 0, 0.0))
    limbs = [*limbs, [(tuple(shoulder), 0.078), (tuple(middle), 0.064), (tuple(nape), 0.056)]]
    limbs += [[(tuple(set_ @ Vector(p)), r) for p, r in limb] for limb in SKULL]
    skin = flesh("hound", limbs, 0.0095)
    move = Matrix.Translation(at) @ Matrix.Rotation(heading, 4, "Z") @ Matrix.Scale(size, 4)
    dark = plain("dog-skin", (0.03, 0.024, 0.019), 0.95) if not wet else plain("dog-wet-skin", (0.02, 0.016, 0.013), 0.3)
    body = bpy.data.objects.new("hound", skin)
    bpy.context.scene.collection.objects.link(body)
    skin.materials.clear()
    skin.materials.append(dark)
    for f in skin.polygons:
        f.use_smooth = True
    body.matrix_world = move
    back = set_.to_3x3() @ Vector((-1, 0, -0.12))
    inverse = set_.inverted()

    def on_head(p):
        q = inverse @ p
        return q if -0.02 < q.x < 0.32 and abs(q.y) < 0.1 and -0.13 < q.z < 0.1 else None

    def flow(p):
        if on_head(p):
            return back
        if p.z < 0.4:
            return (-0.15, 0, -1)
        return (-1, 0, -1.5 if wet else -0.75)

    def long(p):
        q = on_head(p)
        if q:
            return 0.01 + 0.1 * max(0.16 - q.x, 0)
        if p.z < 0.3:
            return 0.016
        return 0.05 if p.z > 0.38 else 0.036

    if wet:
        # It hangs in strings, and every string has a light in it.
        fur("hound-under", skin, 15000, long, cloth("dog-wet-dark", (0.03, 0.024, 0.018), 30, 0.45), flow, move, 1, 0.0032)
        fur("hound-locks", skin, 7000, lambda p: long(p) * 1.5, cloth("dog-wet-coat", (0.085, 0.068, 0.05), 30, 0.35), flow, move, 3, 0.0042)
        fur("hound-grey", skin, 2300, lambda p: long(p) * 1.6, cloth("dog-wet-pale", (0.17, 0.15, 0.12), 30, 0.35), flow, move, 2, 0.0036)
    else:
        fur("hound-under", skin, 20000, long, cloth("dog-dark", (0.075, 0.058, 0.043), 30), flow, move)
        fur("hound-fur", skin, 17000, long, cloth("dog-coat", (0.17, 0.135, 0.1), 30), flow, move, 3)
        fur("hound-grey", skin, 5600, lambda p: long(p) * 1.15, cloth("dog-pale", (0.33, 0.29, 0.235), 30), flow, move, 2)
    face = lambda p: 0.012 if (q := on_head(p)) and q.x > 0.09 else 0.0
    fur("hound-face", skin, 42000, face, cloth("dog-wet-white" if wet else "dog-white", (0.25, 0.225, 0.19) if wet else (0.4, 0.36, 0.3), 30), flow, move, 5, 0.002)
    parts = []
    leather = cloth("dog-ear", (0.045, 0.034, 0.026), 40)
    for s in BOTH:
        root, tip = Vector((0.03, s * 0.05, 0.035)), Vector((0.06, s * 0.085, -0.105))
        grid = []
        for j in range(12):
            t = j / 11
            c = root.lerp(tip, t) + Vector((0, s * 0.026 * math.sin(t * math.pi), 0.012 * math.sin(t * math.pi)))
            w = 0.036 * math.sin(math.pi * (0.2 + 0.68 * t)) ** 0.7
            grid.append([tuple(c + Vector((w * q, s * 0.01 * (1 - q * q), 0.2 * w * q))) for q in [k / 4 - 1 for k in range(9)]])
        parts.append(FLOOR.sheet("ear", grid, leather, 0.005))
    black = plain("nose", (0.008, 0.007, 0.007), 0.18)
    parts.append(FLOOR.lathe("nose", (0.272, 0, -0.03), [(0.002, -0.017), (0.015, -0.009), (0.018, 0.002), (0.011, 0.013), (0.002, 0.016)], black, 16))
    eye = plain("dog-eye", (0.02, 0.011, 0.006), 0.05)
    for s in BOTH:
        parts.append(FLOOR.lathe("dog-eye", (0.118, s * 0.041, 0.02), [(0.001, -0.0105), (0.0095, -0.0055), (0.0108, 0), (0.0095, 0.0055), (0.001, 0.0105)], eye, 16))
        parts.append(FLOOR.cushion("dog-brow", (0.1, 0.136), (s * 0.034 - 0.012, s * 0.034 + 0.012), (0.03, 0.043), dark, puff=0.45))
    bpy.context.view_layer.update()
    for p in parts:
        p.matrix_world = move @ set_ @ p.matrix_world
