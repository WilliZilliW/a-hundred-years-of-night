"""What stands in the room: clock, shelf, hearth, table, chair and everything on them."""

import math
import random

import bpy
from kit import HEIGHT, Style, brass, cloth, glow, iron, mesh, place, plain, plaster, rough, rusty, stone, wood
from mathutils import Matrix, Vector
from shell import BACK, FLOOR, LEFT, RIGHT, chalk, courses, crumbs, door_frame, door_leaf, bent, panel


def clock(time, hour=None, pendulum=True):
    u, d, z = place("clock")
    kind = {"before": "oak", "now": "dark", "later": "rotten"}[time]
    v, h = wood(kind, "z"), wood(kind, "x")
    mid = (u[0] + u[1]) / 2
    # Plinth, trunk with a long window, hood with a cornice.
    BACK.box("plinth", u, (0, 0.32), (0.08, 0.56), v, 0.006)
    BACK.box("plinth-foot", (u[0] - 0.015, u[1] + 0.015), (0, 0.335), (0, 0.09), h, 0.012)
    panel(BACK, "plinth-panel", (u[0] + 0.05, u[1] - 0.05), (0.13, 0.51), 0.32, h)
    for i, out in enumerate((0.02, 0.008)):
        BACK.box("waist", (u[0] - out + 0.01, u[1] + out - 0.01), (0, 0.32 + out), (0.56 + i * 0.025, 0.585 + i * 0.025), h, 0.008)
    a, b = u[0] + 0.045, u[1] - 0.045
    p0, p1 = place("pendulum")[0], place("pendulum")[2]
    BACK.box("trunk-l", (a, p0[0]), (0, 0.29), (0.61, 1.64), v, 0.004)
    BACK.box("trunk-r", (p0[1], b), (0, 0.29), (0.61, 1.64), v, 0.004)
    BACK.box("trunk-back", (a, b), (0, 0.03), (0.61, 1.64), v, 0.002)
    BACK.box("trunk-low", (p0[0], p0[1]), (0.03, 0.29), (0.61, p1[0]), v, 0.004)
    BACK.box("trunk-top", (p0[0], p0[1]), (0.03, 0.29), (p1[1], 1.64), v, 0.004)
    m = 0.02
    for q in ((p0[0] - m, p0[0], p1[0] - m, p1[1] + m), (p0[1], p0[1] + m, p1[0] - m, p1[1] + m), (p0[0], p0[1], p1[0] - m, p1[0]), (p0[0], p0[1], p1[1], p1[1] + m)):
        BACK.box("window-mould", q[:2], (0.285, 0.305), q[2:], v, 0.006)
    BACK.box("hood", (u[0] + 0.012, u[1] - 0.012), (0, 0.31), (1.66, 2.17), v, 0.005)
    for i, out in enumerate((0.0, 0.014, 0.03)):
        BACK.box("cornice", (u[0] - out, u[1] + out), (0, 0.325 + out), (2.155 + i * 0.026, 2.183 + i * 0.026), h, 0.009)
    BACK.box("hood-foot", (u[0] - 0.01, u[1] + 0.01), (0, 0.335), (1.635, 1.668), h, 0.009)
    arch = [[(mid + (u[1] - u[0]) * 0.5 * (i / 20 - 0.5) * 2, dd, 2.235 + 0.075 * math.cos((i / 20 - 0.5) * math.pi) ** 0.8) for i in range(21)] for dd in (0.02, 0.34)]
    BACK.sheet("hood-arch", arch, h, 0.03)
    for x in (u[0] + 0.03, u[1] - 0.03):
        BACK.lathe("column", (x, 0.318, 1.675), [(0.018, 0), (0.018, 0.02), (0.0125, 0.03), (0.0135, 0.24), (0.0115, 0.44), (0.018, 0.455), (0.018, 0.475)], v, 14)
    dial(time, mid, hour)
    metal = brass()
    if time != "later":
        for i, x in enumerate((mid - 0.075, mid + 0.075)):
            top = 1.56
            low = 1.12 - 0.16 * i
            for k in range(int((top - low) / 0.016)):
                BACK.rod("chain", (x, 0.13, low + k * 0.016), (x + (0.003 if k % 2 else -0.003), 0.13, low + k * 0.016 + 0.013), 0.0028, metal, 5)
            BACK.lathe("weight", (x, 0.13, low - 0.2), [(0.004, 0), (0.026, 0.008), (0.028, 0.02), (0.028, 0.17), (0.02, 0.185), (0.006, 0.2)], metal, 18)
    else:
        for x, turn in ((mid - 0.07, 0), (mid + 0.06, 0)):
            # Behind the pendulum, which still has to swing past them.
            BACK.lathe("cone", (x, 0.095, p1[0]), [(0.05, 0), (0.047, 0.02), (0.02, 0.1), (0.006, 0.135), (0.001, 0.14)], metal, 18)
    if pendulum:
        BACK.rod("pendulum-rod", (mid, 0.2, 0.98), (mid, 0.2, 1.63), 0.005, metal, 8)
        BACK.lathe("bob", (mid, 0.2, 0.975), [(0.001, -0.012), (0.045, -0.009), (0.058, 0), (0.045, 0.009), (0.001, 0.012)], metal, 32, "y")
    if time == "before":
        dust_sheet(u, mid)


def dial(time, mid, hour):
    """No numbers. Three marks: a stone on a stone, a flame, an empty ring.

    At a mark the two hands lie on each other. Only before the clock runs away do they show the time. `hour` may also be
    an angle for both of them, or "gone" when they go round too fast to be seen.
    """
    _, d, z = place("dial")
    cz = (z[0] + z[1]) / 2
    face = plain("dial", (0.62, 0.54, 0.38), 0.45, 0.0, 0.18) if time != "later" else plain("old-dial", (0.36, 0.35, 0.31), 0.9, 0, 0.5)
    ink = plain("ink", (0.012, 0.009, 0.007), 0.7)
    BACK.lathe("dial", (mid, d[0] - 0.004, cz), [(0.183, 0), (0.183, 0.012), (0.001, 0.013)], face, 64, "y").scale.y = -1
    ring = [(0.178, 0), (0.178, 0.02), (0.186, 0.026), (0.195, 0.022), (0.198, 0.0)]
    BACK.lathe("bezel", (mid, d[0] - 0.004, cz), ring, brass(), 64, "y").scale.y = -1
    front = d[0] + 0.0105
    for i in range(60):
        a = i / 60 * math.tau
        r0, r1 = 0.166, 0.172 if i % 5 else 0.156
        r0, r1 = min(r0, r1), max(r0, r1)
        s, c = math.sin(a), math.cos(a)
        BACK.beam("minute", (mid + s * r0, front, cz + c * r0), (mid + s * r1, front, cz + c * r1), 0.0022 if i % 5 else 0.004, 0.0015, ink, 0)
    r = 0.118
    at = lambda angle: (mid + math.sin(math.radians(angle)) * r, cz + math.cos(math.radians(angle)) * r)
    line = lambda pts, w=0.004: [BACK.beam("mark", (p[0], front, p[1]), (q[0], front, q[1]), w, 0.002, ink, 0) for p, q in zip(pts, pts[1:]) if math.dist(p, q) > 1e-5]
    x, y = at(240)
    line([(x - 0.026, y - 0.02), (x + 0.026, y - 0.02), (x + 0.024, y), (x - 0.024, y), (x - 0.026, y - 0.02)])
    line([(x - 0.017, y + 0.002), (x + 0.018, y + 0.002), (x + 0.015, y + 0.02), (x - 0.015, y + 0.02), (x - 0.017, y + 0.002)])
    x, y = at(120)
    line([(x + 0.022 * math.cos(t), y + 0.022 * math.sin(t)) for t in [i / 28 * math.tau for i in range(29)]])
    x, y = at(0)
    pts = []
    for i in range(25):
        t = i / 24 * math.tau
        c = math.cos(t)
        w = 0.42 * math.sin(t) * (1 - 0.42 * c) * (1 if c < 0.2 else max(0.0, 1 - (c - 0.2) * 0.75))
        pts.append((x + w * 0.03, y + c * 0.03))
    line(pts)
    steel = plain("hand", (0.02, 0.022, 0.03), 0.3, 0.7)

    def hand(degrees, length, wide, tip):
        s, c = math.sin(math.radians(degrees)), math.cos(math.radians(degrees))
        BACK.beam("hand", (mid - s * 0.02, front + 0.006, cz - c * 0.02), (mid + s * length, front + 0.006, cz + c * length), wide, 0.002, steel, 0)
        BACK.beam("hand-tip", (mid + s * (length - 0.016), front + 0.006, cz + c * (length - 0.016)), (mid + s * (length - 0.004), front + 0.006, cz + c * (length - 0.004)), tip, 0.002, steel, 0)

    if hour == "gone":
        shimmer(mid, front + 0.006, cz)
    elif isinstance(hour, (int, float)):
        hand(hour, 0.074, 0.007, 0.018)
        hand(hour, 0.15, 0.0045, 0.008)
    elif hour == "tenPastTwo":
        hand(65, 0.074, 0.007, 0.018)
        hand(60, 0.15, 0.0045, 0.008)
    else:
        hand({"before": 240, "now": 0, "later": 120}[time], 0.074, 0.007, 0.018)
    BACK.lathe("boss", (mid, front, cz), [(0.011, 0), (0.01, 0.008), (0.002, 0.011)], brass(), 16, "y").scale.y = -1


