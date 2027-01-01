"""The two who live down here: Hester, whose face is never seen, and the old dog, who is made by `art/study/hound.py`."""

import math
import random

import bpy
import furniture
from furniture import shawl_wool
from hound import dog
from kit import cloth, iron, place, plain
from mathutils import Matrix, Vector
from shapes import poker
from tools import FLOOR, RIGHT, lofted


def on_guard():
    """She has carried her chair to the back door. For once she sits with her face to the room, and nobody sees it."""
    x, y, _ = place("herChair")
    u, _, _ = place("backDoor")
    at = RIGHT.world(sum(u) / 2, 0.36, 0)
    turn = math.atan2(0.8, -0.6)
    before = set(bpy.data.objects)
    hester(-25)
    cx, cy = sum(x) / 2, sum(y) / 2
    gown, skin = bpy.data.materials["gown"], bpy.data.materials["skin"]
    for s in (-1, 1):
        FLOOR.rod("sleeve", (cx + s * 0.215, cy - 0.01, 0.84), (cx + s * 0.19, cy + 0.16, 0.66), 0.045, gown, 16)
        FLOOR.rod("sleeve", (cx + s * 0.19, cy + 0.15, 0.665), (cx + s * 0.13, cy + 0.28, 0.63), 0.036, gown, 16)
        FLOOR.cushion("hand", (cx + s * 0.105 - 0.034, cx + s * 0.105 + 0.034), (cy + 0.25, cy + 0.35), (0.6, 0.66), skin, puff=0.5)
    poker(FLOOR, (cx - 0.5, cy + 0.25, 0.6), (cx + 0.4, cy + 0.335, 0.655), iron())
    bpy.context.view_layer.update()
    move = Matrix.Translation((at[0], at[1], 0)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Translation((-cx, -cy, 0))
    for o in set(bpy.data.objects) - before:
        o.matrix_world = move @ o.matrix_world
    furniture.chair((at[0], at[1]), turn, "dark")
    dog((2.42, 4.42), (2.98, 3.53), False)


def hester(nod=-11):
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
    tilt = Matrix.Translation((cx, cy + 0.012, 1.14)) @ Matrix.Rotation(math.radians(nod), 4, "X") @ Matrix.Rotation(math.radians(4), 4, "Y")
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
    if nod < -20:
        # Only a chin under the cap.
        FLOOR.lathe("face", (0, 0.042, 0.005), [(0.001, 0.0), (0.03, 0.006), (0.052, 0.03), (0.064, 0.07), (0.066, 0.11), (0.05, 0.15), (0.001, 0.17)], skin, 32)
        FLOOR.lathe("nose", (0, 0.108, 0.052), [(0.001, 0.0), (0.011, 0.006), (0.009, 0.02), (0.004, 0.045), (0.001, 0.05)], skin, 14)
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - before:
        o.matrix_world = tilt @ o.matrix_world


