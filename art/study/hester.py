"""Hester, wherever she is in the house. She is built with her face towards +y, and nobody ever quite sees it."""

import math
import random

import bpy
from kit import Frame, cloth, plain
from mathutils import Matrix, Vector
from shapes import lofted

FLOOR = Frame()


def dress():
    return cloth("gown", (0.06, 0.055, 0.065), 130)


def bare():
    return plain("skin", (0.42, 0.27, 0.19), 0.6, 0, 0.1)


def shawl_wool():
    return cloth("shawl", (0.095, 0.036, 0.045), 90)


def coat_wool():
    return cloth("her-coat", (0.045, 0.05, 0.06), 150)


def ring(cx, cy, ax, ay, oy, z, fold=0.0, k=1.0, n=72):
    return [(cx + (ax + fold * math.sin(i / n * math.tau * 17 + 2 * math.sin(k * 3))) * math.cos(i / n * math.tau), cy + oy + (ay + fold * math.sin(i / n * math.tau * 17 + 1 + k)) * math.sin(i / n * math.tau), z + fold * 0.6 * math.cos(i / n * math.tau * 5 + k)) for i in range(n)]


def seated(at, nod=-11):
    """A white cap, and a shawl. The chair is made by somebody else."""
    cx, cy = at
    # The gown: waist, lap and hem.
    rows = ((0.15, 0.11, 0.0, 0.92), (0.155, 0.125, 0.0, 0.7), (0.2, 0.17, 0.03, 0.55), (0.215, 0.27, 0.13, 0.5, 0.004), (0.225, 0.2, 0.27, 0.42, 0.01), (0.25, 0.17, 0.31, 0.2, 0.016), (0.28, 0.18, 0.32, 0.012, 0.02))
    lofted("gown", [ring(cx, cy, *row) for row in rows], dress())
    shawl(cx, cy)
    head(cx, cy, nod)


def standing(at, nod=-11, wrapped=True, coat=False):
    """She is not tall. On the stairs at night one thinks that she is."""
    cx, cy = at
    rows = ((0.055, 0.05, 0.0, 1.42), (0.14, 0.085, 0.0, 1.36), (0.168, 0.105, 0.0, 1.25), (0.15, 0.11, 0.005, 1.1), (0.14, 0.108, 0.0, 0.97), (0.175, 0.15, 0.0, 0.84, 0.004), (0.205, 0.19, 0.0, 0.6, 0.011), (0.235, 0.22, 0.0, 0.3, 0.017), (0.262, 0.245, 0.0, 0.012, 0.021))
    lofted("gown", [ring(cx, cy, *row) for row in rows], dress())
    if coat:
        # Buttoned to the neck, and down to her knees.
        wool = coat_wool()
        rows = ((0.075, 0.07, 0.0, 1.45), (0.1, 0.085, 0.0, 1.41), (0.175, 0.115, 0.0, 1.35), (0.196, 0.13, 0.0, 1.22), (0.18, 0.135, 0.0, 1.05), (0.2, 0.165, 0.0, 0.85, 0.003), (0.235, 0.21, 0.0, 0.55, 0.008), (0.25, 0.225, 0.0, 0.42, 0.01))
        obj = lofted("her-coat", [ring(cx, cy, *row) for row in rows], wool, closed=False)
        obj.modifiers.new("solid", "SOLIDIFY").thickness = 0.01
        for z in (1.32, 1.2, 1.08, 0.96, 0.84, 0.7):
            FLOOR.lathe("button", (cx + 0.012, cy + 0.14 + 0.06 * max(0, 1.05 - z), z), [(0.011, 0), (0.011, 0.006), (0.001, 0.007)], plain("button", (0.02, 0.018, 0.016), 0.3), 14, "y")
    elif wrapped:
        shawl(cx, cy, 0.285)
    head(cx, cy, nod, 0.285)