def shimmer(mid, front, cz):
    """Where the hands were there is a grey film, darker in the middle, as round a wheel that turns."""
    from kit import Nodes

    n = Nodes("shimmer")
    p = n.coord.outputs["Object"]
    r = n.node("ShaderNodeVectorMath", {0: p}, operation="LENGTH").outputs[1]
    xyz = n.node("ShaderNodeSeparateXYZ", {0: p})
    angle = n.math("ARCTAN2", xyz.outputs[0], xyz.outputs[2])
    streak = n.node("ShaderNodeTexNoise", {"Vector": n.node("ShaderNodeCombineXYZ", {0: n.math("MULTIPLY", r, 90), 1: n.math("MULTIPLY", angle, 0.9)}).outputs[0], "Scale": 1.0, "Detail": 3}).outputs[0]
    # The short hand ends at half the way, so it is darker up to there.
    dark = n.math("ADD", n.value(r, 0.074, 0.08, 0.3, 0.0), n.value(r, 0.148, 0.154, 0.32, 0.0))
    dark = n.math("MULTIPLY", dark, n.value(streak, 0.3, 0.7, 0.55, 1.1))
    body = n.node("ShaderNodeBsdfDiffuse", {"Color": (0.02, 0.022, 0.03, 1)}).outputs[0]
    clear = n.node("ShaderNodeBsdfTransparent").outputs[0]
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeMixShader", {0: dark, 1: clear, 2: body}).outputs[0], out.inputs[0])
    verts = [BACK.local(0, 0, 0)] + [BACK.local(0.156 * math.sin(i / 48 * math.tau), 0, 0.156 * math.cos(i / 48 * math.tau)) for i in range(48)]
    mesh("shimmer", verts, [(0, i + 1, (i + 1) % 48 + 1) for i in range(48)], n.mat, BACK.matrix @ Matrix.Translation(BACK.local(mid, front, cz)))


def dust_sheet(u, mid):
    """Thrown over the hood and parted in front of the dial, and hanging down over the case."""
    linen = cloth("dust", (0.62, 0.57, 0.46), 240)
    grid = []
    a, b = u[0] - 0.05, u[1] + 0.05
    for j in range(46):
        t = j / 45
        row = []
        for i in range(64):
            s = i / 63
            # Up one side, over the front, down the other side, seen from above.
            x = a + (b - a) * s
            y = 1.68 - 1.62 * t
            fold = math.sin(s * 34 + 2 * math.sin(t * 2.5 + 1)) * (0.012 + 0.022 * t) + math.sin(s * 13 + 4) * 0.012
            side = max(0.0, abs(s - 0.5) * 2 - 0.86) / 0.14
            row.append((x + 0.02 * t * (s - 0.5), (0.372 + 0.05 * t + fold) * (1 - 0.72 * side**2), y + 0.028 * math.sin(s * 9) * (1 - t)))
        grid.append(row)
    BACK.sheet("dust-sheet", grid, linen, 0.003)
    over = []
    for j in range(16):
        t = j / 15
        over.append([(a - 0.01 + (b - a + 0.02) * i / 40, 0.0 + 0.37 * t + 0.006 * math.sin(i * 0.7), 2.335 + 0.014 * math.sin(i * 0.5 + t * 4) - 0.05 * abs(i / 20 - 1) ** 3) for i in range(41)])
    BACK.sheet("dust-top", over, linen, 0.003)
    for sign, x in ((-1, a), (1, b)):
        side = [[(x + sign * (0.012 * math.sin(i * 1.3 + 3 * j / 20) + 0.01), 0.02 + 0.36 * i / 20, 2.34 - (2.28) * j / 30) for i in range(21)] for j in range(31)]
        BACK.sheet("dust-side", side, linen, 0.003)
    swag = [[(a + (b - a) * i / 40, 0.376 + 0.012 * math.sin(i * 0.9), 2.335 - 0.17 * j / 8 * (0.35 + 0.65 * abs(i / 20 - 1) ** 1.5)) for i in range(41)] for j in range(9)]
    BACK.sheet("dust-swag", swag, linen, 0.003)


LEATHERS = [(0.09, 0.03, 0.015), (0.035, 0.045, 0.025), (0.05, 0.02, 0.02), (0.11, 0.065, 0.03), (0.03, 0.03, 0.045), (0.06, 0.04, 0.025), (0.14, 0.1, 0.06)]


def shelf(time):
    if time == "before":
        return
    u, d, z = place("shelf")
    kind = "dark" if time == "now" else "rotten"
    v, h = wood(kind, "z"), wood(kind, "x")
    for x in (u[0], u[1] - 0.028):
        BACK.box("side", (x, x + 0.028), d, z, v, 0.004)
    BACK.box("back", u, (0, 0.015), z, v, 0)
    BACK.box("cornice", (u[0] - 0.012, u[1] + 0.012), (0, 0.32), (z[1] - 0.05, z[1]), h, 0.01)
    BACK.box("foot", u, (0.02, 0.29), (0, 0.09), h, 0.004)
    rng = random.Random(12)
    levels = [0.09, 0.46, 0.8, 1.12, 1.42, 1.7, 1.95]
    for i, y in enumerate(levels):
        drop = 0.0
        broken = time == "later" and i in (2, 4)
        turn = (rng.choice((-1, 1)) * 0.16, "Y", ((u[0] + u[1]) / 2, 0.15, y)) if broken else None
        BACK.box("board", (u[0] + 0.028, u[1] - 0.028), (0.015, 0.285), (y - 0.02, y), h, 0.004, turn=turn)
        space = (levels[i + 1] if i + 1 < len(levels) else z[1] - 0.05) - y - 0.03
        x = u[0] + 0.032
        if broken:
            continue
        while x < u[1] - 0.07:
            w = rng.uniform(0.018, 0.05)
            tall = min(space, rng.uniform(0.62, 0.95) * space)
            if rng.random() < (0.07 if time == "now" else 0.4):
                x += rng.uniform(0.02, 0.09)
                continue
            lean = rng.uniform(-0.02, 0.02) if rng.random() < 0.85 else rng.uniform(-0.2, 0.2)
            front = rng.uniform(0.2, 0.27)
            colour = rng.choice(LEATHERS)
            mat = plain(f"leather{LEATHERS.index(colour)}", colour, 0.5, 0, 0.3)
            pivot = (x + w / 2, 0.1, y)
            BACK.box("book", (x, x + w - 0.002), (0.05, front), (y + 0.001, y + tall), mat, 0.006, turn=(lean, "Y", pivot), seed=rng.random())
            if rng.random() < 0.6 and time == "now":
                for t in (0.2, 0.78):
                    BACK.box("gilt", (x + 0.001, x + w - 0.003), (front - 0.002, front + 0.0012), (y + tall * t, y + tall * t + 0.006), brass(), 0, turn=(lean, "Y", pivot))
            x += w + abs(lean) * tall * 0.6
    if time == "later":
        crumbs(BACK, (u[0] - 0.1, u[1] + 0.2), (0.3, 0.6), 0, 26, 0.02, 15, plain("leather0", LEATHERS[0], 0.5, 0, 0.3))


