"""Hester's room, seen from her bed. It is warm, because the kitchen chimney goes up behind it."""

import math
import random

import borrow
import kit

kit.LAYOUT = borrow.LAYOUT  # Before anything is measured.

import bedroom
import bpy
import shell
import things
from furniture import rag_mat
from kit import Nodes, brass, cloth, glow, iron, material, pane, place, plain, plaster, rough, wood
from mathutils import Vector
from shapes import lofted, pen

BACK, RIGHT, LEFT, FLOOR = shell.BACK, shell.RIGHT, shell.LEFT, shell.FLOOR
TOP = borrow.LAYOUT["height"]
hole = bedroom.hole
WINDOW, DOOR, HEARTH = hole("window"), hole("door"), hole("hearth")
GRATE = (HEARTH[0] + 0.18, HEARTH[1] - 0.18, 0.0, 0.74)
shell.STROKES.setdefault("G", ["3.6,5 2.2,6 0.5,4.6 0.2,2 1.5,0.1 3.4,0.6 3.6,2.6 2.2,2.6"])
shell.STROKES.setdefault("D", ["0,0 0.1,6 2.4,5.4 3.6,3 2.4,0.5 0,0"])


@material
def sprigs():
    """The paper that she chose herself. A small blue flower, and no stripes."""
    n = Nodes("her-paper")
    split = n.node("ShaderNodeSeparateXYZ", {0: n.coord.outputs["Object"]})
    u, z = split.outputs[0], split.outputs[2]
    row = n.math("FLOOR", n.math("DIVIDE", z, 0.15))
    half = n.math("MULTIPLY", n.math("SUBTRACT", n.math("FRACT", n.math("MULTIPLY", row, 0.5)), 0.0), 1.0)
    a = n.math("MULTIPLY", n.math("SUBTRACT", n.math("FRACT", n.math("ADD", n.math("DIVIDE", u, 0.17), half)), 0.5), 0.17)
    b = n.math("MULTIPLY", n.math("SUBTRACT", n.math("FRACT", n.math("DIVIDE", z, 0.15)), 0.5), 0.15)
    far = n.math("SQRT", n.math("ADD", n.math("MULTIPLY", a, a), n.math("MULTIPLY", b, b)))
    petals = n.math("ADD", 0.0165, n.math("MULTIPLY", 0.0085, n.math("COSINE", n.math("MULTIPLY", n.math("ARCTAN2", a, b), 5.0))))
    p = n.geo.outputs["Position"]
    large, small, fine = n.noise(p, 0.8, 6, 0.62, 0.6), n.noise(p, 5, 8, 0.65), n.noise(p, 55, 5, 0.6)
    colour = n.ramp(large, (0.3, (0.25, 0.215, 0.14)), (0.7, (0.37, 0.325, 0.225)))
    colour = n.mix(n.math("MULTIPLY", n.value(n.math("SUBTRACT", petals, far), 0.0, 0.004), 0.75), colour, (0.075, 0.1, 0.15))
    colour = n.mix(n.value(n.math("SUBTRACT", 0.005, far), 0.0, 0.002), colour, (0.45, 0.3, 0.1))
    brown = n.value(n.math("ADD", split.outputs[2], n.math("MULTIPLY", large, 1.2)), 2.4, 3.6, 0, 0.6)
    colour = n.mix(brown, colour, (0.07, 0.05, 0.028))
    colour = n.mix(n.value(small, 0.6, 0.76, 0, 0.35), colour, (0.15, 0.115, 0.06))
    return n.finish(colour, 0.9, n.math("ADD", small, n.math("MULTIPLY", fine, 0.2)), 0.14, 0.005)


def trim():
    """Cream, and washed every spring."""
    return plain("her-paint", (0.42, 0.37, 0.265), 0.45, 0, 0.12)


def walls():
    paper, joints = sprigs(), plain("joints", (0.055, 0.052, 0.046), 1.0)
    grow = lambda o, s: (o[0] - s, o[1] + s, o[2] - s if o[2] > 0 else -0.2, o[3] + s)
    for frame, name, holes, long in ((BACK, "back", [WINDOW], 4.3), (RIGHT, "right", [DOOR], 4.4), (LEFT, "left", [GRATE], 4.4)):
        shell.wall(frame, name, holes, paper, (-0.1, long), (0, TOP))
        bedroom.solid(frame, joints, [grow(o, 0.05) for o in holes])
    for frame, pieces in ((BACK, ((0.0, 4.2),)), (RIGHT, ((0.0, DOOR[0] - 0.1), (DOOR[1] + 0.1, 4.3))), (LEFT, ((0.0, HEARTH[0] - 0.05), (HEARTH[1] + 0.05, 4.3)))):
        for a, b in pieces:
            frame.box("skirting", (a, b), (-0.01, 0.02), (0, 0.14), trim(), 0.007)
            frame.box("rail", (a, b), (-0.01, 0.014), (2.2, 2.25), trim(), 0.005)
    # What is never seen gives the light back.
    for x in (-5.3, 5.3):
        FLOOR.box("near-wall", (x - 0.1, x + 0.1), (-2.7, 1.5), (0, TOP), paper, 0)
    FLOOR.box("behind", (-5.4, 5.4), (-2.0, -1.8), (0, TOP), paper, 0)
    bedroom.boards("now", {})
    FLOOR.box("ceiling", (-6, 6), (-3, 5.0), (TOP, TOP + 0.06), plaster("now"), 0)
    for y in (0.2, 1.7, 3.2):
        FLOOR.box("beam", (-5.6, 5.6), (y, y + 0.18), (TOP - 0.14, TOP + 0.02), wood("dark", "x"), 0.014, rough=0.006)


# The window


