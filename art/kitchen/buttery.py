"""The cold larder behind the kitchen, with its three bars."""

import math
import random

import shell
from kit import cloth, iron, place, plain, plaster, rough, rusty, stone, wood
from tools import coat, lead, limewash, pen, shards

# The middle one is the last that the builders set.
BARS = (0.95, 1.2, 1.45)
DEEP = -0.17


def buttery(time, see, frame, long=2.4):
    skin = {"before": plaster("before"), "now": limewash("old"), "later": plaster("later")}[time]
    u, _, z = place("bars")
    o = (*u, *z)
    if time != "later":
        shell.wall(frame, "larder", [o], skin, (-0.02, long + 0.02))
    else:
        outside = lambda x, y: max(o[0] - x, x - o[1], o[2] - y, y - o[3]) + 0.01
        coat(frame, "larder", (-0.02, long + 0.02), (0, 2.75), skin, lambda x, y: min(0.36 - worn(x, y), outside(x, y)), 0.016, 0.011)
        shell.courses(frame, "larder-old", (-0.02, long + 0.02), (0.4, 2.75), stone("wall"), (-0.25, -0.022), holes=[(u[0] - 0.03, u[1] + 0.03, z[0], z[1] + 0.03)], seed=15)
    joints = plain("joints", (0.3, 0.27, 0.22) if time == "before" else (0.055, 0.052, 0.046), 1.0)
    for a, b, c, e in ((-0.4, u[0] - 0.05, -0.1, 2.9), (u[1] + 0.05, long + 0.4, -0.1, 2.9), (u[0] - 0.05, u[1] + 0.05, -0.1, z[0] - 0.12), (u[0] - 0.05, u[1] + 0.05, z[1] + 0.12, 2.9)):
        frame.box("larder-solid", (a, b), (-0.36, -0.045), (c, e), joints, 0)
    window(time, frame, u, z, skin)
    bars(time, see["bar"], frame, z[0], z[1])
    # The sides, the roof and the floor.
    for a, b in ((-0.12, 0.0), (long, long + 0.12)):
        frame.box("larder-side", (a, b), (-0.05, 1.75), (-0.1, 2.76), skin, 0)
    frame.box("larder-roof", (-0.1, long + 0.1), (-0.1, 1.8), (2.75, 2.8), wood({"before": "raw", "now": "dark", "later": "rotten"}[time], "y"), 0)
    rng = random.Random(2)
    for i in range(5):
        for j in range(4):
            frame.box("larder-flag", (i * 0.48 + 0.004, i * 0.48 + 0.476), (j * 0.45 + 0.004, j * 0.45 + 0.446), (-0.1, rng.uniform(-0.004, 0.002)), stone("flag"), 0.009, seed=i * 7 + j)
    slab(time, frame, long)
    if time == "before":
        chalk_note(frame)
        if see["ladle"]:
            ladle(frame)
        fresh(frame)
    if time == "later":
        rot(frame, see["bar"], u, z)


def worn(x, y):
    return rough((x * 0.9, y * 0.9, 23), 1.0) + 0.35 * rough((x * 4, y * 4, 23), 1.0) + (0.5 * math.exp(-(((x - 0.35) / 0.3) ** 2) - ((y - 1.9) / 0.5) ** 2))


def window(time, frame, u, z, skin):
    """High and small. The sill slopes, so that nothing can stand on it."""
    t, deep = 0.12, 0.34
    frame.box("sill-l", (u[0] - t, u[0]), (-deep, -0.002), (z[0] - t, z[1] + t), skin, 0.006)
    frame.box("sill-r", (u[1], u[1] + t), (-deep, -0.002), (z[0] - t, z[1] + t), skin, 0.006)
    frame.box("sill-t", u, (-deep, -0.002), (z[1], z[1] + t), skin, 0.006)
    frame.box("sill", (u[0] - 0.04, u[1] + 0.04), (-deep, 0.03), (z[0] - 0.09, z[0]), stone("dressed" if time == "before" else "hearth"), 0.012, rough=0.003)