def her_novel():
    """In green cloth, on the third shelf, between two that are his. It has been pulled out a little."""
    u, _, _ = place("shelf")
    x, y, tall = u[0] + 0.2, 1.12, 0.235
    for name in [o.name for o in bpy.data.objects if o.name.split(".")[0] in ("book", "gilt")]:
        o = bpy.data.objects[name]
        box = [BACK.matrix.inverted() @ o.matrix_world @ Vector(c) for c in o.bound_box]
        if y - 0.01 < min(c.z for c in box) < y + 0.25 and x - 0.012 < sum(c.x for c in box) / 8 < x + 0.052:
            bpy.data.objects.remove(o)
    green = plain("green-cloth", (0.03, 0.12, 0.055), 0.8, 0, 0.3)
    BACK.box("novel", (x, x + 0.038), (0.07, 0.286), (y + 0.001, y + tall), green, 0.005)
    for t in (0.14, 0.72, 0.8):
        BACK.box("novel", (x + 0.003, x + 0.035), (0.284, 0.2875), (y + tall * t, y + tall * t + 0.007), brass(), 0)


def hearth(time):
    """The chimney breast, with an iron basket and what is left of the fire."""
    u, _, z = place("hearth")
    o = (2.15, 2.95, 0.0, 0.92)
    skin = plaster({"before": "before", "now": "now", "later": "later"}[time])
    block = stone("wall" if time != "before" else "dressed")
    from shell import wall

    LEFT.box("breast-l", (1.5, o[0]), (-0.02, 0.29), (0, HEIGHT), block, 0)
    LEFT.box("breast-r", (o[1], 3.22), (-0.02, 0.29), (0, HEIGHT), block, 0)
    LEFT.box("breast-t", (o[0], o[1]), (-0.02, 0.29), (o[3], HEIGHT), block, 0)
    from kit import Frame

    class Out(Frame):
        """The front of the breast is a wall of its own, 30 cm into the room."""

        def local(self, x, d, y):
            return super().local(x, d + 0.3, y)

    front = Out("left")
    wall(front, "breast", [o], skin, (1.5, 3.25), step=0.05)
    LEFT.box("breast-side", (3.215, 3.25), (0, 0.3), (0, HEIGHT), skin, 0.004)
    soot = plain("soot", (0.008, 0.007, 0.006), 1.0) if time == "now" else plain("cold-soot", (0.03, 0.028, 0.026), 1.0)
    LEFT.box("fire-back", (o[0] - 0.05, o[1] + 0.05), (-0.45, -0.38), (0, 1.3), soot, 0)
    LEFT.box("cheek", (o[0] - 0.06, o[0]), (-0.42, 0.3), (0, 1.3), soot, 0)
    LEFT.box("cheek", (o[1], o[1] + 0.06), (-0.42, 0.3), (0, 1.3), soot, 0)
    # Stone surround and a heavy shelf.
    for a, b in ((o[0] - 0.17, o[0]), (o[1], o[1] + 0.17)):
        LEFT.box("jamb", (a, b), (0.28, 0.365), (0, o[3]), stone("dressed" if time == "before" else "wall"), 0.014, rough=0.003)
    LEFT.box("fire-lintel", (o[0] - 0.19, o[1] + 0.19), (0.28, 0.375), (o[3], o[3] + 0.17), stone("dressed" if time == "before" else "wall"), 0.016, rough=0.003)
    LEFT.box("mantel", (o[0] - 0.24, o[1] + 0.24), (0.28, 0.48), (1.1, 1.155), wood("dark" if time == "now" else "rotten" if time == "later" else "oak", "x"), 0.014)
    LEFT.box("hearthstone", (o[0] - 0.2, o[1] + 0.2), (0.28, 0.78), (0, 0.035), stone("hearth"), 0.012, rough=0.004)
    metal = iron()
    if time != "before":
        for i in range(9):
            x = 2.31 + i * 0.06
            LEFT.rod("grate", (x, -0.02, 0.1), (x, -0.02, 0.3), 0.008, metal, 8)
        for y in (0.11, 0.2, 0.295):
            LEFT.rod("grate-rail", (2.28, -0.02, y), (2.82, -0.02, y), 0.009, metal, 8)
        for x in (2.28, 2.82):
            LEFT.rod("grate-leg", (x, -0.02, 0.02), (x, -0.02, 0.38), 0.013, metal, 8)
            LEFT.lathe("knob", (x, -0.02, 0.38), [(0.002, 0), (0.02, 0.014), (0.02, 0.028), (0.002, 0.042)], brass(), 14)
        LEFT.box("grate-floor", (2.28, 2.82), (-0.32, -0.02), (0.09, 0.105), metal, 0.002)
        # The fender.
        for a, b in (((2.02, 0.76), (3.08, 0.76)), ((2.02, 0.76), (2.02, 0.42)), ((3.08, 0.76), (3.08, 0.42))):
            LEFT.beam("fender", (*a, 0.09), (*b, 0.09), 0.012, 0.13, metal, 0.003)
            LEFT.rod("fender-rail", (*a, 0.165), (*b, 0.165), 0.011, brass(), 10)
    rng = random.Random(17)
    if time == "now":
        for i in range(70):
            s = rng.uniform(0.018, 0.045)
            x, d, y = rng.uniform(2.32, 2.78), rng.uniform(-0.28, -0.05), 0.12 + rng.random() ** 1.6 * 0.13
            hot = rng.random()
            mat = ember() if hot < 0.62 else plain("coal", (0.012, 0.011, 0.011), 0.6)
            e = LEFT.box("coal", (x - s, x + s), (d - s, d + s), (y - s * 0.7, y + s * 0.7), mat, s * 0.4, turn=(rng.uniform(0, 3), "Z", (x, d, 0)), rough=s * 0.3, seed=i)
            if hot < 0.62:
                e.lightgroup = "fire"
        crumbs(LEFT, (2.3, 2.8), (-0.3, 0.02), 0.02, 40, 0.012, 18, plain("ash", (0.16, 0.15, 0.14), 1.0))
    if time == "later":
        crumbs(LEFT, (2.2, 2.9), (-0.3, 0.6), 0.03, 60, 0.02, 19)


def ember():
    from kit import Nodes, _cache

    if "ember" in bpy.data.materials:
        return bpy.data.materials["ember"]
    n = Nodes("ember")
    glowing = n.noise(n.place(), 26, 5, 0.65)
    heat = n.value(glowing, 0.42, 0.68)
    colour = n.ramp(heat, (0.0, (0.18, 0.012, 0.001)), (0.5, (1.0, 0.13, 0.012)), (1.0, (1.0, 0.36, 0.06)))
    e = n.node("ShaderNodeEmission", {"Color": colour, "Strength": n.math("MULTIPLY", heat, 7.0)})
    base = n.node("ShaderNodeBsdfDiffuse", {"Color": (0.02, 0.018, 0.017, 1)})
    add = n.node("ShaderNodeAddShader")
    n.tree.links.new(e.outputs[0], add.inputs[0])
    n.tree.links.new(base.outputs[0], add.inputs[1])
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(add.outputs[0], out.inputs[0])
    return n.mat


def old_mirror():
    """Silver that still shows the room, dimly, and has gone at the edges."""
    from kit import Nodes

    n = Nodes("silver")
    p = n.coord.outputs["Object"]
    xyz = n.node("ShaderNodeSeparateXYZ", {0: p})
    edge = n.math("MAXIMUM", n.math("DIVIDE", n.math("ABSOLUTE", xyz.outputs[0]), 0.4), n.math("DIVIDE", n.math("ABSOLUTE", xyz.outputs[2]), 0.45))
    bad = n.value(n.math("ADD", edge, n.math("MULTIPLY", n.math("SUBTRACT", n.noise(p, 9, 8, 0.7), 0.5), 0.9)), 0.93, 1.12)
    return n.finish(n.mix(bad, (0.44, 0.45, 0.42), (0.05, 0.045, 0.035)), n.value(bad, 0, 1, 0.05, 0.5), metal=1.0)


def mirror(time):
    if time == "before":
        return
    u, d, z = place("mirror")
    gilt = plain("gilt", (0.36, 0.22, 0.07), 0.38, 0.8, 0.35) if time == "now" else plain("old-gilt", (0.2, 0.17, 0.12), 0.9, 0, 0.4)
    glass = old_mirror() if time == "now" else plain("dead-silver", (0.16, 0.165, 0.16), 0.55, 0.4, 0.6)
    lean = (math.radians(3), "X", (0, 0.31, z[0]))
    LEFT.box("glass", u, (d[0] + 0.004, d[0] + 0.02), z, glass, 0, turn=lean)
    for i, (w, out) in enumerate(((0.075, 0.03), (0.045, 0.045), (0.018, 0.055))):
        for a, b, c, e in ((u[0] - w, u[0] + 0.01, z[0] - w, z[1] + w), (u[1] - 0.01, u[1] + w, z[0] - w, z[1] + w), (u[0], u[1], z[0] - w, z[0] + 0.01), (u[0], u[1], z[1] - 0.01, z[1] + w)):
            LEFT.box("mirror-frame", (a, b), (d[0], d[0] + out), (c, e), gilt, 0.008, turn=lean)