def window(up):
    u0, u1, z0, z1 = WINDOW
    shell.reveal(BACK, "window", WINDOW, plaster("now"), 0.35)
    paint = trim()
    BACK.box("sill", (u0 - 0.06, u1 + 0.06), (-0.35, 0.06), (z0 - 0.045, z0 + 0.006), paint, 0.01)
    for a, b in ((u0 - 0.1, u0), (u1, u1 + 0.1)):
        BACK.box("casing", (a, b), (-0.02, 0.03), (z0 - 0.045, z1 + 0.1), paint, 0.008)
    BACK.box("casing-top", (u0 - 0.12, u1 + 0.12), (-0.02, 0.036), (z1, z1 + 0.11), paint, 0.01)
    middle = (z0 + z1) / 2
    for z, d in (((z0, middle + 0.02), -0.25), ((middle - 0.02, z1), -0.29)):
        bedroom.sash((u0, u1), z, d, paint, clear() if up else pane("night"))
    roller(u0 - 0.04, u1 + 0.04, z0 + 0.005, z1 + 0.05, up)
    # A little curtain of printed cotton, that never quite meets another.
    cotton = cloth("her-curtain", (0.3, 0.12, 0.085), 200)
    BACK.rod("curtain-rod", (u0 - 0.2, 0.085, z1 + 0.15), (u1 + 0.2, 0.085, z1 + 0.15), 0.009, brass(), 12)
    for side in (-1, 1):
        a = u0 - 0.19 if side < 0 else u1 + 0.19
        grid = []
        for j in range(24):
            t = j / 23
            # Tied back at a third of the way up.
            waist = 1 - 0.42 * math.exp(-(((t - 0.66) / 0.16) ** 2))
            wide = 0.23 * waist
            grid.append([(a - side * wide * k / 30, 0.085 + 0.018 * math.sin(k * 1.15 + 0.7 * math.sin(t * 3)) * waist, z1 + 0.15 - t * (z1 - z0 + 0.38)) for k in range(31)])
        BACK.sheet("curtain", grid, cotton, 0.003)
        BACK.rod("tie", (a, 0.05, 1.28), (a - side * 0.135, 0.11, 1.27), 0.011, cotton, 8)
    if up:
        yard()


def roller(u0, u1, bottom, top, up):
    linen = cloth("blind-linen", (0.5, 0.42, 0.27), 260)
    mid = (u0 + u1) / 2
    low = top - 0.06 if up else bottom
    BACK.rod("blind-roll", (u0, 0.045, top), (u1, 0.045, top), 0.032 if up else 0.019, linen, 20)
    for x in (u0 - 0.012, u1 + 0.012):
        BACK.box("blind-bracket", (x - 0.008, x + 0.008), (0.0, 0.07), (top - 0.03, top + 0.03), iron(), 0.003)
    grid = [[(u0 + 0.01 + (u1 - u0 - 0.02) * i / 30, 0.045 + 0.006 * math.sin(i * 0.5 + j * 0.2) * (j / 24) + 0.004 * rough((i * 0.3, j * 0.3, 2), 1.0), top + (low - top) * j / 24) for i in range(31)] for j in range(25)]
    BACK.sheet("blind", grid, linen, 0.0015)
    BACK.rod("blind-lath", (u0 + 0.01, 0.045, low), (u1 - 0.01, 0.045, low), 0.0085, wood("oak", "x"), 10)
    # It has just been let go of, and the cord swings.
    end = (mid + 0.11, 0.06, low - 0.24) if up else (mid, 0.055, low - 0.12)
    BACK.rod("blind-cord", (mid, 0.05, low), end, 0.0026, linen, 6)
    BACK.lathe("blind-acorn", (end[0], end[1], end[2] - 0.026), [(0.002, 0), (0.011, 0.008), (0.012, 0.018), (0.005, 0.028)], wood("oak"), 12)


def yard():
    """Grass, and light on it in the shape of a door. She has seen it, and has gone on with the cord."""
    rng = random.Random(44)
    u0, u1, z0, z1 = WINDOW
    BACK.box("night-sky", (-2, 6), (-9.1, -9.0), (-1, 6), glow("night-sky", (0.02, 0.03, 0.055), 1.0), 0).lightgroup = "still"
    BACK.box("night-lawn", (-1, 5), (-3.1, -3.05), (-1.5, 1.96), plain("night-grass", (0.01, 0.016, 0.008), 1.0, 0, 0.5), 0)
    hedge = plain("night-hedge", (0.004, 0.006, 0.005), 1.0)
    for i in range(14):
        x = 0.4 + i * 0.26
        BACK.cushion("hedge", (x, x + 0.42), (-3.2, -2.96), (1.78, 2.02 + 0.13 * abs(math.sin(i * 1.9))), hedge, puff=0.4, lumps=0.06)
    # x is measured from the corner of the room, as everything on this wall is.
    light = glow("yard-light", (1.0, 0.46, 0.12), 0.2)
    low, high = (2.16, 2.34, 0.72), (2.13, 2.52, 1.72)
    grid = [[(low[0] + (high[0] - low[0]) * t + (low[1] - low[0] + (high[1] - high[0] - low[1] + low[0]) * t) * k / 8 + 0.008 * rough((k, t * 30, 1), 1.0), -3.0, low[2] + (high[2] - low[2]) * t) for k in range(9)] for t in [j / 30 for j in range(31)]]
    e = BACK.sheet("yard-light", grid, light)
    e.lightgroup, e.visible_shadow = "still", False
    blade = plain("blade", (0.006, 0.009, 0.004), 1.0)
    for _ in range(1500):
        t = rng.random()
        x = rng.uniform(2.05, 2.62)
        z = 0.7 + t * 1.05
        high_ = 0.05 * (1.2 - t)
        BACK.rod("blade", (x, -2.97, z), (x + rng.uniform(-0.02, 0.02), -2.96, z + high_), 0.0026, blade, 3)


# What stands along the walls