def arm(points, mat=None, hand=None, r=0.045):
    """From the shoulder to the wrist, and a hand at the end of it. `hand`: how large a box it fills."""
    mat = mat or dress()
    thin = r
    for a, b in zip(points, points[1:]):
        FLOOR.rod("sleeve", a, b, thin, mat, 16)
        FLOOR.lathe("elbow", b, [(0.001, -thin * 0.98), (thin * 0.7, -thin * 0.7), (thin * 0.98, 0), (thin * 0.7, thin * 0.7), (0.001, thin * 0.98)], mat, 16)
        thin *= 0.86
    x, y, z = points[-1]
    w, d, h = hand or (0.035, 0.05, 0.032)
    FLOOR.cushion("hand", (x - w, x + w), (y - d, y + d), (z - h, z + h), bare(), puff=0.5)


def turned(before, pivot, angle, to):
    """Moves everything that has been made since `before`: round its own axis first, and then to where it belongs."""
    bpy.context.view_layer.update()
    move = Matrix.Translation(to) @ Matrix.Rotation(angle, 4, "Z") @ Matrix.Translation(-Vector(pivot))
    for o in set(bpy.data.objects) - before:
        o.matrix_world = move @ o.matrix_world


def shawl(cx, cy, up=0.0):
    """It lies over her shoulders and comes to a point behind."""
    wool = shawl_wool()
    rows = []
    for j, (ax, ay, z) in enumerate(((0.05, 0.05, 1.15), (0.075, 0.07, 1.125), (0.14, 0.095, 1.095), (0.19, 0.115, 1.055), (0.218, 0.13, 1.0), (0.232, 0.142, 0.93), (0.243, 0.152, 0.85), (0.25, 0.158, 0.78))):
        r = []
        for i in range(96):
            a = i / 96 * math.tau
            behind = max(0.0, -math.sin(a)) ** 3
            fold = 0.0085 * (j / 7) * math.sin(a * 15 + 1.3 * math.sin(j * 0.7)) + 0.004 * math.sin(a * 31 + j)
            r.append((cx + (ax + fold) * math.cos(a), cy + (ay + fold) * math.sin(a), z + up - 0.13 * behind * (j / 7) ** 1.5 - 0.012 * abs(math.cos(a)) * j / 7))
        rows.append(r)
    obj = lofted("her-shawl", rows, wool, closed=False)
    m = obj.modifiers.new("solid", "SOLIDIFY")
    m.thickness = 0.008
    rng = random.Random(6)
    for i in range(96):
        a = Vector(rows[-1][i])
        if math.sin(i / 96 * math.tau) < 0.2:
            FLOOR.rod("fringe", tuple(a), tuple(a + Vector((rng.uniform(-0.008, 0.008), rng.uniform(-0.006, 0.006), -0.04))), 0.002, wool, 4)


def head(cx, cy, nod, up=0.0):
    """Neck, hair and cap. Her head is bent a little, over a book or over somebody."""
    tilt = Matrix.Translation((cx, cy + 0.012, 1.14 + up)) @ Matrix.Rotation(math.radians(nod), 4, "X") @ Matrix.Rotation(math.radians(4), 4, "Y")
    before = set(bpy.data.objects)
    hair, linen = cloth("hair", (0.4, 0.385, 0.36), 60), cloth("cap", (0.72, 0.7, 0.63), 300)
    skin = bare()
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
    if nod < -20:
        # Only a chin under the cap.
        FLOOR.lathe("face", (0, 0.042, 0.005), [(0.001, 0.0), (0.03, 0.006), (0.052, 0.03), (0.064, 0.07), (0.066, 0.11), (0.05, 0.15), (0.001, 0.17)], skin, 32)
        FLOOR.lathe("nose", (0, 0.108, 0.052), [(0.001, 0.0), (0.011, 0.006), (0.009, 0.02), (0.004, 0.045), (0.001, 0.05)], skin, 14)
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - before:
        o.matrix_world = tilt @ o.matrix_world
