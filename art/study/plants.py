"""Roses and what becomes of them: canes, thorns, leaves and hips. Each plant is made into a few large meshes."""

import math
import random

from kit import Nodes, material, mesh, plain, rough
from mathutils import Vector


@material
def bark(kind="old"):
    """`young` is green with red in it, `old` is brown, `dead` is grey and split."""
    n = Nodes(f"cane-{kind}")
    p = n.geo.outputs["Position"]
    large, fine = n.noise(p, 7, 6, 0.65), n.noise(p, 60, 5, 0.7)
    low, high = {"young": ((0.05, 0.075, 0.022), (0.17, 0.1, 0.05)), "old": ((0.035, 0.024, 0.014), (0.13, 0.095, 0.055)), "dead": ((0.075, 0.07, 0.062), (0.27, 0.255, 0.23))}[kind]
    colour = n.ramp(n.math("ADD", n.math("MULTIPLY", large, 0.6), n.math("MULTIPLY", fine, 0.4)), (0.32, low), (0.66, high))
    return n.finish(colour, 0.85, n.math("ADD", large, n.math("MULTIPLY", fine, 0.5)), 0.6, 0.004)


@material
def foliage(kind="november"):
    """No two leaves have the same colour. In November there is more bronze in them than green."""
    n = Nodes(f"leaves-{kind}")
    p = n.geo.outputs["Position"]
    patch = n.math("ADD", n.math("MULTIPLY", n.noise(p, 3.2, 4, 0.6), 0.5), n.math("MULTIPLY", n.noise(p, 26, 3, 0.6), 0.5))
    stops = {
        "november": ((0.34, (0.02, 0.036, 0.012)), (0.48, (0.055, 0.078, 0.02)), (0.58, (0.15, 0.1, 0.022)), (0.68, (0.2, 0.06, 0.018))),
        "june": ((0.35, (0.03, 0.07, 0.015)), (0.55, (0.08, 0.16, 0.03)), (0.7, (0.16, 0.25, 0.06))),
        "dead": ((0.35, (0.08, 0.07, 0.055)), (0.65, (0.2, 0.18, 0.15))),
    }[kind]
    return n.finish(n.ramp(patch, *stops), 0.5 if kind != "dead" else 1.0)


def curve(points, step):
    """A smooth way through the points, cut into even steps."""
    points = [Vector(p) for p in points]
    out = []
    for i in range(len(points) - 1):
        p0, p1, p2, p3 = points[max(i - 1, 0)], points[i], points[i + 1], points[min(i + 2, len(points) - 1)]
        steps = max(1, int((p2 - p1).length / step))
        for k in range(steps):
            t = k / steps
            out.append(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t**3))
    return [*out, points[-1]]


def crowns(name, lumps, mat, seed=1, leafy=0.3):
    """Trees and bushes as they look from far off. `lumps` are (middle, half width, half height)."""
    rng = random.Random(seed)
    verts, faces = [], []
    sides, rows = 22, 13
    for (x, y, z), wide, high in lumps:
        n, k = len(verts), rng.uniform(0, 90)
        for j in range(rows + 1):
            b = math.pi * j / rows
            for i in range(sides):
                a = i / sides * math.tau
                way = (math.sin(b) * math.cos(a), math.sin(b) * math.sin(a), math.cos(b))
                r = 1 + leafy * (rough([v * 2.2 + k for v in way], 1.1) + rough([v * 6.5 + k for v in way], 0.8))
                verts.append((x + wide * way[0] * r, y + wide * way[1] * r, z + high * way[2] * r))
        for j in range(rows):
            for i in range(sides):
                q = (i + 1) % sides
                faces.append((n + j * sides + i, n + j * sides + q, n + (j + 1) * sides + q, n + (j + 1) * sides + i))
    return mesh(name, verts, faces, mat, smooth=True)


