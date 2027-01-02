"""Shapes, pens and broken things for the rooms that came after the study. Import it after the layout has been set."""

import math
import random

import shell
from kit import Frame, iron, mesh, plain, rough
from mathutils import Matrix, Vector


def moved(frame, matrix):
    """The same wall somewhere else, or leaning."""
    other = Frame(frame.wall)
    other.matrix = matrix
    return other


def leaning(frame, u, d, angle, side=0.0):
    """Something that leans back against a wall. Its foot stands at (u, d)."""
    foot = frame.local(u, d, 0)
    turn = Matrix.Translation(foot) @ Matrix.Rotation(side, 4, "Y") @ Matrix.Rotation(-angle, 4, "X")
    return moved(frame, frame.matrix @ turn @ Matrix.Translation(-frame.local(u, 0, 0)))


# Writing

# Hester's hand: upright, round and plain. The height of a small letter is 4.
HAND = {
    "a": ["3,3.3 2.2,4 1,3.8 0.2,2.6 0.3,1 1.2,0.1 2.2,0.5 3,1.9", "3,4 3,0.8 3.5,0.1"],
    "b": ["0,6.6 0,0", "0,2.5 1.2,3.9 2.4,3.7 3,2.4 2.7,0.8 1.5,0 0,0.7"],
    "c": ["2.9,3.2 2,4 0.8,3.6 0.2,2.3 0.5,0.7 1.6,0 2.9,0.6"],
    "d": ["3,6.6 3,0", "3,2.9 1.9,4 0.7,3.5 0.2,2 0.8,0.4 1.9,0.1 3,1.1"],
    "e": ["0.3,2 2.9,2.3 2.5,3.6 1.5,4 0.5,3.2 0.2,1.8 0.7,0.4 1.8,0 2.9,0.7"],
    "f": ["2.6,6 1.8,6.6 1,6 0.9,4.5 0.9,0", "0,3.7 2.2,3.9"],
    "g": ["3,3.2 2,4 0.8,3.5 0.2,2.1 0.8,0.6 2,0.4 3,1.6", "3,4 3,-1.1 2.2,-2.2 0.6,-1.8"],
    "h": ["0,6.6 0,0", "0,2.4 1.2,3.9 2.3,3.7 2.8,2.6 2.8,0"],
    "i": ["0.4,4 0.4,0", "0.35,5.6 0.55,5.4"],
    "k": ["0,6.6 0,0", "2.6,4 0,1.6", "0.9,2.4 2.8,0"],
    "l": ["0.3,6.6 0.3,0.5 0.9,0"],
    "m": ["0,4 0,0", "0,2.6 1.1,4 2,3.3 2,0", "2,2.6 3.1,4 4,3.3 4,0"],
    "n": ["0,4 0,0", "0,2.5 1.3,4 2.5,3.6 2.8,2.4 2.8,0"],
    "o": ["1.6,4 0.6,3.4 0.2,2 0.7,0.5 1.7,0 2.7,0.7 3,2.2 2.5,3.6 1.4,4"],
    "p": ["0,4 0,-2.3", "0,2.7 1.2,4 2.4,3.6 3,2.2 2.5,0.6 1.4,0 0,0.9"],
    "r": ["0,4 0,0", "0,2.3 1,3.7 2.2,3.9"],
    "s": ["2.6,3.4 1.6,4 0.6,3.4 0.8,2.5 2.3,1.7 2.6,0.8 1.6,0 0.2,0.4"],
    "t": ["1,5.8 1,0.7 1.7,0 2.5,0.4", "0,3.8 2.3,4"],
    "u": ["0,4 0.1,1.2 1,0 2.1,0.4 2.8,1.7", "2.8,4 2.8,0"],
    "v": ["0,4 1.4,0 2.7,4"], "w": ["0,4 1,0 2.1,3.5 3.1,0 4.2,4"], "y": ["0,4 1.5,0.3", "2.9,4 1.3,-0.5 0.2,-2.3"],
    "H": ["0,6.4 0,0", "3.5,6.4 3.5,0", "0,3.2 3.5,3.4"], "I": ["0.4,6.4 0.4,0"], "N": ["0,0 0,6.4 3.6,0 3.6,6.4"],
    "S": ["3.3,5.6 2.2,6.4 0.7,5.8 0.6,4.3 2.9,2.6 3.2,1 1.9,0 0.1,0.7"], "T": ["1.9,6.4 1.9,0", "0,6.4 3.9,6.5"],
    "W": ["0,6.4 1.3,0 2.7,5 4,0 5.4,6.4"],
    "0": ["1.6,6 0.4,4.6 0.3,1.8 1.5,0 2.8,1.4 2.9,4.4 1.7,6"], "1": ["0,4.6 1.2,6 1.2,0"], "2": ["0.2,4.8 1.4,6 2.8,5 2.5,3.4 0,0 3,0.1"],
    "3": ["0.3,5.7 1.8,6 2.6,4.8 1.2,3.3 2.8,2.2 2.4,0.5 1,0 0,0.6"], "4": ["2.2,0 2.2,6 0,2 3.1,2"], "5": ["2.8,6 0.6,5.9 0.4,3.4 2,3.7 2.9,2 2,0.2 0.2,0.4"],
    "6": ["2.5,5.9 0.8,4 0.3,1.6 1.4,0 2.8,1.2 2.2,2.9 0.5,2.2"], "7": ["0,5.9 3,6 1.2,0"], "8": ["1.5,3.2 0.4,4.6 1.5,6 2.7,4.7 1.5,3.2 0.2,1.5 1.5,0 2.9,1.5 1.5,3.2"],
    "9": ["2.8,4.2 1.6,3.1 0.4,4.3 1.4,6 2.7,5.4 2.8,4 2.2,0"], ".": ["0.2,0.1 0.45,0"], "?": ["0.2,5 1.4,6.4 2.8,5.2 1.4,3.2 1.4,1.8", "1.35,0.2 1.5,0"],
}
# More of the builders' letters, on the study's grid of 4 by 6.
shell.STROKES.update({
    "F": ["0,0 0.1,6", "0,6 3.6,6", "0,3.2 2.6,3.2"], "L": ["0.1,6 0,0 3.4,0.1"], "M": ["0,0 0.2,6 2,2.4 3.8,6 4,0"], "U": ["0,6 0.2,1.2 2,0 3.7,1.2 3.8,6"],
    "K": ["0,0 0.1,6", "3.6,6 0.1,2.6", "1.2,3.6 3.8,0"], "C": ["3.7,5 2.2,6 0.5,4.6 0.2,2 1.5,0.1 3.7,0.8"], "Y": ["0,6 2,3", "4,6 2,3 1.9,0"],
    "B": ["0,0 0.1,6 2.6,5.6 2.8,3.9 0.1,3.2 3.2,2.6 3.2,0.6 0,0"], ".": ["0.5,0 0.8,0.3"], ",": ["0.8,0.4 0.3,-0.9"], "X": ["0,0 4,6", "0,6 4,0"],
})