def wardrobe():
    u, d, z = place("wardrobe")
    oak, side = wood("dark", "z"), wood("dark", "x")
    BACK.box("press", u, (d[0], d[1] - 0.02), (0.1, z[1] - 0.06), oak, 0.006)
    BACK.box("press-foot", (u[0] - 0.02, u[1] + 0.02), (d[0], d[1] + 0.01), (0.0, 0.13), side, 0.01)
    BACK.box("cornice", (u[0] - 0.03, u[1] + 0.03), (d[0], d[1] + 0.02), (z[1] - 0.08, z[1] - 0.03), side, 0.014)
    BACK.box("cornice", (u[0] - 0.05, u[1] + 0.05), (d[0], d[1] + 0.04), (z[1] - 0.035, z[1]), side, 0.012)
    mid = (u[0] + u[1]) / 2
    for a, b in ((u[0] + 0.02, mid - 0.003), (mid + 0.003, u[1] - 0.02)):
        BACK.box("press-door", (a, b), (d[1] - 0.025, d[1]), (0.16, z[1] - 0.1), oak, 0.005)
        for low, high in ((0.24, 0.86), (0.94, z[1] - 0.18)):
            shell.panel(BACK, "press-panel", (a + 0.06, b - 0.06), (low, high), d[1], oak)
    for x in (mid - 0.045, mid + 0.045):
        BACK.lathe("press-knob", (x, d[1], 1.0), [(0.006, 0), (0.006, -0.014), (0.016, -0.02), (0.017, -0.032), (0.001, -0.038)], brass(), 18, "y")
    # Her other hat.
    card = plain("hat-box", (0.085, 0.042, 0.03), 0.9, 0, 0.1)
    at = ((u[0] + u[1]) / 2 - 0.12, 0.24, z[1])
    BACK.lathe("hat-box", at, [(0.19, 0), (0.19, 0.15), (0.197, 0.15), (0.197, 0.2), (0.001, 0.204)], card, 40)
    BACK.rod("hat-string", (at[0] - 0.19, at[1] + 0.05, z[1] + 0.205), (at[0] + 0.19, at[1] + 0.05, z[1] + 0.205), 0.003, cloth("string", (0.4, 0.3, 0.17), 200), 6)


def china():
    return plain("her-china", (0.64, 0.62, 0.56), 0.18, 0, 0.04)


def blue():
    return plain("her-blue", (0.05, 0.09, 0.22), 0.25, 0, 0.05)


def washstand(ewer):
    u, d, z = place("washstand")
    paint, marble = trim(), plain("marble", (0.5, 0.49, 0.46), 0.22, 0, 0.14)
    top = z[1]
    for x in (u[0] + 0.03, u[1] - 0.03):
        for y in (d[0] + 0.04, d[1] - 0.03):
            BACK.lathe("stand-leg", (x, y, 0), [(0.016, 0), (0.02, 0.03), (0.017, 0.1), (0.024, 0.2), (0.019, 0.42), (0.026, 0.56), (0.026, 0.66)], paint, 16)
    BACK.box("stand-shelf", u, (d[0] + 0.02, d[1]), (0.17, 0.195), paint, 0.006)
    BACK.box("stand-frame", u, (d[0] + 0.01, d[1] - 0.01), (0.62, 0.75), paint, 0.006)
    BACK.lathe("stand-knob", ((u[0] + u[1]) / 2, d[1] - 0.01, 0.685), [(0.008, 0), (0.016, -0.012), (0.016, -0.022), (0.001, -0.028)], brass(), 16, "y")
    BACK.box("stand-top", (u[0] - 0.02, u[1] + 0.02), (d[0], d[1] + 0.015), (top - 0.03, top), marble, 0.007)
    BACK.box("stand-back", (u[0] - 0.02, u[1] + 0.02), (0.0, 0.02), (top, top + 0.2), marble, 0.007)
    white = china()
    at = (u[1] - 0.27, 0.26, top)
    BACK.lathe("bowl", at, [(0.07, 0), (0.075, 0.012), (0.06, 0.02), (0.13, 0.06), (0.168, 0.115), (0.19, 0.135), (0.186, 0.138), (0.16, 0.115), (0.12, 0.062), (0.001, 0.035)], white, 48)
    BACK.lathe("bowl-band", (at[0], at[1], top + 0.1), [(0.1615, 0), (0.1665, 0.006), (0.1615, 0.0062)], blue(), 48)
    BACK.cushion("soap", (u[0] + 0.03, u[0] + 0.1), (0.36, 0.41), (top + 0.008, top + 0.034), plain("soap", (0.5, 0.42, 0.2), 0.4, 0, 0.05), puff=0.4)
    if ewer:
        the_ewer(BACK, ((u[0] + 0.31), 0.25, top))
    # The towel hangs over the end of it, where one can reach it with wet hands.
    linen = cloth("towel", (0.56, 0.53, 0.45), 130)
    grid = [[(u[1] + 0.028 + 0.012 * math.sin(k * 0.7) * (0.3 + t), 0.1 + 0.3 * k / 20, top - 0.02 - 0.46 * t + 0.01 * math.sin(k * 0.5)) for k in range(21)] for t in [j / 16 for j in range(17)]]
    BACK.sheet("towel", grid, linen, 0.006)