def mantel_things(time):
    if time != "now":
        return
    LEFT.lathe("jar", (3.02, 0.4, 1.155), [(0.03, 0), (0.045, 0.03), (0.047, 0.1), (0.03, 0.125), (0.034, 0.14)], plain("clay", (0.16, 0.08, 0.04), 0.5), 22)
    for i in range(5):
        LEFT.rod("spill", (3.02 + 0.006 * i, 0.4, 1.17), (3.0 + 0.022 * i, 0.4 + 0.012 * (i % 3), 1.36 + 0.012 * i), 0.0022, plain("spills", (0.5, 0.42, 0.28), 0.9), 5)
    LEFT.lathe("tobacco", (2.18, 0.39, 1.155), [(0.05, 0), (0.055, 0.01), (0.055, 0.11), (0.058, 0.115), (0.058, 0.13), (0.012, 0.14), (0.014, 0.16), (0.002, 0.17)], plain("lead-jar", (0.12, 0.12, 0.125), 0.45, 0.7), 24)


def inner_door(time):
    u, _, z = place("innerDoor")
    timber = {"before": "oak", "now": "dark", "later": "rotten"}[time]
    door_frame(LEFT, u, z[1], wood(timber))
    before = set(bpy.data.objects)
    door_leaf(LEFT, u, z, lambda x, y: 0.0, {"before": "oak", "now": "door", "later": "rotten"}[time], 5, seed=5)
    LEFT.lathe("handle-plate", (u[0] + 0.09, 0.03, 1.0), [(0.03, 0), (0.028, 0.006), (0.01, 0.012)], brass(), 18, "y").scale.y = -1
    ring = [(u[0] + 0.09 + 0.032 * math.sin(t), 0.05, 0.975 + 0.032 * math.cos(t)) for t in [i / 16 * math.tau for i in range(17)]]
    for a, b in zip(ring, ring[1:]):
        LEFT.rod("handle", a, b, 0.0055, brass(), 8)
    if time == "later":
        lean = Matrix.Translation(LEFT.local(u[1], 0, 0)) @ Matrix.Rotation(math.radians(-3.5), 4, "Y") @ Matrix.Rotation(math.radians(7), 4, "Z") @ Matrix.Translation(-LEFT.local(u[1], 0, 0))
        for obj in set(bpy.data.objects) - before:
            obj.matrix_world = LEFT.matrix @ lean @ LEFT.matrix.inverted() @ obj.matrix_world


def table(time):
    x, y, z = place("table")
    if time == "before":
        raw, across = wood("raw", "x"), wood("raw", "z")
        for i in range(4):
            w = (y[1] - y[0]) / 4
            FLOOR.box("trestle-board", (x[0] - 0.05 + 0.02 * (i % 2), x[1] + 0.03 * (i % 3)), (y[0] + i * w + 0.004, y[0] + (i + 1) * w - 0.004), (z[1] - 0.035, z[1]), raw, 0.004, rough=0.002, seed=i)
        for px in (x[0] + 0.25, x[1] - 0.25):
            FLOOR.box("trestle", (px - 0.04, px + 0.04), (y[0] + 0.05, y[1] - 0.05), (z[1] - 0.12, z[1] - 0.035), wood("raw", "y"), 0.005)
            for py, sy in ((y[0] + 0.15, -0.1), (y[1] - 0.15, 0.1)):
                for sx in (-0.17, 0.17):
                    FLOOR.beam("leg", (px + sx, py + sy, 0), (px + sx * 0.12, py, z[1] - 0.06), 0.06, 0.045, across)
        return
    kind = "oak" if time == "now" else "rotten"
    top = wood(kind, "x")
    for i in range(3):
        w = (y[1] - y[0]) / 3
        FLOOR.box("top", (x[0], x[1]), (y[0] + i * w + 0.001, y[0] + (i + 1) * w - 0.001), (z[1] - 0.045, z[1]), top, 0.008, rough=0.0012, seed=i)
    FLOOR.box("apron", (x[0] + 0.07, x[1] - 0.07), (y[0] + 0.07, y[0] + 0.095), (z[1] - 0.15, z[1] - 0.045), top, 0.004)
    FLOOR.box("apron", (x[0] + 0.07, x[1] - 0.07), (y[1] - 0.095, y[1] - 0.07), (z[1] - 0.15, z[1] - 0.045), top, 0.004)
    for px in (x[0] + 0.07, x[1] - 0.095):
        FLOOR.box("apron", (px, px + 0.025), (y[0] + 0.07, y[1] - 0.07), (z[1] - 0.15, z[1] - 0.045), wood(kind, "y"), 0.004)
    for px in (x[0] + 0.11, x[1] - 0.11):
        for py in (y[0] + 0.11, y[1] - 0.11):
            FLOOR.lathe("leg", (px, py, 0), [(0.03, 0), (0.045, 0.03), (0.03, 0.07), (0.028, 0.12), (0.05, 0.3), (0.055, 0.42), (0.03, 0.52), (0.045, 0.56), (0.045, 0.62)], wood(kind, "z"), 20)
            FLOOR.box("leg-top", (px - 0.045, px + 0.045), (py - 0.045, py + 0.045), (0.6, z[1] - 0.045), wood(kind, "z"), 0.004)


def on_table(time):
    top = place("table")[2][1]
    if time == "before":
        tin = plain("enamel", (0.6, 0.59, 0.54), 0.3, 0, 0.12)
        for i, (mx, my) in enumerate(((-0.3, 1.15), (0.0, 1.22), (0.3, 1.12))):
            FLOOR.lathe("mug", (mx, my, top), [(0.036, 0), (0.041, 0.004), (0.042, 0.09), (0.038, 0.09), (0.036, 0.074), (0.001, 0.073)], tin, 26)
            FLOOR.lathe("tea", (mx, my, top + 0.076), [(0.037, 0), (0.001, 0.0005)], plain("tea", (0.09, 0.028, 0.008), 0.08), 24)
            ring = [(mx + 0.042 + 0.026 * math.sin(t), my, top + 0.046 + 0.028 * math.cos(t)) for t in [k / 10 * math.pi for k in range(11)]]
            for a, b in zip(ring, ring[1:]):
                FLOOR.rod("mug-handle", a, b, 0.0045, tin, 8)
        paper = plain("plan", (0.6, 0.55, 0.42), 0.9, 0, 0.1)
        FLOOR.sheet("plan", [[(-0.62 + 0.27 * i / 8, 0.85 + 0.36 * j / 8, top + 0.003 + 0.05 * max(0, i / 8 - 0.72) ** 1.3) for i in range(9)] for j in range(9)], paper, 0.0008)
        for k in range(6):
            FLOOR.beam("plan-line", (-0.58, 0.9 + k * 0.05, top + 0.0045), (-0.44 + 0.02 * (k % 3), 0.9 + k * 0.05, top + 0.0045), 0.0014, 0.0006, plain("ink", (0.012, 0.009, 0.007), 0.7), 0)
        FLOOR.beam("rule", (0.42, 0.86, top + 0.004), (0.72, 1.02, top + 0.004), 0.03, 0.006, wood("oak", "z"), 0.001)
        FLOOR.lathe("bread", (0.58, 1.3, top), [(0.05, 0), (0.085, 0.03), (0.08, 0.06), (0.04, 0.085), (0.001, 0.09)], plain("crust", (0.32, 0.16, 0.06), 0.9, 0, 0.4), 22)
        return
    if time == "later":
        rng = random.Random(22)
        paper = plain("old-paper", (0.4, 0.38, 0.33), 1.0, 0, 0.5)
        for i in range(46):
            cx, cy = rng.gauss(0.0, 0.16), rng.gauss(1.15, 0.1)
            s, a = rng.uniform(0.05, 0.11), rng.uniform(0, 3)
            high = 0.085 * math.exp(-((cx / 0.2) ** 2) - ((cy - 1.15) / 0.13) ** 2) * rng.random()
            grid = [[(cx + math.cos(a) * p * s - math.sin(a) * q * s, cy + math.sin(a) * p * s + math.cos(a) * q * s, top + 0.004 + high + 0.02 * abs(rough((p * 2 + i, q * 2, i), 1.0))) for p in (-1, -0.5, 0, 0.5, 1)] for q in (-1, -0.5, 0, 0.5, 1)]
            FLOOR.sheet("scrap", grid, paper, 0.0008)
        for cx, cy in (place("candleA")[:2], place("candleB")[:2]):
            candlestick((sum(cx) / 2, sum(cy) / 2), top, None)
        return
    diary(top)
    for name in ("candleA", "candleB"):
        cx, cy, cz = place(name)
        candlestick((sum(cx) / 2, sum(cy) / 2), top, cz[1], "a" if name == "candleA" else "b")
    glass = plain("ink-glass", (0.02, 0.03, 0.03), 0.06)
    FLOOR.lathe("inkwell", (0.3, 1.27, top), [(0.032, 0), (0.034, 0.006), (0.034, 0.036), (0.014, 0.046), (0.014, 0.056), (0.018, 0.058)], glass, 20)
    FLOOR.rod("pen", (0.255, 1.04, top + 0.006), (0.36, 1.2, top + 0.009), 0.0038, plain("pen", (0.05, 0.02, 0.012), 0.35), 8)
    FLOOR.rod("nib", (0.241, 1.018, top + 0.005), (0.255, 1.04, top + 0.006), 0.0022, brass(), 6)
    FLOOR.lathe("saucer", (0.55, 1.05, top), [(0.03, 0), (0.05, 0.004), (0.072, 0.014), (0.07, 0.015), (0.045, 0.007), (0.001, 0.006)], plain("china", (0.55, 0.53, 0.47), 0.25, 0, 0.06), 30)
    FLOOR.beam("pipe-stem", (0.55, 1.05, top + 0.02), (0.66, 1.1, top + 0.026), 0.007, 0.007, plain("horn", (0.02, 0.015, 0.012), 0.3), 0.003)
    FLOOR.lathe("pipe-bowl", (0.545, 1.048, top + 0.011), [(0.008, 0), (0.017, 0.012), (0.018, 0.038), (0.012, 0.038), (0.01, 0.02)], wood("oak"), 16)


