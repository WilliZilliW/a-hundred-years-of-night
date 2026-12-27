"""Materials, frames and pens that only the kitchen needs."""

import contextlib
import math
import random

import borrow
import kit

kit.LAYOUT = borrow.LAYOUT  # Before anything is measured.

import shell
from kit import Frame, Nodes, Style, material, mesh, plain, rough
from mathutils import Matrix, Vector

BACK, RIGHT, LEFT, FLOOR = shell.BACK, shell.RIGHT, shell.LEFT, shell.FLOOR
LARDER = Frame("larder")


def moved(frame, matrix):
    """The same wall somewhere else, or leaning."""
    other = Frame(frame.wall)
    other.matrix = matrix
    return other


# The buttery as it is seen through its doorway from the kitchen.
BEHIND = moved(LARDER, Matrix.Translation((-2.95, 7.5, 0)))


def leaning(frame, u, d, angle, side=0.0):
    """Something that leans back against a wall. Its foot stands at (u, d)."""
    foot = frame.local(u, d, 0)
    turn = Matrix.Translation(foot) @ Matrix.Rotation(side, 4, "Y") @ Matrix.Rotation(-angle, 4, "X")
    return moved(frame, frame.matrix @ turn @ Matrix.Translation(-frame.local(u, 0, 0)))


class Raised(Frame):
    """A surface that lies a little in front of its wall."""

    def __init__(self, wall, out):
        super().__init__(wall)
        self.out = out

    def local(self, u, d, z):
        return super().local(u, d + self.out, z)


@contextlib.contextmanager
def untouched():
    """What is made in here has no dust on it and has not lost its colour, whatever the time is."""
    dust, grey, cache = Style.dust, Style.grey, dict(kit._cache)
    Style.dust = Style.grey = 0.0
    kit._cache.clear()
    try:
        yield
    finally:
        Style.dust, Style.grey = dust, grey
        kit._cache.clear()
        kit._cache.update(cache)


@material
def limewash(kind="old"):
    """`old`: smoked and rubbed by eleven years of cooking. `thick`: coat upon coat, as white as a sheet."""
    n = Nodes(f"limewash-{kind}")
    p = n.geo.outputs["Position"]
    large, small, fine = n.noise(p, 0.9, 6, 0.62, 0.6), n.noise(p, 5, 8, 0.65), n.noise(p, 45, 5, 0.6)
    z = n.node("ShaderNodeSeparateXYZ", {0: p}).outputs[2]
    if kind == "old":
        colour = n.ramp(large, (0.28, (0.17, 0.14, 0.085)), (0.5, (0.27, 0.225, 0.14)), (0.74, (0.36, 0.31, 0.2)))
        smoke = n.value(n.math("ADD", z, n.math("MULTIPLY", large, 1.4)), 2.2, 3.6, 0, 0.82)
        colour = n.mix(smoke, colour, (0.05, 0.036, 0.02))
        rubbed = n.math("SUBTRACT", 1.0, n.value(n.math("ADD", z, n.math("MULTIPLY", small, 0.7)), 0.45, 1.0))
        colour = n.mix(n.math("MULTIPLY", rubbed, 0.6), colour, (0.075, 0.056, 0.034))
        colour = n.mix(n.value(small, 0.57, 0.72, 0, 0.5), colour, (0.12, 0.092, 0.052))
        height = n.math("ADD", n.math("MULTIPLY", small, 0.8), n.math("MULTIPLY", fine, 0.25))
        return n.finish(colour, 0.93, height, 0.35, 0.012)
    # The brush went up and down, and then across.
    down = n.node("ShaderNodeVectorMath", {0: p, 1: (26, 26, 2.2)}, operation="MULTIPLY").outputs[0]
    across = n.node("ShaderNodeVectorMath", {0: p, 1: (2.0, 2.0, 24)}, operation="MULTIPLY").outputs[0]
    brush = n.math("ADD", n.math("MULTIPLY", n.noise(down, 1, 5, 0.6), 0.6), n.math("MULTIPLY", n.noise(across, 1, 5, 0.6), 0.4))
    white = {"thick": ((0.6, 0.57, 0.49), (0.8, 0.78, 0.7)), "thin": ((0.36, 0.32, 0.24), (0.55, 0.51, 0.41)), "flake": ((0.42, 0.42, 0.4), (0.66, 0.66, 0.63))}[kind]
    colour = n.ramp(n.math("ADD", n.math("MULTIPLY", brush, 0.6), n.math("MULTIPLY", large, 0.4)), (0.35, white[0]), (0.62, white[1]))
    return n.finish(colour, 0.95, n.math("ADD", brush, n.math("MULTIPLY", fine, 0.1)), 0.55, 0.012)


def copper():
    return plain("copper", (0.6, 0.23, 0.09), 0.3, 0.95, 0.25) if Style.dust == 0 else plain("old-copper", (0.16, 0.24, 0.19), 0.9, 0, 0.4)


def china():
    return plain("china", (0.6, 0.59, 0.54), 0.22, 0, 0.05)


def lead():
    return plain("new-lead", (0.62, 0.65, 0.7), 0.34, 0.85, 0.08) if Style.dust == 0 else plain("dull-lead", (0.24, 0.25, 0.26), 0.75, 0.3, 0.25)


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