def the_ewer(frame, at, size=1.0):
    """It holds a gallon."""
    x, y, z = at
    white = china()
    shape = [(0.055, 0), (0.07, 0.006), (0.06, 0.02), (0.085, 0.05), (0.122, 0.11), (0.128, 0.15), (0.105, 0.205), (0.068, 0.25), (0.056, 0.285), (0.064, 0.325), (0.078, 0.345), (0.074, 0.347), (0.052, 0.3), (0.001, 0.28)]
    body = frame.lathe("ewer", at, [(r * size, h * size) for r, h in shape], white, 48)
    for v in body.data.vertices:
        # A lip to pour from.
        if v.co.z > 0.3 * size and v.co.x < 0:
            lift = (v.co.z / size - 0.3) / 0.05 * max(0, -v.co.x / (0.08 * size)) ** 3
            v.co.x -= 0.03 * size * lift
            v.co.z += 0.018 * size * lift
    frame.lathe("ewer-band", (x, y, z + 0.16 * size), [(0.1275 * size, 0), (0.1295 * size, 0.005 * size), (0.1265 * size, 0.01 * size)], blue(), 48)
    frame.lathe("ewer-band", (x, y, z + 0.1 * size), [(0.1185 * size, 0), (0.1225 * size, 0.004 * size), (0.1235 * size, 0.008 * size)], blue(), 48)
    arc = [(x + size * (0.066 + 0.1 * math.sin(t) ** 0.8), y, z + size * (0.325 - 0.2 * (t / math.pi))) for t in [k / 16 * math.pi for k in range(17)]]
    rings = []
    for k, p in enumerate(arc):
        way = (Vector(arc[min(k + 1, 16)]) - Vector(arc[max(k - 1, 0)])).normalized()
        across, up = Vector((0, 1, 0)), way.cross(Vector((0, 1, 0)))
        rings.append([tuple(frame.world(*(Vector(p) + (across * 0.0125 * math.cos(a) + up * 0.0085 * math.sin(a)) * size))) for a in [i / 16 * math.tau for i in range(16)]])
    lofted("ewer-handle", rings, white)
    frame.lathe("ewer-water", (x, y, z + 0.298 * size), [(0.056 * size, 0), (0.001, 0.0002)], plain("water", (0.05, 0.055, 0.05), 0.03), 36)


def sampler():
    u, _, z = place("sampler")
    BACK.box("sampler-back", u, (0.004, 0.014), z, cloth("sampler-linen", (0.5, 0.45, 0.32), 120), 0)
    wide = 0.028
    gilt = wood("oak", "x")
    for a, b, c, e in ((u[0] - wide, u[1] + wide, z[1], z[1] + wide), (u[0] - wide, u[1] + wide, z[0] - wide, z[0]), (u[0] - wide, u[0], z[0], z[1]), (u[1], u[1] + wide, z[0], z[1])):
        BACK.box("sampler-frame", (a, b), (0.0, 0.026), (c, e), gilt, 0.006)
    red, green = plain("red-thread", (0.34, 0.025, 0.02), 0.9), plain("green-thread", (0.07, 0.11, 0.035), 0.9)
    mid = (u[0] + u[1]) / 2
    for i, line in enumerate(("THOU GOD", "SEEST ME")):
        pen(BACK, line, (mid, 0.0155, z[1] - 0.2 - 0.13 * i), 0.0094, red, shell.STROKES, 0.85, 1.5, 3.4, "CENTER", 0.05)
    # Strawberries, all the way round. She was nine, and it was a long winter.
    spots = [(u[0] + 0.035 + (u[1] - u[0] - 0.07) * i / 9, y) for i in range(10) for y in (z[0] + 0.035, z[1] - 0.035)] + [(x, z[0] + 0.035 + (z[1] - z[0] - 0.07) * i / 9) for i in range(1, 9) for x in (u[0] + 0.035, u[1] - 0.035)]
    for x, y in spots:
        BACK.lathe("berry", (x, 0.0145, y), [(0.012, 0), (0.008, -0.0025), (0.001, -0.003)], red, 10, "y").scale.z = 1.25
        BACK.box("berry-leaf", (x - 0.01, x + 0.01), (0.015, 0.018), (y + 0.012, y + 0.019), green, 0)


def door():
    """Four panels, and a good lock."""
    u0, u1, _, top = DOOR
    paint = trim()
    shell.door_frame(RIGHT, (u0, u1), top, paint, (-0.14, 0.03), 0.09)
    RIGHT.box("leaf", (u0 + 0.004, u1 - 0.004), (-0.05, -0.012), (0.012, top - 0.006), paint, 0.004)
    mid = (u0 + u1) / 2
    for a, b in ((u0 + 0.09, mid - 0.035), (mid + 0.035, u1 - 0.09)):
        for low, high in ((0.2, 0.86), (1.04, top - 0.12)):
            shell.panel(RIGHT, "leaf-panel", (a, b), (low, high), -0.012, paint)
    metal = iron()
    RIGHT.box("rim-lock", (u0 + 0.012, u0 + 0.14), (-0.012, 0.014), (0.88, 1.0), metal, 0.005)
    RIGHT.lathe("handle", (u0 + 0.105, 0.014, 0.965), [(0.008, 0), (0.009, -0.02), (0.022, -0.03), (0.026, -0.044), (0.016, -0.058), (0.001, -0.06)], brass(), 24, "y")
    RIGHT.box("keyhole", (u0 + 0.051, u0 + 0.057), (0.0135, 0.0148), (0.915, 0.94), plain("hole", (0.002, 0.002, 0.002), 1.0), 0)
    for y in (0.3, 1.6):
        RIGHT.box("hinge", (u1 - 0.012, u1 + 0.012), (-0.02, 0.008), (y, y + 0.1), metal, 0.003)


