"""Hester's clothes-line: forty feet of it, laid out of three strands."""

import math

import bpy
from kit import Nodes, material, mesh
from mathutils import Vector

THICK = 0.0068


@material
def hemp():
    """It has been out in every wind, and the sun has taken what colour it had."""
    n = Nodes("clothes-line")
    p = n.geo.outputs["Position"]
    fine, large = n.noise(p, 190, 3, 0.7), n.noise(p, 7, 5, 0.6)
    tone = n.math("ADD", n.math("MULTIPLY", fine, 0.45), n.math("MULTIPLY", large, 0.55))
    colour = n.ramp(tone, (0.32, (0.2, 0.15, 0.085)), (0.5, (0.42, 0.34, 0.215)), (0.68, (0.6, 0.52, 0.37)))
    return n.finish(colour, 0.95, fine, 0.5, 0.002)


def smooth(points, step=0.012):
    """A line through all the points, without a corner in it, cut into pieces of the same length."""
    p = [Vector(q) for q in points]
    p = [2 * p[0] - p[1], *p, 2 * p[-1] - p[-2]]
    fine = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        count = max(3, int((c - b).length / step) + 1)
        for k in range(count):
            t = k / count
            fine.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return [*fine, p[-2]]


def hanging(a, b, sag, count=24):
    """From one point to another, with its own weight in between."""
    a, b = Vector(a), Vector(b)
    return [a.lerp(b, k / count) - Vector((0, 0, sag * 4 * (k / count) * (1 - k / count))) for k in range(count + 1)]


def line(name, points, thick=THICK, closed=False, twist=150):
    """Three strands round each other. `points` are in the room, not on a wall."""
    path = smooth(points)
    n = len(path)
    frames, side, far = [], None, 0.0
    for i, p in enumerate(path):
        way = (path[min(i + 1, n - 1)] - path[max(i - 1, 0)]).normalized()
        side = way.orthogonal().normalized() if side is None else (side - way * side.dot(way)).normalized()
        if i:
            far += (p - path[i - 1]).length
        frames.append((p, side, way.cross(side), far))
    sides = 7
    verts, faces = [], []
    for strand in range(3):
        base = len(verts)
        for p, s, u, far in frames:
            a = far * twist + strand * math.tau / 3
            middle = p + (s * math.cos(a) + u * math.sin(a)) * thick * 0.5
            verts += [middle + (s * math.cos(t) + u * math.sin(t)) * thick * 0.56 for t in [k / sides * math.tau for k in range(sides)]]
        for i in range(n - 1):
            for k in range(sides):
                m = (k + 1) % sides
                faces.append((base + i * sides + k, base + i * sides + m, base + (i + 1) * sides + m, base + (i + 1) * sides + k))
        faces.append(tuple(base + k for k in range(sides))[::-1])
        faces.append(tuple(base + (n - 1) * sides + k for k in range(sides)))
    return mesh(name, verts, faces, hemp(), smooth=True)


def coil(at, r=0.13, turns=9, seed=0, flat=1.0, high=0.0075):
    """Wound over hand and elbow, and dropped."""
    x, y, z = at
    points = []
    for k in range(turns * 14):
        t = k / 14 * math.tau
        row = k / 14
        q = r * (1 + 0.13 * math.sin(row * 2.3 + seed) + 0.05 * math.sin(t * 2 + row))
        points.append((x + q * math.cos(t) + 0.02 * math.sin(row * 1.7), y + q * 0.72 * flat * math.sin(t) + 0.016 * math.cos(row * 2.1), z + 0.008 + high * row + 0.007 * math.sin(t * 1.5 + row * 2)))
    return points


def knot(at, size=1.0, seed=0):
    """The carrier's: round itself twice, and a bight that only has to be pulled."""
    x, y, z = at
    points = []
    for k in range(34):
        t = k / 33 * math.tau * 2
        points.append((x + size * 0.017 * math.sin(t + seed), y + size * (0.013 * math.cos(t + seed)), z + size * (0.016 * math.sin(t * 1.5 + 0.4) + 0.008 * math.cos(t))))
    line("knot", points)


def moved(matrix, points):
    return [tuple(matrix @ Vector(p)) for p in points]


def since(before):
    return set(bpy.data.objects) - before