class Growth:
    """Collects everything that grows in one place. Points are in world coordinates."""

    def __init__(self, seed):
        self.rng = random.Random(seed)
        self.wood, self.leaves, self.hips = ([], []), ([], []), ([], [])

    def cane(self, points, thick, thin, thorns=0.0, sides=7, step=0.03, knots=0.0):
        """A stem along a way. `thorns` is how many there are on each metre."""
        rng = self.rng
        way = curve(points, step)
        verts, faces = self.wood
        side = None
        start = len(verts)
        for i, p in enumerate(way):
            along = (way[min(i + 1, len(way) - 1)] - way[max(i - 1, 0)]).normalized()
            side = (side - along * side.dot(along)) if side else along.cross(Vector((0.3, 0.5, 0.8)))
            side.normalize()
            up = along.cross(side)
            t = i / max(len(way) - 1, 1)
            r = (thick + (thin - thick) * t) * (1 + knots * (math.sin(i * 0.9) * 0.3 + rng.uniform(-0.5, 0.5)))
            for k in range(sides):
                a = k / sides * math.tau
                verts.append(p + side * (r * math.cos(a)) + up * (r * math.sin(a)))
            if i:
                b = start + (i - 1) * sides
                faces += [(b + k, b + (k + 1) % sides, b + sides + (k + 1) % sides, b + sides + k) for k in range(sides)]
            if rng.random() < thorns * step:
                a = rng.uniform(0, math.tau)
                out = side * math.cos(a) + up * math.sin(a)
                self.thorn(p + out * r * 0.8, out, along, max(0.011, min(r * 1.1, 0.03)))
        faces.append(tuple(range(start, start + sides))[::-1])
        faces.append(tuple(range(len(verts) - sides, len(verts))))
        return way

    def thorn(self, at, out, along, long):
        verts, faces = self.wood
        n, wide = len(verts), long * 0.42
        cross = out.cross(along)
        for a, b in ((1, 0), (0, 0.5), (-1, 0), (0, -0.5)):
            verts.append(at + along * (a * wide) + cross * (b * wide))
        # It points back, the way that the thorns of a rose do.
        verts.append(at + out * long - along * long * 0.35)
        faces += [(n + k, n + (k + 1) % 4, n + 4) for k in range(4)]

    def leaflet(self, at, way, normal, long):
        verts, faces = self.leaves
        side = way.cross(normal).normalized()
        n, w = len(verts), long * 0.34
        rib = [(0, 0), (0.34, 0.06), (0.7, 0.05), (1.0, -0.06)]
        for a, h in rib:
            verts.append(at + way * (a * long) + normal * (h * long))
        for s in (1, -1):
            for a, b in ((0.28, 0.95), (0.68, 0.78)):
                verts.append(at + way * (a * long) + side * (s * b * w) + normal * (0.16 * long))
            l1, l2 = len(verts) - 2, len(verts) - 1
            faces += [(n, l1, n + 1), (n + 1, l1, l2, n + 2), (n + 2, l2, n + 3)]

    def spray(self, at, way, normal, long=0.05):
        """Five leaflets on one stalk, as a rose has them."""
        rng = self.rng
        way = (way + Vector([rng.uniform(-0.5, 0.5) for _ in range(3)])).normalized()
        normal = (normal + Vector([rng.uniform(-0.5, 0.5) for _ in range(3)]))
        normal = (normal - way * normal.dot(way)).normalized()
        side = way.cross(normal)
        long *= rng.uniform(0.7, 1.25)
        for a, s in ((0.5, 1), (0.5, -1), (1.15, 1), (1.15, -1), (1.55, 0)):
            self.leaflet(at + way * (a * long), (way * (0.55 if s else 1) + side * s).normalized(), normal, long * (1 if s else 1.15))
        self.cane([at, at + way * long * 0.8 + normal * long * 0.04, at + way * long * 1.55], 0.0012, 0.0008, sides=3, step=long)

    def hip(self, at, size=0.008):
        verts, faces = self.hips
        n, rings, sides = len(verts), 5, 7
        for j in range(rings):
            t = j / (rings - 1)
            r = size * math.sin(math.pi * (0.06 + 0.88 * t))
            verts += [at + Vector((r * math.cos(k / sides * math.tau), r * math.sin(k / sides * math.tau), size * 1.25 * (1 - 2 * t))) for k in range(sides)]
        for j in range(rings - 1):
            faces += [(n + j * sides + k, n + j * sides + (k + 1) % sides, n + (j + 1) * sides + (k + 1) % sides, n + (j + 1) * sides + k) for k in range(sides)]

    def finish(self, wood="old", leaves="november"):
        made = []
        for name, (verts, faces), mat in (("canes", self.wood, bark(wood)), ("leaves", self.leaves, foliage(leaves)), ("hips", self.hips, plain("hips", (0.5, 0.05, 0.02), 0.3, 0, 0.05))):
            if faces:
                made.append(mesh(name, verts, faces, mat, smooth=name != "leaves"))
        return made


def climb(growth, frame, at, heading, long, thick, depth=0, leaf=0.0, off=0.03, thorns=10, keep=None, bend=0.35, hips=0.0, lively=1.0):
    """A cane that climbs on a wall and puts out others. `heading` is in radians, and nought is straight up.

    `leaf` is how many sprays there are on each metre. `keep(u, z)` tells where it may go."""
    rng = growth.rng
    u, d, z = at
    way, points = heading, [at]
    steps = max(3, int(long / 0.12))
    shoots = []
    for i in range(steps):
        way += rng.uniform(-bend, bend)
        way += (heading * 0.6 - way) * 0.12
        u, z = u + math.sin(way) * 0.12, z + math.cos(way) * 0.12
        d = off + 0.022 * math.sin(i * 0.8 + heading * 3) + rng.uniform(-0.008, 0.016)
        if keep and not keep(u, z):
            break
        points.append((u, max(d, min(off, 0.008)), z))
        if depth < 3 and i > 1 and rng.random() < 0.34 * lively:
            shoots.append(((u, d, z), way + rng.choice((-1, 1)) * rng.uniform(0.5, 1.3), long * rng.uniform(0.3, 0.6) * (1 - 0.4 * i / steps), thick * rng.uniform(0.4, 0.62) * (1 - 0.5 * i / steps)))
    if len(points) < 3:
        return
    world = [frame.world(*p) for p in points]
    line = growth.cane(world, thick, max(thick * 0.35, 0.002), thorns, 9 if thick > 0.015 else 6, 0.03, 0.12)
    out = (frame.world(0, 1, 0) - frame.world(0, 0, 0)).normalized()
    for a, b in zip(line, line[1:]):
        if thick < 0.02 and rng.random() < leaf * (b - a).length:
            growth.spray(a, (b - a).normalized() + out * 0.5 + Vector((0, 0, -0.5)), out, 0.042)
        if hips and thick < 0.01 and rng.random() < hips * (b - a).length:
            growth.hip(a + out * rng.uniform(0.01, 0.04) + Vector((0, 0, -0.02)))
    for start, turn, more, r in shoots:
        climb(growth, frame, start, turn, more, max(r, 0.003), depth + 1, leaf, off + 0.012, thorns, keep, bend, hips, lively)
