"""What is built into the kitchen: hearth, doors, steps, dresser, windows, and the wall that is written on."""

import math
import random

import bpy
import shell
import things
from kit import Style, brass, cloth, glow, iron, lamp, pane, place, plain, plaster, rough, rusty, stone, wood
from borrow import ROOT
from mathutils import Matrix, Vector
from shapes import bell, poker
from tools import BACK, FLOOR, LEFT, RIGHT, china, coat, copper, flat, leaning, limewash, lofted, nails, pen, ring, shards, untouched

TIMBER = {"before": "oak", "now": "dark", "later": "rotten"}
O = {n: (*place(n)[0], *place(n)[2]) for n in ("butteryDoor", "hearth", "backDoor", "highWindow", "steps", "cellarDoor")}


def hearth(time):
    """A fireplace that one could stand up in, under an oak beam."""
    u0, u1, _, top = O["hearth"]
    block = stone("wall")
    soot = plain("soot", (0.008, 0.007, 0.006), 1.0) if time == "now" else plain("cold-soot", (0.03, 0.028, 0.026), 1.0)
    BACK.box("fire-back", (u0 - 0.1, u1 + 0.1), (-0.72, -0.6), (-0.1, 2.4), soot, 0)
    black = {"before": plain("sooty-old", (0.045, 0.04, 0.035), 1.0, 0, 0.35), "now": plain("sooty", (0.022, 0.018, 0.015), 0.95, 0, 0.3), "later": plain("sooty-cold", (0.07, 0.066, 0.062), 1.0, 0, 0.3)}[time]
    shell.courses(BACK, "fire-stones", (u0, u1), (0, 1.9), black, (-0.62, -0.575), (0.3, 0.17), (), 31, 0.006)
    for a, b in ((u0 - 0.02, u0 + 0.012), (u1 - 0.012, u1 + 0.02)):
        for j in range(8):
            for k in range(3):
                # Every other row is moved by half a stone.
                front = -0.012 - 0.2 * k + (0.1 if j % 2 and k else 0)
                BACK.box("side-stone", (a, b), (max(front - (0.1 if j % 2 and k == 0 else 0.2) + 0.012, -0.6), front), (0.03 + j * 0.19, 0.03 + j * 0.19 + 0.178), black, 0.008, rough=0.004, seed=j * 3 + k)
    for a, b in ((u0 - 0.14, u0), (u1, u1 + 0.14)):
        shell.courses(BACK, "cheek", (a, b), (0, top + 0.3), block, (-0.6, 0.02), (0.3, 0.21), (), 32, 0.005)
    BACK.box("throat", (u0 - 0.1, u1 + 0.1), (-0.6, -0.06), (top + 0.28, top + 0.4), soot, 0)
    kind = TIMBER[time]
    BACK.box("great-beam", (u0 - 0.2, u1 + 0.2), (-0.14, 0.1), (top - 0.02, top + 0.23), wood(kind, "x"), 0.02, rough=0.008)
    shelf = top + 0.29
    if time != "before":
        BACK.box("mantel", (u0 - 0.16, u1 + 0.16), (0, 0.24), (shelf - 0.035, shelf), wood(kind, "x"), 0.01, turn=(0.035, "Y", (u0, 0, shelf)) if time == "later" else None)
        for x in (u0 + 0.1, (u0 + u1) / 2, u1 - 0.1):
            BACK.box("bracket", (x - 0.025, x + 0.025), (0, 0.18), (shelf - 0.12, shelf - 0.035), wood(kind, "z"), 0.008)
    BACK.box("hearthstone", (u0 - 0.12, u1 + 0.12), (-0.6, 0.42), (-0.05, 0.03), stone("hearth"), 0.014, rough=0.004)
    metal = iron()
    if time != "before":
        # The crane that swings the pots over the fire.
        x = u0 + 0.12
        BACK.rod("crane", (x, -0.42, 0.05), (x, -0.42, 1.34), 0.018, metal, 12)
        BACK.rod("crane-arm", (x, -0.42, 1.28), (x + 0.92, -0.3, 1.3), 0.014, metal, 10)
        BACK.rod("crane-stay", (x, -0.42, 0.86), (x + 0.6, -0.34, 1.28), 0.01, metal, 10)
        pot(x + 0.86, -0.31, 1.29, metal, time)
        for x in (2.08, 2.72):
            BACK.rod("dog-bar", (x, -0.5, 0.13), (x, -0.02, 0.13), 0.014, metal, 8)
            BACK.rod("dog-post", (x, -0.02, 0.03), (x, -0.02, 0.4), 0.015, metal, 10)
            BACK.lathe("dog-knob", (x, -0.02, 0.4), [(0.003, 0), (0.026, 0.018), (0.026, 0.034), (0.003, 0.052)], brass(), 16)
        # Pans of copper under the shelf and jars on top of it.
        if time == "now":
            on_the_shelf(u0, u1, shelf)
    if time == "now":
        fire()
    if time == "later":
        nest()


def pot(u, d, z, metal, time):
    """A round kettle on a chain."""
    if time == "later":
        BACK.rod("chain", (u, d, z), (u + 0.01, d, z - 0.3), 0.006, metal, 6)
        return
    BACK.rod("hook", (u, d, z), (u, d, z - 0.2), 0.007, metal, 8)
    arc = [(u + 0.13 * math.sin(a), d, z - 0.34 + 0.14 * math.cos(a)) for a in [(-90 + 15 * k) / 180 * math.pi for k in range(13)]]
    for a, b in zip(arc, arc[1:]):
        BACK.rod("bail", a, b, 0.006, metal, 8)
    BACK.lathe("kettle", (u, d, z - 0.58), [(0.03, 0), (0.11, 0.01), (0.15, 0.07), (0.155, 0.13), (0.13, 0.2), (0.105, 0.225), (0.11, 0.235), (0.06, 0.262), (0.014, 0.268), (0.018, 0.29), (0.002, 0.3)], plain("black-iron", (0.016, 0.014, 0.013), 0.85, 0.1, 0.35), 32)
    BACK.rod("spout", (u + 0.13, d + 0.02, z - 0.47), (u + 0.23, d + 0.05, z - 0.35), 0.015, plain("black-iron", (0.016, 0.014, 0.013), 0.85, 0.1, 0.35), 12)