def diary(top):
    x, y, _ = place("diary")
    mid = (x[0] + x[1]) / 2
    leather = plain("binding", (0.07, 0.03, 0.016), 0.55, 0, 0.3)
    FLOOR.box("cover", (x[0] - 0.008, x[1] + 0.008), (y[0] - 0.008, y[1] + 0.008), (top, top + 0.006), leather, 0.003)
    page = plain("page", (0.66, 0.57, 0.39), 0.85, 0, 0.1)
    ink = plain("ink", (0.012, 0.009, 0.007), 0.7)
    curve = lambda t: 0.012 + 0.017 * math.sin(min(t, 1) * math.pi) ** 0.6 * (1 - 0.35 * t)
    rng = random.Random(33)
    for side in (-1, 1):
        half = (x[1] - x[0]) / 2
        for k in range(3):
            grid = [[(mid + side * half * i / 16 * (1 - 0.004 * k), y[0] + 0.004 * k + (y[1] - y[0] - 0.008 * k) * j / 10, top + 0.001 + curve(i / 16) * (1 - k * 0.16) + rough((i * 0.3, j * 0.3, side + k), 0.0012)) for i in range(17)] for j in range(11)]
            FLOOR.sheet("leaf", grid, page, 0.0006)
        FLOOR.box("block", (min(mid, mid + side * half * 0.985), max(mid, mid + side * half * 0.985)), (y[0] + 0.004, y[1] - 0.004), (top + 0.004, top + 0.011), page, 0.002)
        lines = 13 if side < 0 else 5
        for r in range(lines):
            py = y[1] - 0.045 - r * 0.021
            t = 0.12
            end = rng.uniform(0.82, 0.92) if r < lines - 1 else 0.45
            while t < end:
                w = rng.uniform(0.04, 0.12)
                n = max(3, int(w / 0.014))
                pts = [(mid + side * half * (1 - (t + w * k / n)) if side < 0 else mid + half * (t + w * k / n), py + rng.uniform(-0.003, 0.004), top + 0.0022 + curve(1 - (t + w * k / n) if side < 0 else t + w * k / n)) for k in range(n + 1)]
                for a, b in zip(pts, pts[1:]):
                    FLOOR.beam("word", a, b, 0.0014, 0.0008, ink, 0)
                t += w + 0.022


def candlestick(at, base, top, group=None):
    x, y = at
    metal = brass()
    FLOOR.lathe("stick", (x, y, base), [(0.052, 0), (0.056, 0.004), (0.05, 0.012), (0.022, 0.02), (0.013, 0.034), (0.02, 0.05), (0.011, 0.066), (0.012, 0.12), (0.021, 0.128), (0.021, 0.134), (0.014, 0.142), (0.017, 0.166), (0.027, 0.17), (0.027, 0.174)], metal, 32)
    if top is None:
        return
    wax = tallow(group, top)
    r = 0.0125
    sides, rows = 28, 24
    rng = random.Random(int((x + 5) * 1000))
    drips = [(rng.uniform(0, math.tau), rng.uniform(0.15, 0.8), rng.uniform(0.1, 0.2)) for _ in range(7)]
    verts, faces = [], []
    low = base + 0.165
    for j in range(rows + 1):
        t = j / rows
        for i in range(sides):
            a = i / sides * math.tau
            out = r * (1.05 - 0.08 * t)
            for angle, down, wide in drips:
                near = math.cos(a - angle)
                if t > 1 - down and near > 1 - wide:
                    out += 0.0034 * ((near - 1 + wide) / wide) ** 0.7 * (1 + 0.7 * math.exp(-(((t - 1 + down) / 0.05) ** 2)))
            dip = 0.004 * math.sin(a * 2 + 1) if j == rows else 0
            verts.append((x + out * math.cos(a), y + out * math.sin(a), low + (top - low) * t + dip))
    for j in range(rows):
        for i in range(sides):
            k = (i + 1) % sides
            faces.append((j * sides + i, j * sides + k, (j + 1) * sides + k, (j + 1) * sides + i))
    verts.append((x, y, top - 0.006))
    faces += [(rows * sides + i, rows * sides + (i + 1) % sides, len(verts) - 1) for i in range(sides)]
    body = mesh("candle", verts, faces, wax, smooth=True)
    body.lightgroup = group or ""
    FLOOR.rod("wick", (x, y, top - 0.006), (x + 0.0015, y, top + 0.01), 0.0011, plain("wick", (0.01, 0.008, 0.006), 1.0), 6)


def tallow(group, top):
    """The top of a burning candle is lit from inside."""
    from kit import Nodes

    name = f"wax-{group}-{top:.3f}"
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    n = Nodes(name)
    z = n.node("ShaderNodeSeparateXYZ", {0: n.geo.outputs["Position"]}).outputs[2]
    warm = n.value(z, top - 0.11, top + 0.004)
    strength = n.math("MULTIPLY", n.math("POWER", warm, 2.4), 1.5)
    n.finish((0.74, 0.62, 0.4), 0.45, **{"Subsurface Weight": 0.35, "Subsurface Radius": (0.02, 0.008, 0.003), "Emission Color": (1.0, 0.42, 0.1, 1), "Emission Strength": strength})
    return n.mat