def flat(obj):
    """Writing lies in the wall, not in front of it: it throws no shadow."""
    obj.visible_shadow = obj.visible_diffuse = obj.visible_glossy = False
    return obj


def pen(frame, text, at, unit, mat, letters=HAND, wide=0.32, gap=1.25, space=2.6, align="LEFT", shake=0.09, up=(0, 0, 1), seed=0):
    """Writes with strokes, all in one mesh. `at` is where the first line begins. `up` lets it lie on a table."""
    rng = random.Random(f"{text}{seed}")
    size = lambda c: max((float(p.split(",")[0]) for s in letters[c] for p in s.split()), default=0) if c in letters else space - gap
    width = sum(size(c) + gap for c in text)
    x = {"LEFT": 0, "CENTER": -width / 2}[align]
    verts, faces = [], []
    for c in text:
        rise, lean = rng.uniform(-0.25, 0.25), rng.uniform(-0.03, 0.07)
        for stroke in letters.get(c, []):
            points = [tuple(float(v) for v in p.split(",")) for p in stroke.split()]
            curve = []
            for i in range(len(points) - 1):
                # A curve through the points, as a hand would draw it.
                p0, p1, p2, p3 = points[max(i - 1, 0)], points[i], points[i + 1], points[min(i + 2, len(points) - 1)]
                steps = max(2, int(math.dist(p1, p2) * 1.6))
                for k in range(steps):
                    t = k / steps
                    curve.append(tuple(0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t**3) for a in (0, 1)))
            curve.append(points[-1])
            line = [(x + px + py * lean + rng.uniform(-shake, shake), py + rise + rng.uniform(-shake, shake)) for px, py in curve]
            press = rng.uniform(0.8, 1.15)
            for a, b in zip(line, line[1:]):
                long = math.dist(a, b)
                if long < 1e-4:
                    continue
                w = wide * press * rng.uniform(0.85, 1.1) / 2
                nx, ny = -(b[1] - a[1]) / long * w, (b[0] - a[0]) / long * w
                ex, ey = (b[0] - a[0]) / long * w * 0.7, (b[1] - a[1]) / long * w * 0.7
                n = len(verts)
                for qx, qy in ((a[0] + nx - ex, a[1] + ny - ey), (a[0] - nx - ex, a[1] - ny - ey), (b[0] - nx + ex, b[1] - ny + ey), (b[0] + nx + ex, b[1] + ny + ey)):
                    verts.append(frame.local(at[0] + qx * unit, at[1] + qy * unit * up[1], at[2] + qy * unit * up[2]))
                faces.append((n, n + 1, n + 2, n + 3))
        x += size(c) + gap
    return flat(mesh("writing", verts, faces, mat, frame.matrix))