def peg():
    u, _, z = place("coat")
    mid = (u[0] + u[1]) / 2
    RIGHT.box("peg-rail", (u[0] - 0.05, u[1] + 0.05), (0.0, 0.022), (1.68, 1.77), trim(), 0.006)
    for x in (mid - 0.13, mid, mid + 0.13):
        RIGHT.rod("peg", (x, 0.02, 1.715), (x, 0.09, 1.745), 0.0095, wood("dark", "z"), 10)
    wool = coat()
    for side in (-1, 1):
        # The sleeves first. They hang a little behind.
        pts = [(mid + side * 0.1, 0.05, 1.6), (mid + side * 0.165, 0.055, 1.42), (mid + side * 0.185, 0.06, 1.2), (mid + side * 0.18, 0.075, 1.03)]
        for (a, b), r in zip(zip(pts, pts[1:]), (0.05, 0.046, 0.042)):
            RIGHT.rod("coat-sleeve", a, b, r, wool, 18)
            RIGHT.lathe("coat-elbow", b, [(0.001, -r * 0.98), (r * 0.7, -r * 0.7), (r * 0.98, 0), (r * 0.7, r * 0.7), (0.001, r * 0.98)], wool, 16)
    grid = []
    for j in range(40):
        t = j / 39
        row = []
        for i in range(41):
            s = i / 40 - 0.5
            wide = 0.05 + 0.24 * min(1, t / 0.13) ** 0.55 - 0.035 * math.exp(-(((t - 0.45) / 0.18) ** 2)) + 0.1 * max(0, t - 0.5)
            drop = 0.1 * (2 * abs(s)) ** 1.6 * max(0, 1 - t / 0.16)
            row.append((mid + s * wide, 0.035 + 0.12 * (1 - (2 * s) ** 2) * min(1, 0.3 + t * 3) + 0.011 * math.sin(s * 30 + 2 * math.sin(t * 2)) * max(0, t - 0.3) * 1.6, 1.745 - 1.0 * t - drop + 0.012 * math.cos(s * 9) * t))
        grid.append(row)
    RIGHT.sheet("her-coat", grid, wool, 0.009)
    # The front edge, a collar, and six buttons.
    RIGHT.beam("coat-edge", (mid + 0.012, 0.158, 1.56), (mid + 0.014, 0.166, 0.76), 0.008, 0.006, wool, 0.002)
    for side in (-1, 1):
        RIGHT.beam("coat-collar", (mid + side * 0.018, 0.09, 1.735), (mid + side * 0.05, 0.145, 1.6), 0.06, 0.012, wool, 0.005)
    for k in range(6):
        RIGHT.lathe("coat-button", (mid - 0.02, 0.166, 1.53 - 0.11 * k), [(0.011, 0), (0.011, -0.005), (0.001, -0.006)], plain("button", (0.02, 0.018, 0.016), 0.3), 14, "y")


def coat():
    from hester import coat_wool

    return coat_wool()


def fireplace(burning):
    bedroom.grate("now")
    mid = (GRATE[0] + GRATE[1]) / 2
    rng = random.Random(23)
    dead = plain("coal", (0.012, 0.011, 0.011), 0.6) if burning else plain("wet-coal", (0.008, 0.008, 0.009), 0.18)
    for i in range(70):
        s = rng.uniform(0.014, 0.034)
        x, d, y = rng.uniform(mid - 0.17, mid + 0.17), rng.uniform(-0.15, 0.0), 0.14 + rng.random() ** 1.5 * 0.13
        hot = burning and rng.random() < 0.66
        e = LEFT.box("coal", (x - s, x + s), (d - s, d + s), (y - s * 0.7, y + s * 0.7), things.ember() if hot else dead, s * 0.4, turn=(rng.uniform(0, 3), "Z", (x, d, 0)), rough=s * 0.3, seed=i)
        if hot:
            e.lightgroup = "fire"
    metal = iron()
    u = HEARTH
    for a, b in (((u[0] - 0.02, 0.46), (u[1] + 0.02, 0.46)), ((u[0] - 0.02, 0.46), (u[0] - 0.02, 0.1)), ((u[1] + 0.02, 0.46), (u[1] + 0.02, 0.1))):
        LEFT.beam("fender", (*a, 0.07), (*b, 0.07), 0.01, 0.1, metal, 0.003)
        LEFT.rod("fender-rail", (*a, 0.125), (*b, 0.125), 0.009, brass(), 10)
    # A basket for sticks. There are none in it.
    straw = plain("wicker", (0.3, 0.19, 0.08), 0.85, 0, 0.4)
    wicker(LEFT, (u[1] + 0.2, 0.25), 0.15, 0.15, 0.24, straw)
    # Two china dogs look at each other over the clock that he has given up mending.
    for x, way in ((u[0] + 0.28, 1), (u[1] - 0.12, -1)):
        china_dog((x, 0.07, 1.0), way)
    if not burning:
        pool = plain("spilt", (0.02, 0.017, 0.014), 0.06)
        LEFT.lathe("spilt", (mid, 0.24, 0.0185), [(0.2, 0), (0.001, 0.0006)], pool, 30).scale.y = 0.6


def china_dog(at, way):
    x, d, z = at
    white, rust_ = china(), plain("dog-spots", (0.28, 0.09, 0.03), 0.3)
    LEFT.cushion("china-dog", (x - 0.032, x + 0.032), (d - 0.022, d + 0.022), (z, z + 0.085), white, puff=0.5)
    LEFT.cushion("china-dog-head", (x - 0.022 + 0.008 * way, x + 0.022 + 0.008 * way), (d - 0.018, d + 0.02), (z + 0.072, z + 0.115), white, puff=0.5)
    LEFT.cushion("china-dog-nose", (x + way * 0.02 - 0.01, x + way * 0.036 + 0.01), (d - 0.008, d + 0.012), (z + 0.076, z + 0.096), white, puff=0.5)
    for s in (-1, 1):
        LEFT.cushion("china-dog-ear", (x - 0.012, x + 0.004), (d + s * 0.02 - 0.005, d + s * 0.02 + 0.005), (z + 0.07, z + 0.108), rust_, puff=0.4)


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