def armchair(time):
    """A wing chair that has been sat in for eleven years, seen from behind."""
    x, y, z = place("armchair")
    before = set(bpy.data.objects)
    if time == "before":
        return
    hide = plain("hide", (0.05, 0.021, 0.012), 0.52, 0, 0.45) if time == "now" else plain("dead-hide", (0.16, 0.15, 0.135), 1.0, 0, 0.5)
    timber = wood("dark" if time == "now" else "rotten", "z")
    w, d = x[1] - x[0], y[1] - y[0]
    cx, cy = (x[0] + x[1]) / 2, (y[0] + y[1]) / 2
    lump = 0.028 if time == "now" else 0.05
    # Built facing +y (away from the camera), then turned towards the table.
    box = lambda n, a, b, c, **k: FLOOR.cushion(n, (cx + a[0], cx + a[1]), (cy + b[0], cy + b[1]), c, hide, lumps=lump, **k)
    box("seat-box", (-0.33, 0.33), (-0.31, 0.33), (0.2, 0.4), puff=0.15)
    if time == "now":
        box("seat", (-0.25, 0.25), (-0.22, 0.34), (0.38, 0.52), puff=0.4)
        box("back", (-0.31, 0.31), (-0.38, -0.2), (0.3, 1.02), puff=0.38, turn=(math.radians(8), "X", (0, cy - 0.3, 0.4)))
        for s in (-1, 1):
            a = sorted((s * 0.24, s * 0.37))
            box("arm", a, (-0.28, 0.32), (0.3, 0.64), puff=0.42)
            box("wing", sorted((s * 0.25, s * 0.35)), (-0.33, -0.06), (0.58, 0.99), puff=0.45, turn=(math.radians(8), "X", (0, cy - 0.3, 0.4)))
        studs = brass()
        for i in range(24):
            t = i / 23
            FLOOR.lathe("stud", (cx - 0.285 + 0.57 * t, cy - 0.395 + 0.0, 0.33), [(0.006, 0), (0.005, 0.003), (0.001, 0.005)], studs, 8, "y").scale.y = -1
    else:
        box("seat", (-0.25, 0.22), (-0.2, 0.3), (0.26, 0.4), puff=0.4)
        box("back", (-0.3, 0.3), (-0.4, -0.24), (0.2, 0.86), puff=0.38, turn=(math.radians(17), "X", (0, cy - 0.3, 0.3)))
        box("arm", (-0.37, -0.25), (-0.28, 0.3), (0.24, 0.55), puff=0.42, turn=(math.radians(10), "Y", (cx - 0.3, 0, 0.3)))
        for i in range(5):
            FLOOR.rod("spring", (cx - 0.1 + 0.06 * i, cy - 0.06, 0.36), (cx - 0.12 + 0.07 * i, cy - 0.02, 0.5 + 0.02 * (i % 2)), 0.004, rusty(), 6)
    for sx in (-0.28, 0.28):
        for sy in (-0.27, 0.28):
            FLOOR.lathe("foot", (cx + sx, cy + sy, 0), [(0.016, 0), (0.024, 0.02), (0.02, 0.05), (0.03, 0.12), (0.032, 0.22)], timber, 16)
    # A little towards the table: nobody pushes a chair in when he gets up to listen.
    turn = Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(math.radians(24 if time == "now" else 31), 4, "Z") @ Matrix.Translation((-cx, -cy, 0))
    for obj in set(bpy.data.objects) - before:
        obj.matrix_world = turn @ obj.matrix_world


def carpet(time, rug, plate):
    if time == "before":
        return
    x, y, _ = place("carpet")
    grid = [[(x[0] + (x[1] - x[0]) * i / 60, y[0] + (y[1] - y[0]) * j / 60, 0.008 + 0.006 * abs(rough((i * 0.12, j * 0.12, 1), 1.0)) + (0.012 * max(0, rough((i * 0.05, j * 0.3, 7), 1.0)))) for i in range(61)] for j in range(61)]
    FLOOR.sheet("carpet", grid, carpet_pattern(x, y) if time == "now" else cloth("dead-carpet", (0.13, 0.12, 0.11), 160), 0.006)
    if time == "later":
        return
    x, y, _ = place("rug")
    n = 56
    grid = []
    for j in range(n + 1):
        row = []
        for i in range(n + 1):
            s, t = i / n, j / n
            h = 0.02 + 0.012 * abs(rough((s * 7, t * 7, 4), 1.0))
            if rug == "hollow":
                # Something has lain here, curled up, and has just got up.
                r = math.hypot((s - 0.5) / 0.33, (t - 0.5) / 0.36)
                h += 0.03 * math.exp(-(((r - 1.05) / 0.24) ** 2)) - 0.016 * math.exp(-((r / 0.75) ** 4))
            edge = min(s, 1 - s, t, 1 - t)
            wobble = 0.03 * rough((s * 3, t * 3, 9), 1.0) if edge < 0.02 else 0
            row.append((x[0] + (x[1] - x[0]) * s + wobble, y[0] + (y[1] - y[0]) * t + wobble, max(h * min(1, edge / 0.05 + 0.25), 0.012)))
        grid.append(row)
    obj = FLOOR.sheet("rug", grid, cloth("wool", (0.3, 0.22, 0.13), 90), 0.004)
    middle = Vector((sum(x) / 2, sum(y) / 2, 0))
    obj.matrix_world = Matrix.Translation(middle) @ Matrix.Rotation(math.radians(-18), 4, "Z") @ Matrix.Translation(-middle)
    wool(obj, x, y, rug == "hollow")
    if plate:
        FLOOR.lathe("plate", (-2.05, 4.12, 0.0), [(0.07, 0.001), (0.09, 0.006), (0.135, 0.018), (0.132, 0.021), (0.09, 0.01), (0.001, 0.009)], plain("china", (0.55, 0.53, 0.47), 0.25, 0, 0.06), 40)
        dome = [[(-2.05 + 0.125 * r / 10 * math.cos(a), 4.12 + 0.125 * r / 10 * math.sin(a), 0.02 + 0.07 * (1 - (r / 10) ** 2) ** 0.6 + 0.008 * math.sin(a * 5 + r * 0.4) * (r / 10) ** 2) for a in [k / 40 * math.tau for k in range(41)]] for r in range(0, 11)]
        FLOOR.sheet("napkin", dome, cloth("napkin", (0.62, 0.6, 0.55), 280), 0.0015)


def wool(under, x, y, hollow):
    """A sheepskin: thousands of locks, pressed flat where something has slept."""
    rng = random.Random(71)
    verts, faces = [], []
    middle = Vector((sum(x) / 2, sum(y) / 2, 0))
    for _ in range(15000):
        s, t = rng.uniform(0.0, 1.0), rng.uniform(0.0, 1.0)
        # The outline of a skin, not of a towel.
        q = math.hypot((s - 0.5) / 0.5, (t - 0.5) / 0.5)
        angle = math.atan2(t - 0.5, s - 0.5)
        rim = 0.86 + 0.09 * math.cos(4 * angle + 0.7) + 0.05 * math.sin(7 * angle) + 0.03 * math.sin(13 * angle + 1)
        if q > rim:
            continue
        r = math.hypot((s - 0.5) / 0.33, (t - 0.5) / 0.36)
        press = math.exp(-((r / 0.8) ** 4)) if hollow else 0
        ridge = math.exp(-(((r - 1.05) / 0.22) ** 2)) if hollow else 0
        px, py = x[0] + (x[1] - x[0]) * s, y[0] + (y[1] - y[0]) * t
        base = 0.012 + 0.02 * ridge
        flow = 4 * noise_at(px * 3, py * 3, 1) + rng.uniform(-0.7, 0.7)
        long = rng.uniform(0.028, 0.05)
        up = (0.030 + 0.018 * ridge) * (1 - 0.8 * press) * rng.uniform(0.6, 1.1)
        co, si = math.cos(flow), math.sin(flow)
        w = 0.0045
        a = Vector((px, py, base))
        b = Vector((px + co * long * 0.45, py + si * long * 0.45, base + up))
        c = Vector((px + co * long, py + si * long, base + up * 0.55))
        side = Vector((-si, co, 0)) * w
        n = len(verts)
        verts += [a - side, a + side, b + side * 0.9, b - side * 0.9, c]
        faces += [(n, n + 1, n + 2, n + 3), (n + 3, n + 2, n + 4)]
    skin = cloth("wool", (0.34, 0.26, 0.16), 60)
    turn = Matrix.Translation(middle) @ Matrix.Rotation(math.radians(-18), 4, "Z") @ Matrix.Translation(-middle)
    mesh("locks", verts, faces, skin, turn, smooth=True)
    bpy.data.objects.remove(under)


def noise_at(a, b, c):
    from mathutils import noise

    return noise.noise(Vector((a, b, c)))


def carpet_pattern(x, y):
    """A worn red carpet with a border. The middle has been walked to the threads."""
    from kit import Nodes

    n = Nodes("carpet")
    p = n.geo.outputs["Position"]
    xyz = n.node("ShaderNodeSeparateXYZ", {0: p})
    s = n.math("DIVIDE", n.math("SUBTRACT", xyz.outputs[0], x[0]), x[1] - x[0])
    t = n.math("DIVIDE", n.math("SUBTRACT", xyz.outputs[1], y[0]), y[1] - y[0])
    fold = lambda v: n.math("SUBTRACT", 0.5, n.math("ABSOLUTE", n.math("SUBTRACT", v, 0.5)))
    edge = n.math("MINIMUM", fold(s), fold(t))
    wave = n.math("MULTIPLY", n.math("SINE", n.math("MULTIPLY", s, 88)), n.math("SINE", n.math("MULTIPLY", t, 88)))
    fine = n.noise(p, 130, 3, 0.6)
    field = n.mix(n.value(n.math("ADD", wave, n.math("MULTIPLY", fine, 0.5)), 0.55, 0.7), (0.12, 0.018, 0.014), (0.16, 0.085, 0.035))
    band = n.math("MULTIPLY", n.value(edge, 0.05, 0.055), n.math("SUBTRACT", 1.0, n.value(edge, 0.115, 0.12)))
    colour = n.mix(band, field, n.mix(n.value(wave, 0.1, 0.3), (0.018, 0.022, 0.035), (0.17, 0.1, 0.045)))
    worn = n.noise(p, 1.6, 7, 0.65)
    colour = n.mix(n.value(worn, 0.5, 0.72, 0, 0.8), colour, (0.075, 0.05, 0.034))
    return n.finish(colour, 0.98, fine, 0.6, 0.004)