def collar(frame, x, z, up, neat=True):
    """Lead that was poured round the foot, or the head, of a bar."""
    r = 0.034 if neat else 0.042
    profile = [(r, 0.0), (r * 0.97, 0.007), (r * 0.7, 0.014), (0.0145, 0.019), (0.0145, 0.02)]
    if not neat:
        profile = [(r * 1.05, 0.0), (r, 0.008), (r * 0.62, 0.019), (0.02, 0.027), (0.0145, 0.03)]
    obj = frame.lathe("collar", (x, DEEP, z), profile if up else [(q, -h) for q, h in profile], lead(), 26)
    if not neat:
        obj.scale = (1.15, 0.92, 1)
        for i, (dx, dy, s) in enumerate(((0.055, 0.03, 0.012), (0.03, 0.075, 0.008), (-0.06, 0.055, 0.007), (0.085, 0.07, 0.005))):
            frame.lathe("drop", (x + dx, DEEP + dy, z), [(s, 0), (s * 0.8, s * 0.35), (0.001, s * 0.5)], lead(), 14)


def bars(time, state, frame, low, high):
    metal = plain("new-bar", (0.075, 0.075, 0.08), 0.42, 0.85, 0.15) if time == "before" else rusty() if time == "later" else iron()
    for i, x in enumerate(BARS):
        middle = i == 1
        if middle and state == "fallen":
            for y, s in ((low, 1), (high, -1)):
                frame.lathe("empty-hole", (x, DEEP, y + 0.0006 * s), [(0.029, 0), (0.001, 0.0004 * s)], plain("hole", (0.004, 0.004, 0.004), 1.0), 22)
                frame.lathe("polished", (x, DEEP, y + 0.0002 * s), [(0.046, 0), (0.001, 0.0002 * s)], plain("polished", (0.3, 0.3, 0.29), 0.3, 0, 0.1), 24)
            continue
        lean = 0.02 if middle and state == "wedged" else 0.0
        frame.rod("larder-bar", (x, DEEP, low - 0.01), (x + lean, DEEP, high + 0.01), 0.0145, metal, 16)
        if middle and state == "wedged":
            frame.lathe("loose-hole", (x, DEEP, low + 0.0006), [(0.034, 0), (0.001, 0.0004)], plain("hole", (0.004, 0.004, 0.004), 1.0), 22)
            frame.beam("wedge", (x + 0.021, DEEP + 0.012, low - 0.01), (x + 0.044, DEEP + 0.03, low + 0.105), 0.03, 0.022, wood("raw", "z"), 0.003)
            continue
        neat = not middle
        collar(frame, x, low, True, neat)
        collar(frame, x, high, False, True)
        if middle and time == "later":
            rng = random.Random(4)
            bright = plain("bright", (0.5, 0.48, 0.44), 0.3, 0.9)
            for _ in range(34):
                a = rng.uniform(0.3, 2.8)
                y = low + 0.05 + abs(rng.gauss(0, 0.045))
                q = 0.0149
                frame.rod("scratch", (x + q * math.cos(a), DEEP + q * math.sin(a), y), (x + q * math.cos(a + 0.5), DEEP + q * math.sin(a + 0.5), y + rng.uniform(-0.012, 0.012)), 0.0011, bright, 4)


def slab(time, frame, long):
    u, d, z = place("slab")
    grey = stone("dressed" if time == "before" else "hearth")
    for a, b in ((0.0, 1.17), (1.18, long)):
        frame.box("slab", (a, b), (0.0, d[1]), z, grey, 0.014, rough=0.004, seed=a)
    brick = plain("brick", (0.32, 0.12, 0.065) if time != "later" else (0.2, 0.13, 0.1), 0.95, 0, 0.4)
    for x in (0.05, 1.05, 2.05):
        for j in range(9):
            for k in range(3):
                w = 0.1
                frame.box("brick", (x + k * w + 0.003, x + k * w + w - 0.003), (0.08, 0.5), (j * 0.087 + 0.004, j * 0.087 + 0.083), brick, 0.006, rough=0.002, seed=j * 5 + k)