def her_basket(dog_in_it):
    """He has her second-best blanket."""
    x, y, _ = place("basket")
    at = ((x[0] + x[1]) / 2, (y[0] + y[1]) / 2)
    rx, ry = (x[1] - x[0]) / 2, (y[1] - y[0]) / 2
    wicker(FLOOR, at, rx, ry, 0.16, plain("wicker", (0.3, 0.19, 0.08), 0.85, 0, 0.4))
    wool = cloth("dog-blanket", (0.2, 0.075, 0.05), 90)
    grid = []
    for j in range(21):
        r = j / 20
        row = []
        for i in range(61):
            a = i / 60 * math.tau
            over = max(0, r - 0.86) / 0.14
            deep = 0.09 if dog_in_it else 0.085 - 0.03 * math.exp(-((r / 0.45) ** 2))
            fold = 0.014 * math.sin(a * 9 + r * 7) * r + 0.02 * rough((math.cos(a) * r * 4, math.sin(a) * r * 4, 3), 1.0)
            row.append((at[0] + rx * (r * 1.06 + 0.05 * over) * math.cos(a), at[1] + ry * (r * 1.06 + 0.09 * over) * math.sin(a), deep + fold + 0.1 * r**4 - 0.06 * over**2))
        grid.append(row)
    FLOOR.sheet("dog-blanket", grid, wool, 0.01)
    if dog_in_it:
        from hound import dog

        before = set(bpy.data.objects)
        dog((x[1] - 0.05, at[1] - 0.03), (x[0] + 0.12, at[1] + 0.02), False)
        for o in set(bpy.data.objects) - before:
            o.matrix_world.translation.z += 0.1


# Where he lies


@material
def patchwork():
    """Every dress that she has had, in squares of a hand's breadth."""
    n = Nodes("patchwork")
    split = n.node("ShaderNodeSeparateXYZ", {0: n.coord.outputs["Object"]})
    side = 0.088
    a, b = n.math("DIVIDE", split.outputs[0], side), n.math("DIVIDE", split.outputs[1], side)
    cell = n.node("ShaderNodeCombineXYZ", {0: n.math("FLOOR", a), 1: n.math("FLOOR", b), 2: 3.0}).outputs[0]
    pick = n.node("ShaderNodeTexWhiteNoise", {"Vector": cell}, noise_dimensions="3D").outputs[0]
    colour = n.ramp(pick, (0.0, (0.2, 0.035, 0.028)), (0.14, (0.27, 0.22, 0.14)), (0.3, (0.05, 0.055, 0.075)), (0.44, (0.22, 0.14, 0.05)), (0.58, (0.3, 0.255, 0.18)), (0.72, (0.075, 0.08, 0.04)), (0.86, (0.14, 0.05, 0.05)), (1.0, (0.1, 0.075, 0.06)))
    fa, fb = (n.math("ABSOLUTE", n.math("SUBTRACT", n.math("FRACT", v), 0.5)) for v in (a, b))
    seam = n.value(n.math("MAXIMUM", fa, fb), 0.455, 0.5)
    dots = n.math("MULTIPLY", n.math("SINE", n.math("MULTIPLY", split.outputs[0], 420)), n.math("SINE", n.math("MULTIPLY", split.outputs[1], 420)))
    colour = n.mix(n.math("MULTIPLY", n.value(dots, 0.35, 0.6), 0.25), colour, (0.55, 0.5, 0.4))
    colour = n.mix(n.math("MULTIPLY", seam, 0.55), colour, (0.03, 0.022, 0.018))
    return n.finish(colour, 0.95, n.math("SUBTRACT", 1.0, seam), 0.6, 0.006)


def bed():
    """Her own, with him in it. What can be seen of him are his knees."""
    x, y, z = place("bed")
    level = 0.6
    grid = []
    for j in range(64):
        t = j / 63
        py = y[0] + (y[1] - 0.05 - y[0]) * t
        row = []
        for i in range(60):
            s = i / 59
            px = x[0] - 0.05 + (x[1] - x[0] + 0.1) * s
            edge = min(s, 1 - s) * (x[1] - x[0])
            leg = sum(h * math.exp(-(((px - c - lean * (py - 0.4)) / 0.1) ** 2)) for c, h, lean in ((0.12, 0.085, 0.02), (0.4, 0.1, 0.05)))
            # The thighs rise to the knees, the shins fall away from them, and there are the feet.
            leg *= 0.32 + 0.9 * math.exp(-(((py - 0.3) / 0.24) ** 2)) + 0.75 * math.exp(-(((py - 0.86) / 0.07) ** 2))
            fall = 0.34 * max(0, 1 - edge / 0.07) ** 2
            foot = 0.1 * max(0, t - 0.93) / 0.07
            row.append((px, py, level + leg * min(1, edge / 0.15) - fall - foot + 0.014 * rough((px * 4, py * 4, 1), 1.0) + 0.005 * math.sin(px * 26 + 5 * math.sin(py * 4)) * min(1, edge / 0.1)))
        grid.append(row)
    FLOOR.sheet("quilt", grid, patchwork(), 0.02)
    FLOOR.box("mattress", (x[0] + 0.01, x[1] - 0.01), (y[0], y[1] - 0.06), (0.3, 0.55), cloth("ticking", (0.42, 0.39, 0.32), 200), 0.04)
    metal, knob = plain("bed-black", (0.02, 0.02, 0.022), 0.35, 0.3, 0.15), brass()
    at = y[1]
    for px in (x[0] - 0.02, x[1] + 0.02):
        FLOOR.rod("bed-post", (px, at, 0), (px, at, z[1]), 0.016, metal, 14)
        FLOOR.lathe("bed-knob", (px, at, z[1]), [(0.01, 0), (0.014, 0.006), (0.03, 0.028), (0.025, 0.05), (0.001, 0.062)], knob, 20)
        FLOOR.beam("bed-side", (px, y[0], 0.3), (px, at, 0.3), 0.012, 0.05, metal, 0.002)
    for h in (z[1] - 0.035, 0.34):
        FLOOR.rod("bed-rail", (x[0] - 0.02, at, h), (x[1] + 0.02, at, h), 0.011, metal, 10)
    for k in range(1, 8):
        px = x[0] - 0.02 + (x[1] - x[0] + 0.04) * k / 8
        FLOOR.rod("bed-bar", (px, at, 0.34), (px, at, z[1] - 0.035), 0.007, metal, 8)