def builders(looseStone):
    """What the men left lying when they went out to eat."""
    RIGHT.lathe("bucket", (2.72, 0.62, 0), [(0.09, 0), (0.1, 0.005), (0.135, 0.24), (0.14, 0.24), (0.13, 0.225), (0.105, 0.1), (0.001, 0.1)], plain("zinc", (0.34, 0.35, 0.36), 0.45, 0.7), 28)
    RIGHT.lathe("lime", (2.72, 0.62, 0.17), [(0.122, 0), (0.08, 0.012), (0.001, 0.02)], plain("lime", (0.62, 0.6, 0.55), 1.0, 0, 0.2), 24)
    RIGHT.beam("shovel", (2.86, 0.03, 1.36), (2.7, 0.6, 0.2), 0.032, 0.032, wood("raw", "z"), 0.012)
    for i in range(3):
        LEFT.cushion("sack", (3.42 + 0.05 * i, 4.12 - 0.02 * i), (0.95, 1.35), (0.01 + 0.17 * i, 0.19 + 0.17 * i), cloth("sacking", (0.34, 0.26, 0.15), 120), puff=0.45, lumps=0.05) if i < 2 else None
    for i in range(7):
        BACK.box("stack", (1.55 + 0.02 * (i % 3), 2.85 + 0.03 * (i % 2)), (0.5 + 0.16 * (i % 3), 0.64 + 0.16 * (i % 3)), (0.02 + 0.035 * (i // 3), 0.05 + 0.035 * (i // 3)), wood("raw", "x"), 0.004, seed=i)
    crumbs(RIGHT, (0.2, 2.3), (0.1, 1.4), 0, 70, 0.009, 41, plain("lime-crumb", (0.5, 0.47, 0.4), 1.0))
    rng = random.Random(44)
    for i in range(60):
        x, y, a = rng.uniform(-1.6, 1.6), rng.uniform(1.8, 4.4), rng.uniform(0, 3)
        FLOOR.beam("shaving", (x, y, 0.006), (x + math.cos(a) * 0.05, y + math.sin(a) * 0.05, 0.008), 0.012, 0.0012, wood("raw", "z"), 0)
    if looseStone:
        u, d, z = place("looseStone")
        RIGHT.box("loose", u, d, z, stone("dressed"), 0.01, rough=0.002)
        chalk(RIGHT, ["NOT", "WANTED"], ((u[0] + u[1]) / 2, (d[0] + d[1]) / 2, z[1] + 0.001), 0.056, flat=True)


def mortar(patch):
    """A bed of wet mortar where the last flag should go, with the marks of the trowel."""
    u0, u1, d0, d1 = patch
    wet = plain("wet-mortar", (0.085, 0.082, 0.074), 1.0, 0, 0.2)
    grid = [[(u0 + (u1 - u0) * i / 80, d0 + (d1 - d0) * j / 52, -0.026 + 0.004 * abs(math.sin(math.hypot(i / 80 - 0.1, j / 52 + 0.5) * 34)) ** 0.6 + rough((i * 0.2, j * 0.2, 2), 0.004)) for i in range(81)] for j in range(53)]
    RIGHT.sheet("mortar-bed", grid, wet)
    x, y = u1 - 0.1, d1 - 0.08
    RIGHT.sheet("trowel", [[(x - 0.12, y - 0.055, 0.0), (x - 0.12, y + 0.055, 0.0)], [(x + 0.06, y - 0.004, 0.0), (x + 0.06, y + 0.004, 0.0)]], plain("steel", (0.35, 0.35, 0.35), 0.25, 0.9), 0.002)
    RIGHT.rod("trowel-neck", (x - 0.12, y, 0.004), (x - 0.17, y, 0.035), 0.005, iron(), 8)
    RIGHT.rod("trowel-handle", (x - 0.17, y, 0.035), (x - 0.29, y, 0.04), 0.014, wood("oak", "x"), 12)


def rubble():
    """What a hundred years bring down."""
    crumbs(RIGHT, (1.25, 2.4), (0.05, 0.75), 0, 150, 0.014, 51)
    crumbs(RIGHT, (0.0, 2.9), (0.05, 1.6), 0, 160, 0.007, 52)
    crumbs(BACK, (0.1, 4.3), (0.05, 0.9), 0, 190, 0.009, 53)
    crumbs(LEFT, (1.9, 4.5), (0.3, 1.3), 0, 150, 0.009, 54)
    crumbs(FLOOR, (-3.4, 3.4), (0.4, 5.2), 0, 260, 0.005, 55)
    rng = random.Random(56)
    dead = plain("leaf", (0.13, 0.11, 0.085), 1.0, 0, 0.5)
    for i in range(130):
        x, y = rng.uniform(-2.5, 3.2), rng.uniform(1.0, 5.4)
        a, s = rng.uniform(0, 6), rng.uniform(0.012, 0.03)
        p = lambda q, r, h: (x + (math.cos(a) * q - math.sin(a) * r) * s, y + (math.sin(a) * q + math.cos(a) * r) * s, h * s + 0.003)
        FLOOR.sheet("dead-leaf", [[p(-1, -0.1, 0.1), p(-0.3, -0.6, 0.5), p(0.5, -0.45, 0.5), p(1.2, 0, 0.2)], [p(-1, 0.1, 0.1), p(-0.3, 0.6, 0.55), p(0.5, 0.45, 0.4), p(1.2, 0.02, 0.2)]], dead)


def face():
    """What has been looking in. It has pushed its face against the bars, so only part of it fits."""
    skin = pale()
    sides, rows = 260, 240
    # Unit head, x across, z up, y towards the room. (x, z), (width, height), how far out.
    bumps = [
        ((0.0, 0.02), (0.13, 0.30), 0.16),  # bridge of the snout
        ((0.0, -0.19), (0.25, 0.16), 0.36),  # snout, broad and blunt
        ((0.0, -0.18), (0.2, 0.085), 0.13),  # its flat end
        ((0.0, -0.33), (0.10, 0.05), -0.10),
        ((0.30, 0.135), (0.135, 0.085), -0.42),  # sockets, deep
        ((0.31, 0.28), (0.21, 0.055), 0.17),  # brows
        ((0.13, 0.25), (0.07, 0.07), 0.10),
        ((0.46, -0.02), (0.12, 0.09), 0.15),  # cheek bones
        ((0.38, -0.27), (0.12, 0.17), -0.24),  # sunk cheeks
        ((0.27, -0.12), (0.05, 0.14), -0.12),  # folds beside the snout
        ((0.0, -0.47), (0.34, 0.04), -0.34),  # the mouth, too wide
        ((0.27, -0.44), (0.07, 0.05), -0.18),
        ((0.0, -0.42), (0.25, 0.03), 0.07),  # lips
        ((0.0, -0.545), (0.22, 0.035), 0.08),
        ((0.0, -0.68), (0.17, 0.09), 0.14),  # chin
        ((0.1, -0.185), (0.045, 0.05), -0.34),  # nostrils, open to the front
        ((0.36, 0.55), (0.12, 0.22), -0.09),  # temples
        ((0.0, 0.55), (0.02, 0.25), -0.02),
    ]
    verts, faces = [], []
    for j in range(rows + 1):
        phi = math.pi * j / rows
        for i in range(sides):
            theta = math.tau * i / sides
            x, y, z = math.sin(phi) * math.sin(theta), math.sin(phi) * math.cos(theta), math.cos(phi) * 1.3
            x *= 0.74 * (1 - 0.26 * max(0, -z) ** 1.2) * (1 + 0.07 * max(0, z))
            out = 0.0
            if y > 0:
                for (bx, bz), (sx, sz), h in bumps:
                    out += h * math.exp(-(((abs(x) - bx) / sx) ** 2) - ((z - bz) / sz) ** 2)
            p = Vector((x, y * 0.9 + out * min(1, y * 2.5), z))
            # Skin that is a little too large for what is under it.
            fold = 0.02 * math.sin(26 * z + 9 * abs(x) + 3 * noise_at(x * 3, z * 3, 2)) * math.exp(-(((z - 0.42) / 0.13) ** 2)) * (1 - min(1, abs(x) * 1.6))
            fold += 0.012 * math.sin(40 * math.hypot(abs(x) - 0.3, (z - 0.13) * 1.5)) * math.exp(-((math.hypot(abs(x) - 0.3, z - 0.1) / 0.24) ** 2))
            grain = noise_at(p.x * 9, p.y * 9, p.z * 9) * 0.012 + noise_at(p.x * 4, p.y * 4, p.z * 13) * 0.016
            verts.append(p + Vector((0, 1, 0)) * fold * (y > 0) + p.normalized() * grain)
    for j in range(rows):
        for i in range(sides):
            k = (i + 1) % sides
            faces.append((j * sides + i, (j + 1) * sides + i, (j + 1) * sides + k, j * sides + k))
    size = 0.225
    # Its head is turned a little, and it looks at the table.
    at = RIGHT.matrix @ Matrix.Translation(RIGHT.local(2.29, -0.36, 1.475)) @ Matrix.Rotation(math.radians(9), 4, "Y") @ Matrix.Rotation(math.radians(4), 4, "X") @ Matrix.Rotation(math.radians(-17), 4, "Z") @ Matrix.Scale(size, 4)
    mesh("head", [Vector((v.x, -v.y, v.z)) for v in verts], faces, skin, at, smooth=True)
    wet = plain("eye", (0.006, 0.005, 0.005), 0.04)
    for x in (-0.285, 0.285):
        ball = [(0.088 * math.sin(math.pi * k / 18), -0.088 * math.cos(math.pi * k / 18)) for k in range(19)]
        e = RIGHT.lathe("eye", (0, 0, 0), [(max(r, 0.0005), h) for r, h in ball], wet, 28)
        e.matrix_world = at @ Matrix.Translation((x, -0.5, 0.125))
        # The two points of light were never a reflection.
        g = RIGHT.lathe("glint", (0, 0, 0), [(0.0005, -0.013), (0.013, 0), (0.0005, 0.013)], glow("eye-glint", (1.0, 0.72, 0.34), 7), 10)
        g.matrix_world = at @ Matrix.Translation((x + 0.012, -0.592, 0.135))
        g.lightgroup = "still"
    teeth = plain("teeth", (0.36, 0.3, 0.17), 0.35, 0, 0.3)
    for i in range(9):
        x = -0.2 + i * 0.05
        t = RIGHT.lathe("tooth", (0, 0, 0), [(0.02, 0), (0.021, 0.03), (0.012, 0.062 + 0.016 * (i % 3 == 1)), (0.001, 0.075 + 0.016 * (i % 3 == 1))], teeth, 10)
        t.matrix_world = at @ Matrix.Translation((x, -0.9 + 1.2 * x * x, -0.525))
    hand(skin)


def hand(skin):
    """Four fingers round a bar, each with one joint too many."""
    data = bpy.data.metaballs.new("hand")
    data.resolution = data.render_resolution = 0.0035
    data.threshold = 0.5
    obj = bpy.data.objects.new("hand", data)
    bpy.context.scene.collection.objects.link(obj)
    data.materials.append(skin)
    obj.matrix_world = RIGHT.matrix
    from shell import BARS

    bar = (BARS[1], -0.12)

    def limb(points, radii):
        for (a, b), (ra, rb) in zip(zip(points, points[1:]), zip(radii, radii[1:])):
            a, b = RIGHT.local(*a), RIGHT.local(*b)
            n = max(2, int((b - a).length / 0.0035))
            for k in range(n):
                e = data.elements.new()
                t = k / n
                e.co, e.radius, e.stiffness = a.lerp(b, t), (ra + (rb - ra) * t) * 1.55, 2.0

    for i in range(4):
        z = 1.36 + i * 0.026
        droop = [0.006, 0.0, 0.002, -0.008][i]
        limb(
            [(bar[0] + 0.075, -0.2, z + 0.004), (bar[0] + 0.034, -0.137, z + 0.012), (bar[0] + 0.008, -0.094, z + 0.004 + droop), (bar[0] - 0.024, -0.1, z - 0.004 + droop), (bar[0] - 0.034, -0.126, z - 0.012 + droop), (bar[0] - 0.026, -0.15, z - 0.02 + droop)],
            [0.0105, 0.0098, 0.0088, 0.0082, 0.0074, 0.005],
        )
    limb([(bar[0] + 0.08, -0.22, 1.37), (bar[0] + 0.09, -0.27, 1.4), (bar[0] + 0.1, -0.34, 1.42)], [0.024, 0.026, 0.022])
    limb([(bar[0] + 0.08, -0.22, 1.42), (bar[0] + 0.09, -0.27, 1.42)], [0.022, 0.026])


def pale():
    from kit import Nodes

    n = Nodes("pale")
    p = n.coord.outputs["Object"]
    spots, veins = n.noise(p, 7, 7, 0.65), n.noise(p, 24, 5, 0.6, 1.4)
    c = n.ramp(spots, (0.3, (0.13, 0.125, 0.125)), (0.55, (0.3, 0.3, 0.29)), (0.75, (0.42, 0.42, 0.4)))
    c = n.mix(n.value(veins, 0.55, 0.68, 0, 0.4), c, (0.2, 0.16, 0.17))
    return n.finish(c, n.value(spots, 0.3, 0.7, 0.25, 0.5), veins, 0.35, 0.004, **{"Subsurface Weight": 0.15, "Subsurface Radius": (0.01, 0.004, 0.002)})


def fat_pot(at, size=1.0, fingers=False):
    """Goose fat, in a stoneware crock with its paper cap pushed back. `fingers`: somebody has been at it."""
    x, y = at
    k = size * 0.0095
    pale, brown = plain("stoneware", (0.34, 0.27, 0.17), 0.28, 0, 0.14), plain("stoneware-dip", (0.13, 0.055, 0.022), 0.2, 0, 0.12)
    FLOOR.lathe("crock", (x, y, 0), [(r * k, h * k) for r, h in ((8.2, 0), (9.0, 0.5), (9.6, 4), (9.7, 11))], pale, 48)
    FLOOR.lathe("crock-shoulder", (x, y, 0), [(r * k, h * k) for r, h in ((9.72, 11), (9.75, 15.5), (9.2, 18.2), (7.9, 19.7), (7.6, 20.4), (8.4, 21.0), (8.5, 21.8), (7.9, 22.2), (7.2, 21.6), (7.1, 17.0))], brown, 48)
    for s in (-1, 1):
        FLOOR.cushion("crock-ear", (x + s * 9.9 * k - 1.3 * k, x + s * 9.9 * k + 1.3 * k), (y - 2.4 * k, y + 2.4 * k), (14.6 * k, 16.8 * k), brown, puff=0.45)
    fat = plain("goose-fat", (0.66, 0.6, 0.42), 0.32, 0, 0.1)
    grid = []
    for j in range(25):
        r = j / 24 * 7.15 * k
        row = []
        for i in range(49):
            a = i / 48 * math.tau
            px, py = r * math.cos(a), r * math.sin(a)
            down = 0.0
            if fingers:
                # Two of them, side by side.
                for lane in (-1.3, 1.3):
                    along, across = (px * 0.8 + py * 0.6) / k, (-px * 0.6 + py * 0.8) / k - lane
                    down += 0.85 * k * math.exp(-((across / 0.95) ** 2)) * (1 if -3.5 < along < 4 else math.exp(-((abs(along - 0.25) - 3.75) ** 2)))
            row.append((x + px, y + py, 20.2 * k + 0.5 * k * rough((px / k * 0.4, py / k * 0.4, 5), 1.0) - down))
        grid.append(row)
    FLOOR.sheet("fat", grid, fat)
    # The paper, with the string that had held it, has been turned back over the rim.
    paper = plain("cap-paper", (0.5, 0.43, 0.3), 0.95, 0, 0.2)
    sheet = [[(x + (7.2 + 4.6 * t) * k * math.cos(a), y + (7.2 + 4.6 * t) * k * math.sin(a), (22.3 + 1.1 * math.sin(t * 3) - 7.5 * t**1.8 + 0.5 * math.sin(a * 11) * t) * k) for a in [0.4 + 2.5 * i / 40 for i in range(41)]] for t in [j / 10 for j in range(11)]]
    FLOOR.sheet("cap", sheet, paper, 0.0008)