def chalk_note(frame):
    """White chalk would not show on new plaster, so the builders have used red."""
    red = plain("primer", (0.3, 0.045, 0.025), 1.0, 0, 0.35)
    for i, line in enumerate(("OUT OF LEAD.", "MORTAR FOR THIS ONE.")):
        pen(frame, line, (1.2, 0.0085, 1.215 - 0.085 * i), 0.0098, red, shell.STROKES, 0.75, 1.7, 3.2, "CENTER", 0.16)
    # An arrow, so that nobody can mistake which one. It runs up over the front of the sill.
    for a, b in (((1.2, 1.318), (1.2, 1.385)), ((1.2, 1.385), (1.178, 1.36)), ((1.2, 1.385), (1.222, 1.36))):
        frame.beam("arrow", (a[0], 0.0315, a[1]), (b[0], 0.0315, b[1]), 0.0075, 0.003, red, 0)


def ladle(frame, full=False):
    """`full`: with melted lead in it, as bright as a mirror."""
    u, d, z = place("ladle")
    metal = plain("ladle-iron", (0.045, 0.043, 0.042), 0.45, 0.85, 0.3)
    x, y = u[0] + 0.085, 0.29
    frame.lathe("bowl", (x, y, z[0]), [(0.012, 0.0), (0.045, 0.004), (0.068, 0.026), (0.075, 0.05), (0.072, 0.05), (0.062, 0.028), (0.03, 0.013), (0.001, 0.012)], metal, 34)
    frame.lathe("skin", (x, y, z[0] + 0.0125), [(0.058, 0.012), (0.03, 0.002), (0.001, 0.0015)], lead(), 30)
    if full:
        frame.lathe("melted", (x, y, z[0] + 0.038), [(0.0665, 0), (0.06, 0.0025), (0.001, 0.003)], plain("melted-lead", (0.86, 0.87, 0.9), 0.04, 1.0, 0.0), 40)
    frame.beam("handle", (x + 0.066, y, z[0] + 0.044), (u[1] - 0.05, y - 0.03, z[0] + 0.016), 0.02, 0.008, metal, 0.003)
    hook = [(u[1] - 0.05 + 0.022 * math.sin(t), y - 0.03 - 0.018 + 0.018 * math.cos(t), z[0] + 0.012) for t in [k / 8 * math.pi for k in range(9)]]
    for a, b in zip(hook, hook[1:]):
        frame.rod("handle-hook", a, b, 0.005, metal, 8)


def fresh(frame):
    """What the masons have left in here."""
    raw = wood("raw", "x")
    frame.box("float", (1.72, 1.98), (0.24, 0.35), (0.86, 0.878), raw, 0.004)
    frame.box("float-grip", (1.79, 1.91), (0.28, 0.31), (0.878, 0.912), raw, 0.008)
    shell.crumbs(frame, (0.9, 1.9), (0.1, 0.55), 0.86, 40, 0.005, 33, plain("lime-crumb", (0.5, 0.47, 0.4), 1.0))
    for k in range(9):
        a = random.Random(k)
        frame.lathe("lead-drop", (a.uniform(0.86, 1.6), a.uniform(0.06, 0.4), 0.86), [(0.009, 0), (0.007, 0.003), (0.001, 0.0045)], lead(), 12)
    rag = [[(2.06 + 0.24 * i / 14, 0.12 + 0.3 * j / 14, 0.866 + 0.03 * abs(rough((i * 0.5, j * 0.5, 3), 1.4))) for i in range(15)] for j in range(15)]
    frame.sheet("rag", rag, cloth("sacking", (0.34, 0.26, 0.15), 120), 0.003)