def rug():
    FLOOR.sheet("rag-rug", [[(-2.0 + 1.35 * i / 24 + 0.01 * math.sin(j * 1.3), 1.85 + 0.95 * j / 20 + 0.008 * math.sin(i * 0.9), 0.008 + 0.003 * math.sin(i * 0.7) * math.sin(j * 0.6)) for i in range(25)] for j in range(21)], rag_mat(), 0.012)


# What lies on her table


@material
def clear():
    """Thin glass, with what light there is in the edges of it."""
    n = Nodes("clear-glass")
    mat = n.finish((0.9, 0.95, 0.93), 0.03)
    tree = mat.node_tree
    out = next(k for k in tree.nodes if k.type == "OUTPUT_MATERIAL")
    shine = tree.nodes.new("ShaderNodeBsdfGlossy")
    shine.inputs["Roughness"].default_value = 0.03
    through = tree.nodes.new("ShaderNodeBsdfTransparent")
    through.inputs[0].default_value = (0.93, 0.96, 0.95, 1)
    edge = tree.nodes.new("ShaderNodeLayerWeight")
    edge.inputs["Blend"].default_value = 0.35
    both = tree.nodes.new("ShaderNodeMixShader")
    tree.links.new(edge.outputs["Facing"], both.inputs[0])
    tree.links.new(through.outputs[0], both.inputs[1])
    tree.links.new(shine.outputs[0], both.inputs[2])
    tree.links.new(both.outputs[0], out.inputs[0])
    return mat


def middle(name):
    x, y, z = place(name)
    return sum(x) / 2, sum(y) / 2, z[0], z[1]


def glass():
    x, y, low, high = middle("glass")
    r, h = 0.036, high - low
    e = FLOOR.lathe("tumbler", (x, y, low), [(r * 0.82, 0), (r * 0.86, 0.004), (r, h), (r * 0.95, h), (r * 0.82, 0.012), (0.001, 0.01)], clear(), 40)
    w = FLOOR.lathe("water", (x, y, low + 0.011), [(r * 0.81, 0), (r * 0.9, h * 0.62), (0.001, h * 0.62)], clear(), 40)
    for o in (e, w):
        o.visible_shadow = False


def cup(over):
    x, y, low, _ = middle("cup")
    white = china()
    FLOOR.lathe("saucer", (x, y, low), [(0.032, 0), (0.05, 0.004), (0.074, 0.016), (0.072, 0.018), (0.048, 0.008), (0.001, 0.007)], white, 44)
    FLOOR.lathe("saucer-line", (x, y, low + 0.0148), [(0.066, -0.002), (0.0705, 0.0012), (0.066, 0.0004)], blue(), 44)
    shape = [(0.022, 0), (0.024, 0.005), (0.021, 0.009), (0.034, 0.028), (0.041, 0.056), (0.0445, 0.062), (0.0425, 0.062), (0.038, 0.054), (0.031, 0.029), (0.001, 0.014)]
    base = low + 0.008
    if over:
        shape = [(r, 0.062 - h) for r, h in shape]
    e = FLOOR.lathe("cup", (x, y, base), shape, white, 44)
    e.data.flip_normals() if over else None
    FLOOR.lathe("cup-line", (x, y, base + (0.007 if over else 0.049)), [(0.0402, 0), (0.0418 if not over else 0.0402, 0.004), (0.0395, 0.0045)], blue(), 44)
    turn = math.radians(205)
    arc = [(0.036 + 0.024 * math.sin(t), 0.05 - 0.034 * t / math.pi) for t in [k / 12 * math.pi for k in range(13)]]
    points = [(x + r * math.cos(turn), y + r * math.sin(turn), base + (0.062 - h if over else h)) for r, h in arc]
    for a, b in zip(points, points[1:]):
        FLOOR.rod("cup-ear", a, b, 0.0036, white, 10)


def waistcoat():
    """His, and folded as one folds what one means to mend. The pocket is on top."""
    x, y, low, _ = middle("waistcoat")
    wool = cloth("waistcoat", (0.075, 0.062, 0.042), 170)
    rx, ry = 0.115, 0.135
    for k in range(3):
        grid = []
        for j in range(25):
            b = j / 24 * 2 - 1
            row = []
            for i in range(25):
                a = i / 24 * 2 - 1
                round_ = (abs(a) ** 5 + abs(b) ** 5) ** 0.2
                down = max(0, max(abs(a), abs(b)) - 0.9) / 0.1
                row.append((x + rx * (a + 0.03 * math.sin(b * 5 + k)) * (1 - 0.03 * k), y + ry * (b + 0.02 * math.sin(a * 4 + k * 2)) * (1 - 0.03 * k), low + 0.006 + 0.0085 * k - 0.006 * down + 0.0035 * rough((a * 3, b * 3, k), 1.0) * (2 - round_)))
            grid.append(row)
        FLOOR.sheet("waistcoat", grid, wool, 0.005)
    top = low + 0.0285
    lining, dark = cloth("lining", (0.32, 0.26, 0.16), 200), plain("hole", (0.002, 0.002, 0.002), 1.0)
    for i in range(4):
        FLOOR.lathe("waistcoat-button", (x - 0.088, y - 0.09 + 0.06 * i, top - 0.001), [(0.0085, 0), (0.0085, 0.003), (0.006, 0.0045), (0.001, 0.004)], plain("horn", (0.02, 0.015, 0.012), 0.3), 18)
    # The welt of the pocket, and under it a hole that one can put three fingers through.
    FLOOR.beam("welt", (x - 0.03, y + 0.035, top + 0.001), (x + 0.075, y + 0.05, top + 0.001), 0.016, 0.004, wool, 0.0015)
    rng = random.Random(9)
    hole = []
    for k in range(44):
        a = k / 44 * math.tau
        r = 1 + 0.16 * math.sin(a * 3 + 1) + 0.1 * math.sin(a * 8) + rng.uniform(-0.05, 0.05)
        hole.append((x + 0.024 + 0.038 * r * math.cos(a), y - 0.022 + 0.027 * r * math.sin(a)))
    FLOOR.sheet("torn", [[(px, py, top + 0.003) for px, py in (*hole, hole[0])], [(x + 0.024, y - 0.022, top + 0.003)] * 45], dark, smooth=False)
    # A flap of it hangs by one side, with the lining outwards, and there are threads across.
    flap = [[(x + 0.05 + 0.03 * i / 8 + 0.004 * math.sin(j), y - 0.044 + 0.042 * j / 8 + 0.004 * math.sin(i * 2), top + 0.006 + 0.007 * math.sin(i / 8 * math.pi)) for i in range(9)] for j in range(9)]
    FLOOR.sheet("flap", flap, lining, 0.002)
    for k in range(0, 44, 2):
        px, py = hole[k]
        way = Vector((x + 0.024 - px, y - 0.022 - py, 0)) * rng.uniform(0.15, 0.55)
        FLOOR.rod("thread", (px, py, top + 0.0035), (px + way.x + rng.uniform(-0.004, 0.004), py + way.y, top + 0.005), 0.0006, wool, 4)


