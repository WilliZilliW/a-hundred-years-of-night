"""The things that are carried in the eighth chapter. They lie in the rooms and are drawn for the hand from the same models."""

import math

from kit import brass, cloth, iron, plain
from mathutils import Matrix, Vector


def lying(make, at, turn):
    """Puts what `make` builds round the middle of the floor somewhere else."""
    import bpy

    before = set(bpy.data.objects)
    make()
    bpy.context.view_layer.update()
    move = Matrix.Translation(at) @ Matrix.Rotation(math.radians(turn), 4, "Z")
    for o in set(bpy.data.objects) - before:
        o.matrix_world = move @ o.matrix_world


def tube(frame, name, points, radius, mat, closed=False, sides=10):
    """A wire through all the points, without a joint. `radius` may be one number, or one for each point."""
    from kit import mesh

    pts = [frame.local(*p) for p in points]
    n = len(pts)
    thick = radius if isinstance(radius, (list, tuple)) else [radius] * n
    verts, side = [], None
    for i, p in enumerate(pts):
        back, on = pts[(i - 1) % n] if closed or i else p, pts[(i + 1) % n] if closed or i < n - 1 else p
        way = (on - back).normalized()
        side = way.orthogonal().normalized() if side is None else (side - way * side.dot(way)).normalized()
        up = way.cross(side)
        verts += [p + (side * math.cos(t) + up * math.sin(t)) * thick[i] for t in [k / sides * math.tau for k in range(sides)]]
    faces = [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) % n * sides + (k + 1) % sides, (i + 1) % n * sides + k) for i in range(n if closed else n - 1) for k in range(sides)]
    if not closed:
        faces += [tuple(range(sides))[::-1], tuple(range((n - 1) * sides, n * sides))]
    return mesh(name, verts, faces, mat, frame.matrix, smooth=True)


def shears(floor, gap=9, size=1.0, alone=False):
    """Hester's. Black bows, bright blades, and as long as a hand with its wrist. `alone`: there is no room round them for the steel to mirror."""
    import bpy

    before = set(bpy.data.objects)
    black, bright = plain("shears-bow", (0.018, 0.016, 0.015), 0.42, 0.7, 0.2), plain("shears-blade", (0.42, 0.42, 0.43), 0.24, 0.95, 0.12)
    if alone:
        black, bright = plain("shears-bow", (0.1, 0.092, 0.085), 0.36, 0.25, 0.2), plain("shears-blade", (0.66, 0.66, 0.68), 0.3, 0.3, 0.12)
    for side in (-1, 1):
        a = math.radians(gap / 2) * side
        c, s = math.cos(a), math.sin(a)
        z = 0.006 + 0.0035 * (side > 0)
        at = lambda x, y, h=0.0: (x * c - y * s, x * s + y * c, z + h)
        # The blade: broad at the screw, and the point a little to one side.
        edge = [(-0.012, -0.007), (0.02, -0.009), (0.07, -0.0075), (0.128, -0.001), (0.128, 0.0005), (0.07, 0.0055), (0.02, 0.007), (-0.012, 0.007)]
        pts = [(x, y * side) for x, y in edge]
        verts = [Vector(at(x, y, h)) for h in (-0.0015, 0.0015) for x, y in pts]
        n = len(pts)
        from kit import mesh

        mesh("shears-blade", verts, [tuple(range(n))[:: -side], tuple(range(n, 2 * n))[::side]] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], bright)
        floor.rod("shears-arm", at(-0.01, 0), at(-0.056, -0.014 * side), 0.0042, black, 10)
        # The bow for the thumb is round. The other has room for three fingers.
        long, wide = (0.021, 0.016) if side < 0 else (0.034, 0.018)
        cx, cy = -0.056 - long * 0.92, -0.021 * side
        tube(floor, "shears-bow", [at(cx + long * math.cos(t), cy + wide * math.sin(t)) for t in [i / 36 * math.tau for i in range(36)]], 0.0042, black, True)
    floor.lathe("shears-screw", (0, 0, 0.008), [(0.0055, 0), (0.0055, 0.0045), (0.001, 0.0055)], black, 16)
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - before:
        o.matrix_world = Matrix.Scale(size, 4) @ o.matrix_world


def wool(floor, r=0.038):
    """Grey. It is what the elbow of his coat has been mended with."""
    grey = cloth("grey-wool", (0.34, 0.34, 0.36), 90)
    floor.lathe("ball", (0, 0, r), [(r * math.sin(t), -r * math.cos(t)) for t in [0.01 + i / 16 * (math.pi - 0.02) for i in range(17)]], grey, 26)
    for k in range(13):
        tilt, turn = Matrix.Rotation(0.5 + 0.9 * math.sin(k * 2.1), 3, "X"), Matrix.Rotation(k * 0.9, 3, "Z")
        pts = [turn @ tilt @ Vector((r * 1.01 * math.cos(t), r * 1.01 * math.sin(t), (k % 5 - 2) * r * 0.05)) for t in [i / 28 * math.tau for i in range(28)]]
        tube(floor, "yarn", [(p.x, p.y, p.z + r) for p in pts], 0.0018, grey, True, 6)
    tube(floor, "yarn", [(r * 0.9 + 0.13 * t, 0.03 * math.sin(t * 7), 0.003) for t in [i / 30 for i in range(31)]], 0.0017, grey, sides=6)


def green():
    return plain("bell-wire", (0.12, 0.46, 0.32), 0.5, 0.0, 0.2)


def coil(floor):
    """The bell wire, wound round a hand, with the end of it sticking out."""
    points = []
    for i in range(220):
        t = i / 219 * math.tau * 4.3
        r = 0.05 + 0.004 * math.sin(t * 0.83) + 0.0011 * t / math.tau
        points.append((r * math.cos(t), r * 0.9 * math.sin(t), 0.005 + 0.0046 * (t / math.tau) + 0.003 * math.sin(t * 1.13)))
    points += [(0.0, 0.056, 0.027), (0.028, 0.054, 0.028), (0.05, 0.05, 0.03), (0.068, 0.046, 0.034), (0.083, 0.036, 0.036), (0.092, 0.02, 0.034)]
    tube(floor, "coil", points, 0.0029, green())


def dog_ring(floor):
    """From the collar. One side of it is worn thin, where it has hung for nine years."""
    gold = plain("ring-brass", (0.56, 0.38, 0.13), 0.28, 0.95, 0.15)
    r = 0.03
    angles = [i / 72 * math.tau for i in range(72)]
    tube(floor, "dog-ring", [(r * math.cos(a), r * math.sin(a), 0.006) for a in angles], [0.0042 - 0.0019 * math.exp(-(((a - 1.9) / 0.6) ** 2)) for a in angles], gold, True, 16)


def weight(floor):
    """As long as a hand and as heavy as a flat-iron. The brass has gone green, and that is all that has happened to it."""
    old = plain("green-weight", (0.13, 0.25, 0.18), 0.7, 0.2, 0.4)
    floor.lathe("weight", (-0.09, 0, 0.029), [(0.004, 0), (0.026, 0.008), (0.028, 0.02), (0.028, 0.17), (0.02, 0.185), (0.006, 0.2)], old, 26, "x")
    tube(floor, "weight-eye", [(0.118 - 0.011 * math.cos(t), 0.0, 0.029 + 0.011 * math.sin(t)) for t in [i / 24 * math.tau for i in range(24)]], 0.0032, old, True)