def rot(frame, state, u, z):
    shell.crumbs(frame, (0.05, 2.35), (0.02, 0.58), 0.86, 90, 0.007, 91)
    shell.crumbs(frame, (0.0, 2.4), (0.6, 1.6), 0, 90, 0.012, 92)
    clay = plain("dead-clay", (0.24, 0.17, 0.12), 0.9, 0, 0.3)
    frame.lathe("crock", (0.24, 0.3, 0.86), [(0.09, 0), (0.12, 0.05), (0.125, 0.16), (0.1, 0.215), (0.11, 0.235), (0.1, 0.235), (0.09, 0.2), (0.002, 0.1)], clay, 30)
    shards(frame, "crock-shard", (0.42, 0.66), (0.2, 0.5), 0.862, 9, 0.05, clay, 93, 0.008)
    frame.lathe("dish", (2.1, 0.32, 0.86), [(0.07, 0), (0.09, 0.008), (0.16, 0.05), (0.165, 0.056), (0.09, 0.018), (0.002, 0.014)], plain("old-china", (0.5, 0.5, 0.48), 0.5, 0, 0.3), 34)
    leaf = plain("leaf", (0.13, 0.11, 0.085), 1.0, 0, 0.5)
    rng = random.Random(94)
    for _ in range(60):
        x, d = rng.gauss(1.3, 0.45), rng.uniform(0.02, 0.56)
        if not 0.05 < x < 2.35:
            continue
        a, s = rng.uniform(0, 6), rng.uniform(0.012, 0.026)
        p = lambda q, r, h: (x + (math.cos(a) * q - math.sin(a) * r) * s, d + (math.sin(a) * q + math.cos(a) * r) * s, 0.862 + h * s)
        frame.sheet("dead-leaf", [[p(-1, -0.1, 0.1), p(-0.3, -0.6, 0.5), p(0.5, -0.45, 0.5), p(1.2, 0, 0.2)], [p(-1, 0.1, 0.1), p(-0.3, 0.6, 0.55), p(0.5, 0.45, 0.4), p(1.2, 0.02, 0.2)]], leaf)
    if state == "fallen":
        fallen(frame)


def fallen(frame):
    """The middle bar, and what she takes off when she needs both hands."""
    u, d, z = place("fallenBar")
    top = 0.861
    a, b = (u[0] + 0.05, 0.36, top + 0.017), (u[1] - 0.02, 0.27, top + 0.0145)
    frame.rod("fallen-bar", a, b, 0.0145, rusty(0.5), 16)
    crust = plain("mortar", (0.5, 0.48, 0.43), 1.0, 0, 0.35)
    way = [(b[i] - a[i]) for i in range(3)]
    at = lambda t: tuple(a[i] + way[i] * t for i in range(3))
    for k in range(16):
        r = random.Random(k)
        c = at(r.uniform(-0.02, 0.11))
        s = r.uniform(0.008, 0.016)
        frame.box("crust", (c[0] - s, c[0] + s), (c[1] - s + r.uniform(-0.012, 0.012), c[1] + s), (top, top + 0.022 + r.uniform(0, 0.012)), crust, 0.004, rough=0.005, seed=k)
    shell.crumbs(frame, (u[0] - 0.03, u[0] + 0.2), (0.26, 0.46), top, 44, 0.004, 95, crust)
    glasses(frame)


def glasses(frame):
    """A pair of spectacles, folded. Both glasses are whole. No dust has been let near them."""
    u, d, z = place("spectacles")
    wire = plain("spectacle-wire", (0.42, 0.33, 0.16), 0.35, 0.9, 0.1)
    glass = plain("spectacle-glass", (0.5, 0.56, 0.58), 0.05, 0.0, 0.0)
    x, y, top = sum(u) / 2, sum(d) / 2 + 0.01, 0.862
    lens = lambda cx, t: (cx + 0.021 * math.cos(t), y + 0.004, top + 0.018 + 0.0155 * math.sin(t))
    tilt = lambda p: (p[0], p[1] - (p[2] - top) * 0.55, p[2])
    for cx in (x - 0.031, x + 0.031):
        ring = [tilt(lens(cx, k / 28 * math.tau)) for k in range(29)]
        for a, b in zip(ring, ring[1:]):
            frame.rod("wire", a, b, 0.0017, wire, 6)
        frame.sheet("lens", [[tilt((cx, y + 0.004, top + 0.018))] * 29, ring], glass, smooth=False)
    bridge = [tilt((x - 0.01 + 0.02 * k / 8, y + 0.004, top + 0.021 + 0.006 * math.sin(k / 8 * math.pi))) for k in range(9)]
    for a, b in zip(bridge, bridge[1:]):
        frame.rod("wire", a, b, 0.0017, wire, 6)
    for s in (-1, 1):
        a = tilt((x + s * 0.053, y + 0.004, top + 0.02))
        frame.rod("wire", a, (x + s * 0.052, y - 0.012, top + 0.018), 0.0017, wire, 6)
        frame.rod("arm", (x + s * 0.052, y - 0.012, top + 0.018), (x - s * 0.048, y - 0.02 - 0.004 * s, top + 0.008), 0.0016, wire, 6)