def sewing():
    """Something white of his. She has sewn the sleeve shut without noticing."""
    linen = cloth("his-shirt", (0.6, 0.57, 0.5), 220)
    grid = []
    for j in range(26):
        t = j / 25
        row = []
        for i in range(31):
            s = i / 30 - 0.5
            over = max(0, t - 0.45)
            row.append((s * (0.3 + 0.1 * t) + 0.01 * math.sin(t * 9 + s * 4), 0.13 + 0.26 * min(t, 0.62) / 0.62 + 0.03 * over, 0.655 - 0.42 * over**1.15 + 0.012 * math.sin(s * 30 + 3 * t) * (0.3 + t) - 0.06 * abs(s)))
        grid.append(row)
    return FLOOR.sheet("his-shirt", grid, linen, 0.003)


def dropped_sewing():
    """It lies on the seat as it fell when she stood up."""
    linen = cloth("his-shirt", (0.6, 0.57, 0.5), 220)
    grid = []
    for j in range(31):
        t = j / 30
        row = []
        for i in range(31):
            s = i / 30 - 0.5
            over = max(0, t - 0.6)
            row.append((s * (0.3 + 0.1 * t) + 0.02 * math.sin(t * 7), -0.1 + 0.34 * min(t, 0.66) / 0.66, 0.5 + 0.035 * rough((i * 0.22, j * 0.22, 4), 1.0) + 0.016 * math.sin(i * 0.9 + t * 5) - 0.62 * over**1.1))
        grid.append(row)
    return FLOOR.sheet("his-shirt", grid, linen, 0.003)


def coat_over_knees():
    """Her own, and not a blanket. She had meant to go, and then she had meant to sit down for a moment."""
    grid = []
    for j in range(36):
        t = j / 35
        row = []
        for i in range(41):
            s = i / 40 * 2 - 1
            # Over the lap, over the knees, and down to her shoes.
            if t < 0.45:
                k = t / 0.45
                y, z = 0.04 + 0.39 * k, 0.6 - 0.02 * k
            else:
                k = (t - 0.45) / 0.55
                y, z = 0.43 + 0.1 * math.sin(k * 1.5), 0.58 - 0.47 * k
            side = abs(s) ** 2.5
            row.append((0.33 * s * (1 + 0.1 * t), y - 0.06 * side, z - 0.17 * side * (1 - 0.6 * t) + 0.012 * math.sin(s * 15 + 3 * t) * (0.2 + t) + 0.01 * rough((s * 3, t * 4, 1), 1.0)))
        grid.append(row)
    FLOOR.sheet("coat-on-knees", grid, coat(), 0.011)


def folded_hands(at):
    """Ten fingers, laced, and the thumbs on top. Not a ring on any of them."""
    from hester import bare

    x, y, z = at
    skin = bare()
    for s in (-1, 1):
        FLOOR.cushion("hand", (x + s * 0.048 - 0.034, x + s * 0.048 + 0.034), (y - 0.046, y + 0.034), (z - 0.02, z + 0.022), skin, puff=0.5)
        for k in range(4):
            # Each finger goes over the back of the other hand.
            fy = y + 0.03 - 0.0185 * k - (0.009 if s > 0 else 0)
            points = [(x + s * 0.03, fy, z + 0.018), (x + s * 0.004, fy + 0.003, z + 0.033), (x - s * 0.024, fy + 0.002, z + 0.032), (x - s * 0.046, fy - 0.002, z + 0.022)]
            for a, b in zip(points, points[1:]):
                FLOOR.rod("finger", a, b, 0.0082, skin, 12)
                FLOOR.lathe("knuckle", b, [(0.001, -0.0084), (0.006, -0.006), (0.0086, 0), (0.006, 0.006), (0.001, 0.0084)], skin, 12)
        points = [(x + s * 0.034, y - 0.035, z + 0.02), (x + s * 0.012, y - 0.052, z + 0.03), (x - s * 0.014, y - 0.05 + 0.004 * s, z + 0.033 + 0.004 * s)]
        for a, b in zip(points, points[1:]):
            FLOOR.rod("thumb", a, b, 0.0094, skin, 12)
            FLOOR.lathe("knuckle", b, [(0.001, -0.0096), (0.007, -0.007), (0.0098, 0), (0.007, 0.007), (0.001, 0.0096)], skin, 12)
    white = cloth("cuff", (0.6, 0.58, 0.52), 260)
    for s in (-1, 1):
        FLOOR.rod("cuff", (x + s * 0.083, y - 0.068, z + 0.006), (x + s * 0.066, y - 0.036, z + 0.003), 0.036, white, 24)