# Shapes


def coat(frame, name, u, z, mat, keep, thick=0.012, step=0.01):
    """A skin of wash on a wall: it is there wherever `keep(u, z)` is above nought. Its edge is round, not stepped."""
    nu, nz = round((u[1] - u[0]) / step), round((z[1] - z[0]) / step)
    at = lambda i, j: (u[0] + (u[1] - u[0]) * i / nu, z[0] + (z[1] - z[0]) * j / nz)
    value = [[keep(*at(i, j)) for i in range(nu + 1)] for j in range(nz + 1)]
    verts, faces, known = [], [], {}

    def vertex(key, a, b):
        if key not in known:
            known[key] = len(verts)
            # It follows the wall, which is never quite flat (the same waves as in `shell.wall`).
            wave = rough((a * 1.3, b * 1.3, len(frame.wall)), 0.0112) + rough((a * 5, b * 5, 3), 0.0035)
            verts.append(frame.local(a, wave + 0.001 + thick / 2, b))
        return known[key]

    def edge(p, q):
        """Where the edge of the wash crosses the line between two corners of the grid."""
        p, q = sorted((p, q))
        a, b = value[p[1]][p[0]], value[q[1]][q[0]]
        t = a / (a - b)
        (x0, y0), (x1, y1) = at(*p), at(*q)
        return vertex((p, q), x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)

    for j in range(nz):
        for i in range(nu):
            ring = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            face = []
            for k, p in enumerate(ring):
                q = ring[(k + 1) % 4]
                inside, after = value[p[1]][p[0]] > 0, value[q[1]][q[0]] > 0
                if inside:
                    face.append(vertex(p, *at(*p)))
                if inside != after:
                    face.append(edge(p, q))
            if len(face) > 2:
                faces.append(tuple(face))
    obj = mesh(name, verts, faces, mat, frame.matrix, smooth=True)
    m = obj.modifiers.new("thick", "SOLIDIFY")
    m.thickness, m.offset = thick, 0
    return obj


def ring(frame, inner, outer, mat, matrix, sides=44):
    """A flat band, such as the painted border of a plate. `inner` and `outer` are (radius, height)."""
    verts = [(r * math.cos(k / sides * math.tau), r * math.sin(k / sides * math.tau), h) for r, h in (inner, outer) for k in range(sides)]
    faces = [(k, (k + 1) % sides, sides + (k + 1) % sides, sides + k) for k in range(sides)]
    return mesh("band", verts, faces, mat, matrix, smooth=True)


def lofted(name, rings, mat, smooth=True, closed=True):
    """A skin over rings of points in the world, for clothes and sacks."""
    verts = [Vector(p) for ring in rings for p in ring]
    n = len(rings[0])
    faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)]
    if closed:
        faces += [tuple(range(n))[::-1], tuple(range((len(rings) - 1) * n, len(rings) * n))]
    return mesh(name, verts, faces, mat, smooth=smooth)


def nails(frame, name, spots, radius, mat, sides=8):
    """Many round nail heads as one mesh. `spots` are (u, d, z)."""
    verts, faces = [], []
    for u, d, z in spots:
        n = len(verts)
        for r, out in ((1.0, 0.0), (0.85, 0.45), (0.35, 0.75)):
            for i in range(sides):
                a = i / sides * math.tau
                verts.append(frame.local(u + radius * r * math.cos(a), d + radius * out, z + radius * r * math.sin(a)))
        for j in range(2):
            for i in range(sides):
                k = (i + 1) % sides
                faces.append((n + j * sides + i, n + j * sides + k, n + (j + 1) * sides + k, n + (j + 1) * sides + i))
        faces.append(tuple(n + 2 * sides + i for i in range(sides)))
    return mesh(name, verts, faces, mat, frame.matrix, smooth=True)