def on_the_shelf(u0, u1, z):
    clay, tin = plain("clay", (0.22, 0.1, 0.045), 0.45), plain("pewter", (0.3, 0.3, 0.29), 0.35, 0.8, 0.12)
    for x, r, h, mat in ((u0 + 0.06, 0.055, 0.17, clay), (u0 + 0.2, 0.042, 0.13, clay), (u1 - 0.22, 0.05, 0.12, china()), (u1 - 0.08, 0.04, 0.16, tin)):
        BACK.lathe("jar", (x, 0.13, z), [(r * 0.75, 0), (r, h * 0.2), (r * 1.02, h * 0.7), (r * 0.72, h * 0.88), (r * 0.8, h), (r * 0.6, h), (0.002, h * 0.96)], mat, 26)
    for x in (u0 + 0.42, u0 + 0.62):
        # Pewter plates that lean on the wall.
        BACK.lathe("dish", (x, 0.045, z + 0.1), [(0.001, 0), (0.07, 0.004), (0.1, 0.014), (0.1, 0.018), (0.07, 0.009), (0.001, 0.006)], tin, 34, "y").rotation_euler.rotate_axis("X", math.radians(-12))
    BACK.box("candle-box", (u1 - 0.56, u1 - 0.32), (0.06, 0.18), (z, z + 0.1), wood("oak", "x"), 0.006)
    pans = copper()
    for i, (x, r) in enumerate(((u0 + 0.12, 0.1), (u0 + 0.36, 0.085), (u0 + 0.57, 0.07), (u1 - 0.14, 0.095))):
        BACK.rod("nail", (x, 0.09, 1.66), (x, 0.13, 1.67), 0.004, iron(), 6)
        BACK.rod("pan-handle", (x, 0.116, 1.655), (x, 0.13, 1.655 - 0.16), 0.007, iron(), 8)
        BACK.lathe("pan", (x, 0.108, 1.655 - 0.16 - r), [(0.001, 0), (r * 0.94, 0.002), (r, 0.012), (r, 0.055), (r * 0.96, 0.055), (r * 0.93, 0.014), (0.001, 0.012)], pans, 32, "y").scale.y = -1