def shards(frame, name, u, d, z, count, size, mat, seed, thick=0.004):
    """Broken pieces of something flat."""
    rng = random.Random(seed)
    for _ in range(count):
        x, y, s, turn = rng.uniform(*u), rng.uniform(*d), size * rng.uniform(0.4, 1.3), rng.uniform(0, 6)
        corners = sorted(rng.uniform(0, math.tau) for _ in range(rng.randint(3, 5)))
        ring = [(x + s * math.cos(a + turn), y + s * math.sin(a + turn), z + rng.uniform(0, 0.35) * s) for a in corners]
        verts = [frame.local(*p) for p in ring] + [frame.local(p[0], p[1], p[2] + thick) for p in ring]
        n = len(ring)
        faces = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        mesh(name, verts, faces, mat, frame.matrix)


def bell(frame, at, size=1.0, turn=0.0, tarnish=False):
    """A servants' bell: a brass mouth on a coiled spring. `at` is where the spring is screwed to something."""
    metal = plain("green-bell", (0.12, 0.23, 0.17), 0.9, 0.0, 0.4) if tarnish else plain("bell-brass", (0.6, 0.4, 0.13), 0.24, 0.95, 0.12)
    steel = iron() if tarnish else plain("spring", (0.14, 0.135, 0.13), 0.35, 0.9, 0.1)
    u, d, z = at
    spot = lambda a, b, c: (u + a * size, d + b * size, z + c * size)
    # The spring is a strip that has been wound up like a watch and let out again at the end.
    last = None
    for i in range(70):
        t = i / 69
        a, r = math.pi * 0.5 + t * math.tau * 1.6, 0.045 - 0.031 * (1 - t)
        p = spot(r * math.cos(a) + turn * t * 0.02, 0.035, r * math.sin(a))
        if last:
            frame.beam("bell-spring", last, p, 0.012 * size, 0.0028 * size, steel, 0)
        last = p
    neck = (last[0] + 0.01 * size, last[1], last[2] - 0.05 * size)
    frame.beam("bell-strap", last, neck, 0.012 * size, 0.003 * size, steel, 0)
    frame.lathe("bell", neck, [(0.005 * size, 0), (0.014 * size, -0.004 * size), (0.032 * size, -0.018 * size), (0.039 * size, -0.044 * size), (0.047 * size, -0.066 * size), (0.06 * size, -0.08 * size), (0.0575 * size, -0.0815 * size), (0.043 * size, -0.066 * size), (0.03 * size, -0.03 * size), (0.001, -0.02 * size)], metal, 36)
    frame.rod("clapper", (neck[0], neck[1], neck[2] - 0.02 * size), (neck[0] + 0.01 * size, neck[1], neck[2] - 0.088 * size), 0.003 * size, steel, 6)
    frame.lathe("clapper-ball", (neck[0] + 0.01 * size, neck[1], neck[2] - 0.092 * size), [(0.001, -0.009 * size), (0.009 * size, 0), (0.001, 0.009 * size)], steel, 14)


def poker(frame, a, b, metal):
    """A long iron with a hook near the point and a ring to hang it by."""
    a, b = Vector(a), Vector(b)
    way = (b - a).normalized()
    frame.rod("poker", tuple(a), tuple(b), 0.0085, metal, 10)
    side = Vector((-way.y, way.x, 0))
    hook = a + way * 0.05
    frame.rod("poker-hook", tuple(hook), tuple(hook + side * 0.05 + way * 0.02), 0.007, metal, 8)
    last = None
    for i in range(17):
        t = i / 16 * math.tau
        p = b + way * 0.025 * (1 - math.cos(t)) + side * 0.025 * math.sin(t)
        if last:
            frame.rod("poker-ring", tuple(last), tuple(p), 0.0055, metal, 7)
        last = p


def wicker(frame, at, rx, ry, high, straw, foot=0.0):
    """Rows of cane that go in and out between stakes."""
    count = max(8, int(high / 0.02))
    for j in range(count):
        t = j / (count - 1)
        k = 1 + 0.1 * t
        ring = []
        for i in range(61):
            a = i / 60 * math.tau
            q = k * (1 + 0.022 * math.sin(15 * a + (j % 2) * math.pi))
            ring.append((at[0] + rx * q * math.cos(a), at[1] + ry * q * math.sin(a), foot + 0.012 + high * t))
        for a, b in zip(ring, ring[1:]):
            frame.rod("wicker", a, b, 0.0105, straw, 6)
    frame.lathe("wicker-floor", (at[0], at[1], foot + 0.01), [(1.0, 0), (0.001, 0.002)], straw, 40).scale = (rx, ry, 1)