def fire():
    """Logs, burning from below. The flames themselves are drawn in the game."""
    bark, char = plain("bark", (0.05, 0.03, 0.018), 1.0, 0, 0.6), plain("char", (0.012, 0.01, 0.009), 1.0, 0, 0.3)
    rng = random.Random(17)
    for i, (a, b, r) in enumerate((((2.0, -0.16, 0.19), (2.86, -0.2, 0.2), 0.062), ((1.98, -0.34, 0.2), (2.84, -0.32, 0.21), 0.07), ((2.1, -0.27, 0.285), (2.74, -0.22, 0.3), 0.05))):
        log(BACK, a, b, r, char if i == 2 else bark, i)
    for i in range(130):
        s = rng.uniform(0.014, 0.038)
        x, d, y = rng.uniform(2.05, 2.78), rng.uniform(-0.45, -0.08), 0.045 + rng.random() ** 2 * 0.08
        hot = rng.random() < 0.72
        e = BACK.box("coal", (x - s, x + s), (d - s, d + s), (y - s * 0.7, y + s * 0.7), things.ember() if hot else char, s * 0.4, turn=(rng.uniform(0, 3), "Z", (x, d, 0)), rough=s * 0.3, seed=i)
        if hot:
            e.lightgroup = "fire"
    # The undersides of the logs glow.
    for i in range(46):
        x, d, s = rng.uniform(2.12, 2.72), rng.choice((-0.18, -0.33, -0.26)), rng.uniform(0.012, 0.026)
        e = BACK.box("glow", (x - s * 1.6, x + s * 1.6), (d - 0.03, d + 0.05), (0.135, 0.142 + s * 0.5), things.ember(), 0.004, rough=0.006, seed=i)
        e.lightgroup = "fire"
    shell.crumbs(BACK, (1.95, 2.9), (-0.5, 0.05), 0.03, 80, 0.012, 18, plain("ash", (0.2, 0.19, 0.18), 1.0))
    for i, x in enumerate((1.66, 1.71, 1.77)):
        BACK.rod("fire-iron", (x, 0.1, 0.03), (x + 0.02, -0.02, 0.62), 0.007, iron(), 8)
    for k in range(5):
        log(BACK, (2.98 + 0.06 * (k % 3), -0.08, 0.08 + 0.09 * (k // 3)), (2.98 + 0.06 * (k % 3), -0.44, 0.08 + 0.09 * (k // 3)), 0.042, bark, 20 + k)


def log(frame, a, b, r, mat, seed):
    a, b = Vector(a), Vector(b)
    rings = []
    for j in range(15):
        c = a.lerp(b, j / 14)
        way = frame.local(*b) - frame.local(*a)
        side = way.cross(Vector((0, 0, 1))).normalized()
        up = side.cross(way).normalized()
        ring = []
        for i in range(16):
            t = i / 16 * math.tau
            q = r * (1 + rough((math.cos(t) * 2 + seed, math.sin(t) * 2, j * 0.4), 0.22) + rough((i * 1.7, j * 1.1, seed), 0.1))
            ring.append(frame.matrix @ (frame.local(*c) + side * q * math.cos(t) + up * q * math.sin(t)))
        rings.append(ring)
    return lofted("log", rings, mat)


def nest():
    """A hundred years of jackdaws have dropped their twigs down the chimney."""
    rng = random.Random(61)
    twig = plain("twig", (0.1, 0.085, 0.065), 1.0, 0, 0.3)
    for i in range(420):
        r = abs(rng.gauss(0, 0.32))
        a = rng.uniform(0, math.tau)
        x, d = 2.4 + r * 1.25 * math.cos(a), -0.22 + r * 0.75 * math.sin(a)
        if d < -0.55 or x < 1.6 or x > 3.2:
            continue
        z = 0.03 + 0.42 * math.exp(-((r / 0.33) ** 2)) * rng.random() ** 0.6
        t, s, up = rng.uniform(0, math.pi), rng.uniform(0.06, 0.2), rng.uniform(-0.06, 0.06)
        BACK.rod("twig", (x - s * math.cos(t), d - s * math.sin(t) * 0.7, max(z - up, 0.035)), (x + s * math.cos(t), d + s * math.sin(t) * 0.7, max(z + up, 0.035)), rng.uniform(0.002, 0.005), twig, 5)


def outline(x, y, wider=0.0):
    """How far inside the whitewash a point lies. Its sides are where a broad brush happened to stop."""
    (u0, u1), _, (z0, z1) = place("whiteWall")
    end = 0.0
    for seed, along, inside in ((1, y, x - u0), (2, y, u1 - x), (3, x, y - z0), (4, x, z1 - y)):
        # Broad strokes of different lengths, that overlap.
        out = max(0.075 * rough((along * 2.6 + k * 9.1, seed * 3.3, k), 1.0) - 0.9 * max(0, abs(((along * 7.5 + k * 0.37 + seed * 0.21) % 1) - 0.5) - 0.38) * 0.12 for k in range(3))
        end = min(end, inside + out - 0.02) if seed > 1 else inside + out - 0.02
    return end + wider + rough((x * 70, y * 70, 1), 0.004)


def white_wall(time, state):
    """The piece of wall beside the hearth. Now it hides what is written, later it can not."""
    u, _, z = place("whiteWall")
    w = place("writing")
    left, top = w[0][0], 1.735
    with untouched():
        # What was under the wash has kept its colour.
        pencil = plain("pencil", (0.035, 0.033, 0.035), 0.75, 0, 0.05)
    mine = state in ("mine", "framed", "answered", "twelfth")
    if mine:
        his_line(left + 0.03, top, pencil)
    if time == "before":
        # The crate that the plasterer has worked from.
        a, b = 4.08, 4.78
        crate(BACK, (a, b), (0.05, 0.42), 0.72, wood("raw", "x"), 4)
        BACK.box("hawk", (4.12, 4.28), (0.12, 0.34), (0.722, 0.734), wood("raw", "x"), 0.003)
        BACK.lathe("lime-lump", (4.2, 0.22, 0.733), [(0.06, 0), (0.05, 0.02), (0.02, 0.034), (0.002, 0.036)], plain("lime", (0.62, 0.6, 0.55), 1.0, 0, 0.2), 18)
        return
    if time == "now":
        hole = (left - 0.03, left + 0.8, top - 0.135, top + 0.095)

        def white(x, y):
            there = outline(x, y)
            if state == "framed":
                # The only straight edges on the whole wall. Somebody has cut this with a brush, very carefully.
                there = min(there, max(hole[0] - x, x - hole[1], hole[2] - y, y - hole[3]))
            return there

        # Where the brush was nearly dry, the old wall shows through.
        dry = lambda x, y: min(outline(x, y, 0.055) - 0.02 - 0.09 * abs(rough((x * 16, y * 3.2, 9), 1.0)) - 0.05 * abs(rough((x * 50, y * 9, 4), 1.0)), max(hole[0] - x, x - hole[1], hole[2] - y, y - hole[3]) if state == "framed" else 1)
        coat(BACK, "white-dry", (u[0] - 0.09, u[1] + 0.09), (z[0] - 0.09, z[1] + 0.09), limewash("thin"), dry, 0.0015, 0.007)
        coat(BACK, "white", (u[0] - 0.06, u[1] + 0.04), (z[0] - 0.06, z[1] + 0.06), limewash("thick"), white, 0.004, 0.007)
        if state == "framed":
            # No smoke has settled here. She has kept the plaster under the words as clean as it was.
            coat(BACK, "kept-clean", (hole[0] - 0.02, hole[1] + 0.02), (hole[2] - 0.02, hole[3] + 0.02), plaster("before"), lambda x, y: -max(hole[0] - x, x - hole[1], hole[2] - y, y - hole[3]) - 0.0005, 0.0008, 0.007)
        return
    # The wash has come down in plates. What is left of it hangs on at the edges.

    def left_of_it(x, y):
        a = (x - (w[0][0] + w[0][1]) / 2 + 0.02) / 0.6
        b = (y - 1.4) / 0.5
        clear = min(x - w[0][0] + 0.03, w[0][1] + 0.04 - x, y - 1.0, 1.85 - y)
        fallen = 1.0 - ((a * a) ** 2 + (b * b) ** 2 + rough((x * 4, y * 4, 2), 0.7) + rough((x * 13, y * 13, 4), 0.3) + rough((x * 40, y * 40, 6), 0.12))
        return min(-fallen * 0.1, -clear, outline(x, y))

    coat(BACK, "white-left", (u[0] - 0.06, u[1] + 0.04), (z[0] - 0.06, z[1] + 0.06), limewash("flake"), left_of_it, 0.006, 0.007)
    shards(BACK, "plate-of-wash", (3.6, 4.85), (0.05, 0.5), 0.004, 60, 0.07, limewash("flake"), 71, 0.008)
    if state == "lines":
        lines = [(f"9 November. {n}. He did not say.") for n in range(57, 68)]
        first = top
    else:
        lines = ["57. How did he know where I should stand?", "58. Still there.", "59. Went round it with the brush.", "60. Still there.", "61. Still there.", "62. Went round it again.", "63. Still there.", "64. Still there.", "65. Still there.", "66. Still there.", "67. Still there."]
        if state == "twelfth":
            lines.append("68. Two cups.")
        first = top - 0.178
    pitch = 0.066 if state == "lines" else 0.047
    for i, text in enumerate(lines):
        # She pressed harder in the first years.
        pen(BACK, text, (left + 0.01 + 0.006 * math.sin(i * 2.3), 0.0125, first - i * pitch), 0.0069 if state == "lines" else 0.0062, pencil, wide=0.52 - 0.01 * i, seed=i)


def his_line(u, z, mat):
    """The same hand as in the diary."""
    font = his_hand()
    flat(BACK.writing("his-line", "9 November.", (u, 0.0125, z), 0.115, mat, font=font, align="LEFT", tilt=0.012))
    flat(BACK.writing("his-line", "Many happy returns, Hester.", (u, 0.0125, z - 0.075), 0.115, mat, font=font, align="LEFT", tilt=0.012))


def his_hand():
    name = "la-belle-aurore-latin-400-normal"
    for f in bpy.data.fonts:
        if name in f.filepath:
            return f
    return bpy.data.fonts.load(str(ROOT / f"node_modules/@fontsource/la-belle-aurore/files/{name}.woff2"))


def pencils(time, there):
    if time == "before":
        if there:
            u, d, z = place("flatPencil")
            y = z[0] + 0.0085
            red = plain("primer", (0.42, 0.06, 0.03), 0.55, 0, 0.1)
            a, b, tip = (u[0] + 0.05, 0.24, y), (u[1] - 0.06, 0.3, y), (u[1] - 0.02, 0.307, y)
            BACK.beam("flat-pencil", a, b, 0.016, 0.03, red, 0.004)
            BACK.beam("cut-end", b, tip, 0.011, 0.018, wood("raw", "z"), 0.002)
            BACK.beam("point-of-lead", tip, (u[1] - 0.005, 0.3095, y), 0.005, 0.008, plain("graphite", (0.02, 0.02, 0.022), 0.4), 0.001)
        return
    u, _, z = place("stringPencil")
    x = (u[0] + u[1]) / 2
    metal = iron()
    BACK.rod("nail", (x, 0.0, 1.71), (x, 0.05, 1.72), 0.0045, metal, 8)
    twine = plain("twine", (0.42, 0.3, 0.16), 1.0) if time == "now" else plain("old-twine", (0.16, 0.15, 0.13), 1.0)
    low = 1.16 if time == "now" else 1.52
    points = [(x + 0.004 * math.sin(k * 0.9), 0.042 - 0.012 * k / 10, 1.72 - (1.72 - low) * k / 10) for k in range(11)]
    for a, b in zip(points, points[1:]):
        BACK.rod("string", a, b, 0.0022, twine, 6)
    if time == "now":
        a = points[-1]
        BACK.rod("stub", (a[0], a[1], a[2] + 0.012), (a[0] + 0.006, a[1], a[2] - 0.062), 0.0062, plain("primer", (0.36, 0.055, 0.03), 0.5, 0, 0.1), 7)
        BACK.rod("stub-end", (a[0] + 0.006, a[1], a[2] - 0.062), (a[0] + 0.0075, a[1], a[2] - 0.08), 0.0045, wood("raw", "z"), 7)


# Doors


def over_the_door(time, state):
    """A wire out of the wall, from the empty bedroom, and sooner or later a bell on it."""
    if state == "none":
        return
    u, _, z = place("bell")
    x, top = sum(u) / 2, z[1] - 0.06
    old = {"before": False, "now": True, "later": True}[time]
    wire = plain("wire", (0.3, 0.13, 0.06) if not old else (0.1, 0.075, 0.05), 0.5, 0.8, 0.2) if time != "later" else iron()
    # Where it comes out there is a little plate, and above that it runs in the plaster.
    RIGHT.lathe("wire-plate", (x - 0.06, 0.0, top + 0.02), [(0.018, 0), (0.016, 0.005), (0.001, 0.006)], iron(), 18, "y").scale.y = -1
    if state == "wire":
        # Nobody cut it straight, and it has been bending down ever since.
        points = [(x - 0.06, 0.004, top + 0.02), (x - 0.05, 0.06, top + 0.016), (x - 0.02, 0.1, top - 0.02), (x + 0.02, 0.105, top - 0.09), (x + 0.03, 0.09, top - 0.17), (x + 0.065, 0.085, top - 0.215), (x + 0.1, 0.1, top - 0.19)]
        for a, b in zip(points, points[1:]):
            RIGHT.rod("wire", a, b, 0.004, wire, 7)
        return
    board = wood({"before": "raw", "now": "dark", "later": "rotten"}[time], "z")
    RIGHT.box("bell-board", (x - 0.035, x + 0.07), (0.0, 0.022), (top - 0.1, top + 0.045), board, 0.006)
    bell(RIGHT, (x + 0.02, 0.03, top - 0.02), 1.9, 0.0, time == "later")
    for a, b in (((x - 0.06, 0.004, top + 0.02), (x - 0.055, 0.1, top + 0.03)), ((x - 0.055, 0.1, top + 0.03), (x + 0.03, 0.095, top + 0.05))):
        RIGHT.rod("wire", a, b, 0.0032, wire, 7)


def standing_open():
    """Nobody broke it. The bolts are drawn, one after the other, and it has been pulled inwards like any door."""
    u, _, _ = place("backDoor")
    hinge = RIGHT.matrix @ RIGHT.local(u[0], 0.0, 0)
    turn = Matrix.Translation(hinge) @ Matrix.Rotation(math.radians(-74), 4, "Z") @ Matrix.Translation(-hinge)
    bpy.context.view_layer.update()
    swings = ("oak", "strap", "studs", "bolt", "staple", "knob", "lock", "keyhole")
    for o in bpy.data.objects:
        if o.name.startswith(swings):
            o.matrix_world = turn @ o.matrix_world
    e = RIGHT.box("void", (u[0] - 0.6, u[1] + 0.8), (-1.3, -1.28), (-0.4, 2.4), glow("void", (0.8, 0.83, 0.83), 0.62), 0)
    e.lightgroup = "still"
    poker(RIGHT, (u[1] + 0.02, 0.34, 0.012), (u[1] - 0.52, 0.62, 0.012), iron())


def studded(time, drawn, chalked=False):
    """Oak, a hand thick, with a nail in every square inch of it."""
    u, _, z = place("backDoor")
    kind = {"before": "door", "now": "door", "later": "rotten"}[time]
    top = z[1]
    shell.door_frame(RIGHT, u, top, wood(TIMBER[time]), (-0.16, 0.035), 0.12)
    flat = lambda x, y: 0.0
    rng = random.Random(12)
    planks = 5
    w = (u[1] - u[0]) / planks
    for i in range(planks):
        shell.slab(RIGHT, f"oak{i}", (u[0] + i * w + 0.002, u[0] + (i + 1) * w - 0.002), (-0.09, 0.0), (0.01, top - 0.006), wood(kind, "z"), flat)
    metal = iron()
    for y in (0.24, 1.72):
        RIGHT.box("strap", (u[0] - 0.05, u[0] + 0.74), (0.0, 0.009), (y - 0.034, y + 0.034), metal, 0.002)
        RIGHT.lathe("pin", (u[0] - 0.02, 0.012, y - 0.06), [(0.016, 0), (0.016, 0.12), (0.002, 0.125)], metal, 12)
    spots = []
    for j in range(24):
        for i in range(12):
            x, y = u[0] + 0.045 + i * 0.0785, 0.06 + j * 0.08
            if any(abs(y - s) < 0.05 for s in (0.24, 1.72)) and x < u[0] + 0.76:
                continue
            if any(abs(y - b) < 0.055 for b in BOLTS) and x > u[1] - 0.34 or (abs(y - 0.99) < 0.09 and x > u[1] - 0.24):
                continue
            spots.append((x + rng.uniform(-0.004, 0.004), 0.0, y + rng.uniform(-0.004, 0.004)))
    nails(RIGHT, "studs", spots, 0.0125, metal)
    for y in BOLTS:
        great_bolt(u[1], y, metal, drawn and y != BOLTS[1])
    k = place("keyhole")
    x, y = sum(k[0]) / 2, sum(k[2]) / 2
    RIGHT.box("lock-plate", (x - 0.045, x + 0.045), (0.0, 0.006), (y - 0.07, y + 0.07), metal, 0.003)
    hole = plain("hole", (0.002, 0.002, 0.002), 1.0)
    RIGHT.lathe("keyhole", (x, 0.0065, y + 0.014), [(0.013, 0), (0.001, 0.0004)], hole, 16, "y").scale.y = -1
    RIGHT.box("keyhole-slot", (x - 0.0055, x + 0.0055), (0.0062, 0.0069), (y - 0.032, y + 0.012), hole, 0)
    RIGHT.box("step-stone", (u[0] - 0.06, u[1] + 0.06), (-0.12, 0.1), (-0.05, 0.022), stone("hearth"), 0.012, rough=0.004)


# From the floor up. The middle one sticks.
BOLTS = (0.56, 1.24, 1.6)


def great_bolt(edge, z, metal, drawn):
    a = edge - (0.4 if drawn else 0.27)
    b = a + 0.33
    bright = plain("worn-iron", (0.2, 0.19, 0.18), 0.3, 0.95) if Style.dust == 0 else metal
    RIGHT.box("bolt-plate", (edge - 0.27, edge - 0.03), (0.0, 0.008), (z - 0.05, z + 0.05), metal, 0.003)
    for x in (edge - 0.24, edge - 0.08):
        RIGHT.box("staple", (x, x + 0.028), (0.005, 0.055), (z - 0.032, z + 0.032), metal, 0.007)
    RIGHT.rod("bolt", (a, 0.032, z), (b, 0.032, z), 0.0165, bright, 14)
    RIGHT.rod("bolt-knob", (a + 0.04, 0.032, z), (a + 0.04, 0.1, z - 0.012), 0.011, bright, 12)
    RIGHT.lathe("knob-end", (a + 0.04, 0.09, z - 0.011), [(0.004, 0), (0.017, 0.008), (0.015, 0.02), (0.003, 0.026)], bright, 14, "y").scale.y = -1
    RIGHT.box("keeper", (edge + 0.015, edge + 0.07), (0.02, 0.07), (z - 0.042, z + 0.042), metal, 0.006)
    if drawn:
        RIGHT.box("empty-hole", (edge + 0.0135, edge + 0.0155), (0.022, 0.05), (z - 0.018, z + 0.018), plain("hole", (0.002, 0.002, 0.002), 1.0), 0)


def buttery_door(time, state):
    """It opens inwards. Before it is hung there is only the opening."""
    u, _, z = place("butteryDoor")
    timber = wood(TIMBER[time])
    shell.door_frame(BACK, u, z[1], timber, (-0.14, 0.035), 0.1)
    if time == "before":
        return
    metal = iron()
    hooks(u, metal)
    if time == "later":
        broken_door(u, z) if state == "burst" else open_door(u, z)
        bar = Vector((u[0] - 0.3, 0.12, 0.0)), Vector((u[0] - 0.23, 0.05, 1.18))
        if state == "standing":
            BACK.beam("bar", tuple(bar[0]), tuple(bar[1]), 0.095, 0.06, wood("rotten"), 0.006)
        return
    z = (0.045, z[1])
    # Everything behind it is dark, but for her candle.
    BACK.box("behind-door", (u[0] - 0.05, u[1] + 0.05), (-0.95, -0.9), (-0.1, 2.1), plain("dark", (0.01, 0.01, 0.01), 1.0), 0)
    flat = lambda x, y: 0.0
    rng = random.Random(7)
    planks = 5
    w = (u[1] - u[0]) / planks
    for i in range(planks):
        shell.slab(BACK, f"larder-plank{i}", (u[0] + i * w + 0.002, u[0] + (i + 1) * w - 0.002), (-0.075, -0.03), (z[0] + rng.uniform(0, 0.004), z[1] - 0.006), wood("door", "z"), flat)
    for y in (0.3, 1.0, 1.66):
        BACK.box("strap", (u[0] + 0.004, u[0] + 0.62), (-0.03, -0.022), (y - 0.024, y + 0.024), metal, 0.002)
        nails(BACK, "strap-nails", [(u[0] + 0.08 + 0.125 * k, -0.022, y) for k in range(5)], 0.01, metal)
    BACK.box("latch-plate", (u[1] - 0.12, u[1] - 0.06), (-0.03, -0.024), (0.96, 1.12), metal, 0.002)
    hoop = [(u[1] - 0.09 + 0.03 * math.sin(t), -0.012, 1.01 + 0.03 * math.cos(t)) for t in [i / 16 * math.tau for i in range(17)]]
    for a, b in zip(hoop, hoop[1:]):
        BACK.rod("latch-ring", a, b, 0.0055, metal, 8)
    if state in ("shut", "seated"):
        under_the_door(u, state == "shut")
    if state == "barred":
        BACK.box("bar", (u[0] - 0.17, u[1] + 0.17), (0.055, 0.115), (1.0, 1.095), wood("oak", "x"), 0.008, rough=0.003)
    else:
        BACK.beam("bar", (u[0] - 0.3, 0.13, 0.0), (u[0] - 0.24, 0.045, 1.22), 0.095, 0.06, wood("oak"), 0.007)


def hooks(u, metal):
    """Two iron hooks. He has taken them for coat hooks for eleven years."""
    for x in (u[0] - 0.055, u[1] + 0.055):
        BACK.box("hook-plate", (x - 0.022, x + 0.022), (0.035, 0.042), (0.94, 1.14), metal, 0.003)
        BACK.box("hook", (x - 0.016, x + 0.016), (0.04, 0.135), (0.975, 0.997), metal, 0.004)
        BACK.box("hook-lip", (x - 0.016, x + 0.016), (0.12, 0.137), (0.975, 1.06), metal, 0.004)


def under_the_door(u, standing):
    """Her candle, on the floor behind the door, and the tips of her shoes if she is standing on them."""
    e = BACK.box("candle-light", (u[0] - 0.02, u[1] + 0.02), (-0.7, -0.69), (0.0, 0.3), glow("under-door", (1.0, 0.56, 0.2), 5.0), 0)
    e.lightgroup = "still"
    at = BACK.world(u[0] + 0.5, -0.62, 0.12)
    to = BACK.world(u[0] + 0.45, 0.7, -0.06)
    way = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    lamp("her-candle", "AREA", at, 48, (1.0, 0.52, 0.18), "still", turn=way, shape="RECTANGLE", size=0.12, size_y=0.05)
    if standing:
        dark = plain("shoe", (0.01, 0.008, 0.007), 0.8)
        for x in (u[0] + 0.17, u[0] + 0.33):
            BACK.cushion("shoe", (x - 0.045, x + 0.045), (-0.3, -0.07), (-0.01, 0.1), dark, puff=0.3)


def broken_door(u, z):
    """It has gone outwards, into the kitchen, in two pieces. Her bolt is still on it, and still shot."""
    x, y, _ = place("burstDoor")
    flat = lambda a, b: 0.004 * math.sin(a * 5) + 0.004 * math.sin(b * 4)
    for part, (a, long, turn, tilt, at) in enumerate((((0.0, 0.52), 1.3, -1.2, 0.02, (x[0], y[0] + 0.47)), ((0.0, 0.36), 1.0, -0.35, 0.06, (x[0] + 0.93, y[0] + 0.55)))):
        before = set(bpy.data.objects)
        rng = random.Random(41 + part)
        n = 3 if part == 0 else 2
        w = (a[1] - a[0]) / n
        for i in range(n):
            low, high = rng.uniform(0.0, 0.05), long - rng.uniform(0.0, 0.17)
            shell.slab(FLOOR, f"burst{part}{i}", (a[0] + i * w + 0.003, a[0] + (i + 1) * w - 0.003), (0.0, 0.045), (low, high), wood("rotten", "z"), flat)
        for q in (0.16, 0.86) if part == 0 else (0.62,):
            shell.slab(FLOOR, "burst-ledge", (a[0], a[1] + (0.09 if part == 0 else 0)), (0.045, 0.07), (q, q + 0.12), wood("rotten", "x"), flat, (8, 1))
            nails(FLOOR, "burst-nails", [(a[0] + w * (i + t), 0.07, q + 0.03 + 0.06 * (t > 0.5)) for i in range(n) for t in (0.25, 0.75)], 0.009, rusty())
        if part == 1:
            metal = rusty()
            FLOOR.box("her-bolt-plate", (a[1] - 0.24, a[1] - 0.02), (0.045, 0.052), (0.44, 0.53), metal, 0.002)
            FLOOR.rod("her-bolt", (a[1] - 0.24, 0.07, 0.485), (a[1] + 0.13, 0.07, 0.485), 0.013, metal, 12)
            for k in (a[1] - 0.2, a[1] - 0.06):
                FLOOR.box("her-staple", (k, k + 0.024), (0.05, 0.088), (0.455, 0.515), metal, 0.005)
        move = Matrix.Translation((*at, 0.012 + 0.055 * part)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(tilt, 4, "Y") @ Matrix.Rotation(math.radians(-90), 4, "X") @ Matrix.Scale(-1, 4, (0, 1, 0))
        # Its inner side is up, with the bolt on it.
        for obj in set(bpy.data.objects) - before:
            obj.matrix_world = move @ obj.matrix_world
    metal = rusty()
    for y in (0.3, 1.66):
        BACK.box("torn-strap", (u[0] - 0.02, u[0] + 0.16), (-0.03, 0.05), (y - 0.024, y + 0.024), metal, 0.002, turn=(-0.5, "Z", (u[0], 0, 0)))
    rng = random.Random(9)
    for k in range(46):
        a, d, t = rng.uniform(-0.3, 1.5), rng.uniform(0.0, 1.3), rng.uniform(0, 3)
        s = rng.uniform(0.02, 0.1)
        BACK.beam("splinter", (a, d, 0.008), (a + s * math.cos(t), d + s * math.sin(t), 0.012 + 0.03 * rng.random()), rng.uniform(0.004, 0.014), 0.006, wood("rotten"), 0.001)


def open_door(u, z):
    """It stands open into the buttery, as she left it."""
    before = set(bpy.data.objects)
    metal = shell.door_leaf(BACK, u, (0.02, z[1]), lambda a, b: -0.03, "rotten", 5, seed=7)
    BACK.rod("her-bolt", (u[1] - 0.34, 0.03, 1.1), (u[1] - 0.04, 0.03, 1.1), 0.012, metal, 10)
    pivot = BACK.local(u[0], -0.05, 0)
    swing = Matrix.Translation(pivot) @ Matrix.Rotation(math.radians(74), 4, "Z") @ Matrix.Translation(-pivot)
    for obj in set(bpy.data.objects) - before:
        obj.matrix_world = BACK.matrix @ swing @ BACK.matrix.inverted() @ obj.matrix_world


def cellar_door(time):
    """It is the same door in every time. Nothing settles on it."""
    u, _, z = place("cellarDoor")
    with untouched():
        shell.door_frame(LEFT, u, z[1], wood("dark"), (-0.14, 0.04), 0.11)
        metal = shell.door_leaf(LEFT, u, (0, z[1]), lambda a, b: 0.0, "dark", 5, seed=13)
        x, y = u[0] + 0.12, 0.98
        LEFT.box("great-lock", (u[0] + 0.02, u[0] + 0.25), (0.028, 0.075), (y - 0.09, y + 0.09), metal, 0.006)
        LEFT.lathe("lock-hole", (x, 0.0755, y), [(0.012, 0), (0.001, 0.0005)], plain("hole", (0.002, 0.002, 0.002), 1.0), 14, "y").scale.y = -1
        nails(LEFT, "lock-nails", [(u[0] + 0.045 + 0.18 * i, 0.075, y - 0.065 + 0.13 * j) for i in (0, 1) for j in (0, 1)], 0.009, metal)
        LEFT.beam("scratch", (x - 0.03, 0.0295, y - 0.2), (x + 0.08, 0.0295, y - 0.15), 0.004, 0.002, wood("raw"), 0)
    if time == "before":
        white = plain("chalk", (0.8, 0.79, 0.74), 1.0, 0, 0.2)
        mid = (u[0] + u[1]) / 2
        for a, b in (((-0.17, 1.62), (0.17, 1.26)), ((0.17, 1.62), (-0.17, 1.26))):
            LEFT.beam("cross", (mid + a[0], 0.031, a[1]), (mid + b[0], 0.031, b[1]), 0.02, 0.004, white, 0.001)
        shell.chalk(LEFT, ["NOT THIS"], (mid, 0.0305, 1.1), 0.09)


def steps(time):
    """Stone steps that go up round a corner to the study."""
    u, _, z = place("steps")
    mat = stone("hearth" if time == "later" else "flag")
    side = plaster("before") if time == "before" else plaster("later") if time == "later" else limewash("old")
    shell.reveal(LEFT, "stairwell", (u[0], u[1], -0.05, z[1]), side, 0.3, sill=False)
    for a, b in ((u[0] - 0.12, u[0]), (u[1], u[1] + 0.12)):
        LEFT.box("stair-wall", (a, b), (-2.3, -0.28), (-0.1, 3.4), side, 0)
    LEFT.box("stair-end", (u[0] - 0.2, u[1] + 0.2), (-2.4, -2.28), (-0.1, 3.4), side, 0)
    LEFT.box("stair-roof", (u[0] - 0.2, u[1] + 0.2), (-2.4, -0.3), (2.9, 3.0), plain("dark", (0.01, 0.01, 0.01), 1.0), 0)
    for i in range(9):
        # Each step is a little worn in the middle.
        d, h = -0.02 - 0.25 * i, 0.185 * (i + 1)
        grid = [[(u[0] + (u[1] - u[0]) * k / 14, d - 0.27 * j, h - 0.02 * math.exp(-(((k / 14 - 0.5) * 3) ** 2)) * (1 if j == 0 else 0.5) + rough((k * 0.5, j, i), 0.004)) for k in range(15)] for j in (0, 1)]
        LEFT.sheet("tread", grid, mat)
        LEFT.sheet("riser", [[(p[0], p[1], h - 0.185 - 0.02) for p in grid[0]], grid[0]], mat, smooth=False)
    shell.door_frame(LEFT, u, z[1], wood(TIMBER[time]), (-0.05, 0.03), 0.09)


def high_window(time):
    u, d, z = place("highWindow")
    side = {"before": plaster("before"), "now": limewash("old"), "later": plaster("later")}[time]
    shell.reveal(RIGHT, "high", (*u, *z), side, 0.4)
    metal = iron() if time != "before" else plain("primer", (0.1, 0.022, 0.014), 0.5)
    for i in (1, 2, 3):
        x = u[0] + (u[1] - u[0]) * i / 4
        RIGHT.rod("high-bar", (x, -0.16, z[0]), (x, -0.16, z[1]), 0.012, metal, 12)
    if time != "before":
        RIGHT.box("high-glass", u, (-0.34, -0.335), z, pane("night" if time == "now" else "dirty"), 0)
    timber = wood(TIMBER[time] if time != "before" else "raw", "x")
    for y in (z[0], z[1] - 0.025):
        RIGHT.box("high-sash", u, (-0.35, -0.31), (y, y + 0.025), timber, 0.003)


def dresser(time, plate):
    u, d, z = place("dresser")
    if time == "before":
        packing(u, z)
        return
    kind = "oak" if time == "now" else "rotten"
    v, h = wood(kind, "z"), wood(kind, "x")
    before = set(bpy.data.objects)
    deep, bench = 0.45, 0.84
    for x in (u[0], u[1] - 0.03):
        RIGHT.box("dresser-side", (x, x + 0.03), (0, deep - 0.02), (0, bench), v, 0.004)
        RIGHT.box("rack-side", (x, x + 0.028), (0, 0.17), (bench, z[1]), v, 0.006)
    RIGHT.box("bench", (u[0] - 0.02, u[1] + 0.02), (0, deep), (bench - 0.035, bench), h, 0.008)
    RIGHT.box("rack-back", (u[0], u[1]), (0, 0.014), (bench, z[1]), h, 0)
    RIGHT.box("rack-cornice", (u[0] - 0.03, u[1] + 0.03), (0, 0.21), (z[1] - 0.045, z[1]), h, 0.014)
    width = (u[1] - u[0] - 0.06) / 3
    for i in range(3):
        a = u[0] + 0.03 + i * width
        RIGHT.box("drawer", (a + 0.008, a + width - 0.008), (deep - 0.04, deep - 0.012), (bench - 0.2, bench - 0.05), h, 0.006)
        RIGHT.lathe("knob", (a + width / 2, deep - 0.012, bench - 0.125), [(0.006, 0), (0.008, 0.012), (0.017, 0.02), (0.014, 0.03), (0.002, 0.033)], brass(), 16, "y").scale.y = -1
        if not (time == "later" and i == 1):
            RIGHT.box("cupboard", (a + 0.01, a + width - 0.01), (deep - 0.045, deep - 0.02), (0.1, bench - 0.22), v, 0.004)
            shell.panel(RIGHT, "cupboard-panel", (a + 0.05, a + width - 0.05), (0.15, bench - 0.27), deep - 0.02, v)
    RIGHT.box("dresser-foot", u, (0.02, deep - 0.05), (0, 0.09), h, 0.004)
    shelves = [bench + 0.24, bench + 0.5, bench + 0.73]
    for i, y in enumerate(shelves):
        drop = (0.13 if i == 1 else -0.08 if i == 0 else 0.0) if time == "later" else 0.0
        RIGHT.box("rack-shelf", (u[0] + 0.028, u[1] - 0.028), (0.012, 0.15), (y - 0.018, y), h, 0.004, turn=(drop, "Y", (u[0], 0, y)) if drop else None)
        RIGHT.box("rail", (u[0] + 0.028, u[1] - 0.028), (0.13, 0.143), (y + 0.02, y + 0.032), h, 0.003) if time == "now" else None
    if time == "now":
        white, blue = china(), plain("blue-china", (0.05, 0.1, 0.27), 0.3, 0, 0.1)
        for i, y in enumerate([bench] + shelves[:2]):
            r = 0.108 if i else 0.118
            n = 5
            for k in range(n):
                x = u[0] + 0.15 + k * (u[1] - u[0] - 0.3) / (n - 1)
                standing_plate(RIGHT, x, y + 0.002, r, white, blue)
        for k in range(6):
            x = u[0] + 0.12 + k * 0.21
            RIGHT.lathe("cup", (x, 0.085, shelves[2]), [(0.018, 0), (0.02, 0.006), (0.036, 0.04), (0.039, 0.062), (0.036, 0.062), (0.03, 0.03), (0.002, 0.012)], white, 22)
        RIGHT.lathe("bowl", (u[0] + 0.32, 0.3, bench), [(0.05, 0), (0.055, 0.01), (0.12, 0.075), (0.13, 0.1), (0.125, 0.1), (0.1, 0.055), (0.002, 0.02)], plain("clay", (0.34, 0.19, 0.09), 0.4), 30)
        RIGHT.lathe("jug", (u[0] + 0.62, 0.3, bench), [(0.05, 0), (0.075, 0.05), (0.07, 0.12), (0.042, 0.17), (0.05, 0.2), (0.045, 0.2), (0.036, 0.17), (0.002, 0.1)], white, 26)
        RIGHT.box("bread-board", (u[0] + 0.86, u[0] + 1.18), (0.1, 0.34), (bench, bench + 0.022), wood("raw", "x"), 0.006)
    else:
        white = plain("old-china", (0.5, 0.5, 0.48), 0.5, 0, 0.3)
        if plate:
            standing_plate(RIGHT, u[0] + 0.34, shelves[2] - 0.0, 0.1, white, plain("old-blue", (0.12, 0.15, 0.2), 0.6, 0, 0.3))
        else:
            shards(RIGHT, "shard", (u[0] + 0.1, u[0] + 0.75), (0.5, 1.0), 0.002, 16, 0.045, china(), 81)
        shards(RIGHT, "old-shard", (u[0] - 0.1, u[1]), (0.46, 0.8), 0.002, 38, 0.035, white, 82)


def standing_plate(frame, x, z, r, white, blue):
    lean = math.radians(9)
    at = frame.matrix @ Matrix.Translation(frame.local(x, 0.052, z)) @ Matrix.Rotation(-lean, 4, "X") @ Matrix.Translation((0, 0, r)) @ Matrix.Rotation(math.radians(90), 4, "X")
    plate = frame.lathe("plate", (0, 0, 0), [(0.001, 0.0), (r * 0.62, 0.002), (r * 0.7, 0.008), (r, 0.02), (r, 0.024), (r * 0.7, 0.012), (r * 0.62, 0.006), (0.001, 0.005)], white, 44)
    plate.matrix_world = at
    slope = lambda q: 0.0125 + (q - 0.7) / 0.3 * 0.012 + 0.0004
    for a, b in ((0.95, 0.985), (0.76, 0.9)):
        ring(frame, (r * a, slope(a)), (r * b, slope(b)), blue, at)
    ring(frame, (r * 0.3, 0.0056), (r * 0.33, 0.0057), blue, at)
    for k in range(5):
        # A sprig in the middle, like on all plates of the kind.
        t = k / 5 * math.tau + 0.3
        leaf = at @ Matrix.Rotation(t, 4, "Z") @ Matrix.Translation((r * 0.15, 0, 0.0052)) @ Matrix.Diagonal((1.7, 0.7, 1, 1))
        ring(frame, (0.0002, 0.0004), (r * 0.06, 0.0005), blue, leaf, 12)


def crate(frame, u, d, z, mat, boards=4, label=(), tilt=0.0, low=0.0):
    """A packing case of raw boards."""
    before = set(bpy.data.objects)
    h = (z - low) / boards
    for i in range(boards):
        y = low + i * h
        frame.box("crate-front", (u[0], u[1]), (d[1] - 0.016, d[1]), (y + 0.003, y + h - 0.003), mat, 0.003, rough=0.0015, seed=i)
        for a, b in ((u[0], u[0] + 0.016), (u[1] - 0.016, u[1])):
            frame.box("crate-side", (a, b), (d[0], d[1] - 0.016), (y + 0.003, y + h - 0.003), mat, 0.003, seed=i)
    n = 3
    w = (d[1] - d[0]) / n
    for i in range(n):
        frame.box("crate-lid", (u[0] - 0.006, u[1] + 0.006), (d[0] + i * w + 0.003, d[0] + (i + 1) * w - 0.003 + (0.008 if i == n - 1 else 0)), (z - 0.016, z), mat, 0.003, seed=i + 9)
    for x in (u[0] + 0.03, u[1] - 0.08):
        frame.box("crate-batten", (x, x + 0.05), (d[1], d[1] + 0.014), (low + 0.01, z - 0.02), wood("raw", "z"), 0.003)
        nails(frame, "crate-nails", [(x + 0.025, d[1] + 0.014, low + h * (i + 0.5)) for i in range(boards)], 0.005, iron())
    ink = plain("ink", (0.012, 0.009, 0.007), 0.7)
    for text, y, size in label:
        pen(frame, text, ((u[0] + u[1]) / 2, d[1] + 0.0012, y), size, ink, shell.STROKES, 0.62, 1.7, 3.2, "CENTER")
    if tilt:
        at = frame.matrix @ Matrix.Translation(frame.local((u[0] + u[1]) / 2, (d[0] + d[1]) / 2, 0))
        turn = at @ Matrix.Rotation(tilt, 4, "Z") @ at.inverted()
        for obj in set(bpy.data.objects) - before:
            obj.matrix_world = turn @ obj.matrix_world


def packing(u, z):
    """Sent on ahead, and labelled by somebody who knows builders."""
    raw = wood("raw", "x")
    crate(RIGHT, (1.98, 2.72), (0.04, 0.56), 0.62, raw, 4, [("KITCHEN", 0.28, 0.0145)])
    crate(RIGHT, (2.78, 3.5), (0.06, 0.62), 0.7, raw, 4, [("NOT THIS", 0.42, 0.012), ("ONE, ALBERT", 0.28, 0.0095)])
    crate(RIGHT, (2.06, 2.66), (0.08, 0.5), 1.12, raw, 3, [("THIS WAY", 0.94, 0.0105), ("UP", 0.8, 0.0105)], 0.07, 0.62)
    rng = random.Random(5)
    straw = plain("straw", (0.55, 0.4, 0.16), 0.9, 0, 0.1)
    for _ in range(120):
        x, d, t, s = rng.uniform(2.72, 3.45), rng.uniform(0.1, 0.6), rng.uniform(0, 3), rng.uniform(0.04, 0.12)
        RIGHT.rod("straw", (x, d, 0.705 + rng.uniform(0, 0.05)), (x + s * math.cos(t), d + s * math.sin(t), 0.705 + rng.uniform(0, 0.06)), 0.0018, straw, 4)


def old_window(whole):
    """Taken out of the buttery. The panes are held by nothing but their lead."""
    u, d, z = place("oldWindow")
    grey = wood("rotten", "z")
    w, h = 0.6, 0.8
    x = u[0] + 0.05
    if whole:
        frame = leaning(RIGHT, x, 0.31, math.radians(18), 0.0)
        for a, b, c, e in ((x, x + 0.05, 0, h), (x + w - 0.05, x + w, 0, h), (x + 0.05, x + w - 0.05, 0, 0.05), (x + 0.05, x + w - 0.05, h - 0.05, h)):
            frame.box("old-sash", (a, b), (-0.02, 0.022), (c, e), grey, 0.005)
        green = plain("old-glass", (0.05, 0.075, 0.06), 0.06, 0, 0.1)
        shell.lattice(frame, "old-light", (x + 0.05, x + w - 0.05, 0.05, h - 0.05), 0.0, green, 0.125, 0.18, 0.5, 5)
        # The cames are thick here: there must be something to strip.
        metal = plain("soft-lead", (0.3, 0.31, 0.33), 0.5, 0.75, 0.15)
        for o in bpy.data.objects:
            if o.name.startswith("old-light-lead"):
                o.data.materials[0] = metal
                o.scale.x, o.scale.y = 1.9, 1.5
        return
    # It has sat down on itself.
    lean = math.radians(17)
    frame = leaning(RIGHT, x, 0.31, lean, 0.0)
    skew = 0.2
    for a, b in (((0.02, 0.0), (0.02 + skew, 0.72)), ((w - 0.02, 0.0), (w - 0.02 + skew, 0.72)), ((0, 0.025), (w, 0.025)), ((skew, 0.7), (w + skew, 0.72))):
        frame.beam("old-sash", (x + a[0], 0.0, a[1]), (x + b[0], 0.0, b[1]), 0.05, 0.042, grey, 0.005)
    shards(RIGHT, "fallen-pane", (x + 0.06, x + w - 0.04), (0.24, 0.42), 0.004, 26, 0.055, plain("old-glass", (0.05, 0.075, 0.06), 0.06, 0, 0.1), 23, 0.003)


def bag():
    """Packed for longer than a night."""
    u, d, z = place("bag")
    hide, strap = plain("bag-hide", (0.12, 0.05, 0.02), 0.45, 0, 0.3), plain("strap", (0.035, 0.016, 0.009), 0.5, 0, 0.2)
    rows = []
    mu, md = (u[0] + u[1]) / 2, 0.23
    for h, wide, deep in ((0.0, 0.2, 0.125), (0.02, 0.213, 0.135), (0.14, 0.217, 0.138), (0.26, 0.2, 0.1), (0.33, 0.182, 0.045), (0.345, 0.18, 0.028)):
        ring = []
        for i in range(40):
            t = i / 40 * math.tau
            c, s = math.cos(t), math.sin(t)
            q = 4.0
            r = (abs(c) ** q + abs(s) ** q) ** (-1 / q)
            ring.append(RIGHT.world(mu + wide * r * c + rough((i * 0.4, h * 8, 1), 0.012), md + deep * r * s + rough((i * 0.4, h * 8, 6), 0.014), h + 0.004))
        rows.append(ring)
    obj = lofted("bag", rows, hide)
    m = obj.modifiers.new("smooth", "SUBSURF")
    m.levels = m.render_levels = 2
    RIGHT.box("bag-frame", (mu - 0.18, mu + 0.18), (md - 0.016, md + 0.016), (0.342, 0.36), brass(), 0.005)
    for x in (mu - 0.11, mu + 0.11):
        pts = [(x, md + 0.145, 0.02), (x, md + 0.15, 0.15), (x, md + 0.112, 0.27), (x, md + 0.05, 0.352), (x, md, 0.374), (x, md - 0.05, 0.35)]
        for a, b in zip(pts, pts[1:]):
            RIGHT.beam("bag-strap", a, b, 0.032, 0.006, strap, 0.002)
        RIGHT.box("buckle", (x - 0.022, x + 0.022), (md + 0.146, md + 0.158), (0.13, 0.175), brass(), 0.004)
    arc = [(mu + 0.075 * math.cos(t), md, 0.365 + 0.075 * math.sin(t)) for t in [k / 12 * math.pi for k in range(13)]]
    for a, b in zip(arc, arc[1:]):
        RIGHT.rod("bag-handle", a, b, 0.0095, strap, 10)
    # The good umbrella, through the straps.
    black = cloth("umbrella", (0.02, 0.022, 0.03), 200)
    RIGHT.rod("umbrella-stick", (u[0] - 0.12, md + 0.06, 0.4), (u[1] + 0.16, md + 0.05, 0.375), 0.0075, wood("oak", "x"), 10)
    RIGHT.rod("umbrella", (u[0] - 0.04, md + 0.06, 0.4), (u[1] + 0.12, md + 0.05, 0.377), 0.02, black, 12)
    hook = [(u[0] - 0.12 - 0.035 * math.sin(t), md + 0.06, 0.4 - 0.035 + 0.035 * math.cos(t)) for t in [k / 8 * math.pi for k in range(9)]]
    for a, b in zip(hook, hook[1:]):
        RIGHT.rod("umbrella-hook", a, b, 0.0085, wood("oak", "x"), 10)
