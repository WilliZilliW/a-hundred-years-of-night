"""The empty bedroom. It has been ready for a guest for eleven years."""

import contextlib
import math
import random

import borrow
import kit

kit.LAYOUT = borrow.LAYOUT  # Before anything is measured.

import bpy
import shell
import things
from kit import Nodes, Style, brass, cloth, glow, iron, material, pane, place, plain, plaster, rough, rusty, stone, wood
from mathutils import Matrix, Vector
from plants import Growth, climb
from shapes import bell, leaning, lofted, nails, pen, shards

BACK, RIGHT, LEFT, FLOOR = shell.BACK, shell.RIGHT, shell.LEFT, shell.FLOOR
TOP = borrow.LAYOUT["height"]
HOLE = (0.86, 1.64, 3.86, 4.52)  # The hatch in the ceiling, right over the rungs.
GRATE = (2.28, 2.82, 0.0, 0.74)


def hole(name):
    u, _, z = place(name)
    return (*u, *z)


WINDOW, DOOR = hole("window"), hole("stairDoor")


@material
def paper():
    """Wallpaper that was chosen to please a guest: stripes, and a sprig between them. It has gone brown from above."""
    n = Nodes("wallpaper")
    split = n.node("ShaderNodeSeparateXYZ", {0: n.coord.outputs["Object"]})
    u, z = split.outputs[0], split.outputs[2]
    wave = lambda v, long, shift=0.0: n.math("SUBTRACT", n.math("FRACT", n.math("ADD", n.math("DIVIDE", v, long), shift)), 0.5)
    stripe = n.math("ABSOLUTE", wave(u, 0.21))
    # Every other sprig hangs half a step lower.
    row = n.math("MULTIPLY", n.math("FLOOR", n.math("DIVIDE", u, 0.21)), 0.5)
    a, b = n.math("MULTIPLY", wave(u, 0.21), 0.21), n.math("MULTIPLY", n.math("SUBTRACT", n.math("FRACT", n.math("ADD", n.math("DIVIDE", z, 0.26), row)), 0.5), 0.26)
    far = n.math("SQRT", n.math("ADD", n.math("MULTIPLY", a, a), n.math("MULTIPLY", b, b)))
    petals = n.math("ADD", 0.022, n.math("MULTIPLY", 0.011, n.math("COSINE", n.math("MULTIPLY", n.math("ARCTAN2", a, b), 5.0))))
    p = n.geo.outputs["Position"]
    large, small, fine = n.noise(p, 0.8, 6, 0.62, 0.6), n.noise(p, 5, 8, 0.65), n.noise(p, 55, 5, 0.6)
    colour = n.ramp(large, (0.3, (0.145, 0.118, 0.072)), (0.7, (0.25, 0.212, 0.138)))
    band = n.mix(0.55, colour, (0.13, 0.072, 0.048))
    colour = n.mix(n.value(stripe, 0.36, 0.39), colour, band)
    colour = n.mix(n.math("MULTIPLY", n.value(n.math("SUBTRACT", petals, far), 0.0, 0.006), 0.6), colour, (0.085, 0.07, 0.034))
    brown = n.value(n.math("ADD", n.geo.outputs["Position"] and n.node("ShaderNodeSeparateXYZ", {0: p}).outputs[2], n.math("MULTIPLY", large, 1.5)), 2.3, 3.5, 0, 0.75)
    colour = n.mix(brown, colour, (0.045, 0.033, 0.018))
    colour = n.mix(n.value(small, 0.58, 0.74, 0, 0.5), colour, (0.075, 0.056, 0.03))
    return n.finish(colour, 0.9, n.math("ADD", small, n.math("MULTIPLY", fine, 0.2)), 0.16, 0.006)


def paint(time):
    """What the woodwork is painted with. It was white once."""
    return {"before": wood("raw", "z"), "now": plain("old-paint", (0.3, 0.265, 0.185), 0.5, 0, 0.16), "later": wood("rotten", "z")}[time]


def room(time, see):
    walls(time)
    boards(time, see)
    ceiling(time)
    window(time, see["window"] if time != "before" else "empty")
    grate(time)
    crank(time)
    rungs(time)
    stairs(time)
    if time == "before":
        laths()
        if see["box"]:
            bell_box()
    else:
        bedstead(time)
    if see.get("sack"):
        sack(time)
    if see.get("ends"):
        ends()
    if time == "later":
        fallen(see["window"])


# Walls


def walls(time):
    mat = {"before": plaster("before"), "now": paper(), "later": plaster("later")}[time]
    under = {"before": None, "now": None, "later": stone("wall")}[time]
    gone = (lambda seed: lambda u, z: rough((u * 0.9, z * 0.9, seed), 1.0) + 0.35 * rough((u * 4, z * 4, seed), 1.0) > 0.36) if time == "later" else (lambda seed: None)
    spans = ((BACK, "back", [WINDOW], 3.9, 23), (RIGHT, "right", [DOOR], 4.3, 28), (LEFT, "left", [GRATE], 4.3, 34))
    joints = plain("joints", (0.3, 0.27, 0.22) if time == "before" else (0.055, 0.052, 0.046), 1.0)
    grow = lambda o, s: (o[0] - s, o[1] + s, o[2] - s if o[2] > 0 else -0.2, o[3] + s)
    for frame, name, holes, long, seed in spans:
        shell.wall(frame, name, holes, mat, (-0.1, long), (0, TOP), gone=gone(seed))
        if under:
            shell.courses(frame, "old", (-0.1, long), (0, TOP), under, (-0.25, -0.022), holes=[grow(o, 0.03) for o in holes], seed=seed)
        solid(frame, joints, [grow(o, 0.05) for o in holes])
    if time == "later":
        with faded():
            tatters()
    trim = paint(time)
    if time != "before":
        for frame, pieces in ((BACK, ((0.0, 3.8),)), (RIGHT, ((0.0, DOOR[0] - 0.1), (DOOR[1] + 0.1, 4.2))), (LEFT, ((0.0, 2.05), (3.05, 4.2)))):
            for a, b in pieces:
                frame.box("skirting", (a, b), (-0.01, 0.02), (0, 0.14), trim, 0.007)
    # What is never seen gives the light back.
    for x in (-5.3, 5.3):
        FLOOR.box("near-wall", (x - 0.1, x + 0.1), (-2.7, 1.5), (0, TOP), mat, 0)
    FLOOR.box("behind", (-5.4, 5.4), (-2.8, -2.6), (0, TOP), mat, 0)


@contextlib.contextmanager
def faded():
    """What is made in here has kept something of its colour, and the dust has not settled on it."""
    dust, grey, cache = Style.dust, Style.grey, dict(kit._cache)
    Style.dust, Style.grey = 0.25, 0.4
    kit._cache.clear()
    try:
        yield
    finally:
        Style.dust, Style.grey = dust, grey
        kit._cache.clear()
        kit._cache.update(cache)


def solid(frame, mat, holes):
    """Closes the wall behind the paper, but not where there is an opening."""
    us = sorted({-0.5, 5.0, *[v for h in holes for v in h[:2]]})
    zs = sorted({-0.2, TOP + 0.2, *[v for h in holes for v in h[2:]]})
    for a, b in zip(us, us[1:]):
        for c, e in zip(zs, zs[1:]):
            mu, mz = (a + b) / 2, (c + e) / 2
            if not any(h[0] < mu < h[1] and h[2] < mz < h[3] for h in holes):
                frame.box("solid", (a, b), (-0.4, -0.045), (c, e), mat, 0)


def tatters():
    """Strips of wallpaper that have let go of the wall, and hang from what still holds."""
    rng = random.Random(91)
    # It still has its stripes. The underside has never seen the light.
    faded = paper()
    for frame, u, z, long, wide in ((BACK, 0.25, 2.3, 1.1, 0.34), (BACK, 1.02, 2.42, 0.7, 0.26), (BACK, 2.62, 2.36, 0.85, 0.3), (RIGHT, 1.5, 2.4, 1.3, 0.4), (LEFT, 3.98, 2.38, 1.5, 0.26), (LEFT, 3.1, 2.45, 0.8, 0.28)):
        grid = []
        curl, sway = rng.uniform(2.2, 3.6), rng.uniform(-0.12, 0.12)
        for j in range(34):
            t = j / 33
            # It has let go from below, and rolls itself up where nothing holds it.
            fall = max(t - 0.15, 0) / 0.85
            roll = fall**2 * 4.2
            row = []
            for i in range(17):
                s = i / 16 - 0.5
                edge = 0.05 * rough((i * 0.9, j * 0.35, u * 7), 1.0) * (abs(s) * 2) ** 3
                torn = 0.16 * rough((i * 0.55, 3, u * 5), 1.0) * t**3 + 0.05 * rough((i * 1.1, 9, u), 1.0) * (1 - t) ** 3
                out = 0.012 + 0.05 * fall + 0.1 * (1 - math.cos(roll)) * fall + 0.07 * fall * math.cos(s * curl * 2)
                row.append((u + s * wide * (1 - 0.3 * t) + edge + sway * fall, out, z - long * (t - 0.16 * fall * math.sin(roll) * 0.5) + torn))
            grid.append(row)
        frame.sheet("tatter", grid, faded, 0.0015)


def boards(time, see):
    """Wide boards, from the window towards whoever comes in."""
    kind = {"before": "raw", "now": "door", "later": "rotten"}[time]
    mat = wood(kind, "y")
    rng = random.Random(62)
    FLOOR.box("under-floor", (-6, 6), (-3.5, 6), (-0.3, -0.06), plain("under-floor", (0.01, 0.01, 0.01), 1.0), 0)
    x = -5.0
    while x < 5.0:
        w = rng.uniform(0.17, 0.26)
        y = -2.8 - rng.uniform(0, 1.5)
        while y < 5.0:
            long = rng.uniform(1.8, 3.4)
            lift = rng.uniform(-0.003, 0.001)
            sag = rng.random() ** 8 * 0.05 if time == "later" else 0
            FLOOR.box("floor-board", (x + 0.0025, x + w - 0.0025), (y + 0.002, y + long - 0.002), (-0.05, lift - sag), mat, 0.004, rough=0.0012, seed=rng.random())
            y += long
        x += w
    if time == "later" and see["window"] == "broken":
        with faded():
            scratches()


def scratches():
    """Four of them side by side, from the window to the stairs. They go through the dust and into the wood."""
    rng = random.Random(63)
    cut, raw = glow("cut", (0.0, 0.0, 0.0), 0.0), plain("raw-wood", (0.34, 0.25, 0.15), 1.0, 0, 0.3)
    for k in range(4):
        pieces, line = [], []
        for i in range(90):
            t = i / 89
            x = -0.15 + 2.4 * t + 0.008 * math.sin(i * 0.5 + k * 2)
            y = 4.3 - 0.5 * math.sin(t * 2.6) - 0.062 * k + 0.008 * math.sin(i * 0.37 + k)
            deep = max(0.25, 0.65 + 0.5 * math.sin(i * 0.23 + k * 1.1) + rng.uniform(-0.2, 0.2)) * min(i / 8, (89 - i) / 8, 1)
            line.append((x, y, deep))
            if rng.random() < 0.05 and len(line) > 4:
                pieces.append(line)
                line = []
        for line in (*pieces, line):
            if len(line) > 2:
                FLOOR.sheet("splinters", [[(x, y - 0.011 * w, 0.002), (x, y + 0.009 * w, 0.002)] for x, y, w in line], raw)
                FLOOR.sheet("scratch", [[(x, y - 0.0055 * w, 0.003), (x, y + 0.0055 * w, 0.003)] for x, y, w in line], cut)


def ceiling(time):
    kind = {"before": "raw", "now": "dark", "later": "rotten"}[time]
    skin = plaster({"before": "before", "now": "now", "later": "later"}[time])
    x0, x1, y0, y1 = HOLE
    e = 0.02  # The frame stands a little inside it: two faces in the same place come out black.
    for n, (u, d) in enumerate((((-6, x0 - e), (-3, 5.0)), ((x1 + e, 6), (-3, 5.0)), ((x0 - e, x1 + e), (-3, y0 - e)), ((x0 - e, x1 + e), (y1 + e, 5.0)))):
        FLOOR.box("ceiling", u, d, (TOP, TOP + 0.06), skin, 0, seed=n)
    timber = wood(kind, "x")
    for y in (-0.4, 1.0, 2.4):
        FLOOR.box("beam", (-5.6, 5.6), (y, y + 0.2), (TOP - 0.16, TOP + 0.02), timber, 0.014, rough=0.006)
    side = wood(kind, "z")
    for u, d in (((x0 - 0.05, x0), (y0 - 0.05, y1 + 0.05)), ((x1, x1 + 0.05), (y0 - 0.05, y1 + 0.05)), ((x0, x1), (y0 - 0.05, y0)), ((x0, x1), (y1, y1 + 0.05))):
        FLOOR.box("hatch-frame", u, d, (TOP - 0.03, TOP + 0.36), side, 0.005)
    FLOOR.box("loft", (-6, x0 - 0.05), (-3, 5.0), (TOP + 0.3, TOP + 0.36), plain("dark", (0.01, 0.01, 0.01), 1.0), 0)
    FLOOR.box("loft", (x1 + 0.05, 6), (-3, 5.0), (TOP + 0.3, TOP + 0.36), plain("dark", (0.01, 0.01, 0.01), 1.0), 0)
    FLOOR.box("loft", (x0 - 0.05, x1 + 0.05), (-3, y0 - 0.05), (TOP + 0.3, TOP + 0.36), plain("dark", (0.01, 0.01, 0.01), 1.0), 0)
    if time == "now":
        for i in range(4):
            w = (x1 - x0) / 4
            FLOOR.box("hatch-board", (x0 + i * w + 0.002, x0 + (i + 1) * w - 0.002), (y0, y1), (TOP + 0.3, TOP + 0.33), wood("door", "y"), 0.003, seed=i)
        FLOOR.box("hatch-bar", (x0, x1), (y0 + 0.28, y0 + 0.36), (TOP + 0.27, TOP + 0.3), wood("door", "x"), 0.004)


# The window


def window(time, state):
    u0, u1, z0, z1 = WINDOW
    side = plaster({"before": "before", "now": "now", "later": "later"}[time])
    shell.reveal(BACK, "window", WINDOW, side, 0.4)
    trim = paint(time)
    BACK.box("sill", (u0 - 0.06, u1 + 0.06), (-0.4, 0.05), (z0 - 0.045, z0 + 0.006), trim, 0.01)
    for a, b in ((u0 - 0.1, u0), (u1, u1 + 0.1)):
        BACK.box("casing", (a, b), (-0.02, 0.03), (z0 - 0.045, z1 + 0.1), trim, 0.008)
    BACK.box("casing-top", (u0 - 0.12, u1 + 0.12), (-0.02, 0.036), (z1, z1 + 0.11), trim, 0.01)
    BACK.box("apron", (u0 - 0.02, u1 + 0.02), (-0.02, 0.022), (z0 - 0.13, z0 - 0.045), trim, 0.006)
    middle = (z0 + z1) / 2
    glass = {"empty": None, "glass": pane("night"), "torn": pane("night"), "stems": milky()}.get(state)
    if state == "broken":
        hanging(trim)
    else:
        for z, d in (((z0, middle + 0.02), -0.25), ((middle - 0.02, z1), -0.29)):
            sash((u0, u1), z, d, trim, glass)
    if state in ("leaves", "eyes"):
        leaves(state == "eyes")
    if state == "torn":
        twigs()
    if state == "stems":
        stems()


@material
def milky():
    """Glass that nobody has wiped for a hundred years. What leans on it from outside can be seen as through milk."""
    n = Nodes("milky")
    p = n.geo.outputs["Position"]
    smear = n.noise(p, 6, 7, 0.65, 1.0)
    dirt = n.finish(n.ramp(smear, (0.3, (0.12, 0.12, 0.105)), (0.7, (0.3, 0.3, 0.27))), 0.9, smear, 0.3, 0.004)
    tree = dirt.node_tree
    out = next(k for k in tree.nodes if k.type == "OUTPUT_MATERIAL")
    solid = out.inputs[0].links[0].from_socket
    clear = tree.nodes.new("ShaderNodeBsdfTransparent")
    both = tree.nodes.new("ShaderNodeMixShader")
    tree.links.new(n.value(smear, 0.3, 0.75, 0.2, 0.62), both.inputs[0])
    tree.links.new(clear.outputs[0], both.inputs[1])
    tree.links.new(solid, both.inputs[2])
    tree.links.new(both.outputs[0], out.inputs[0])
    return dirt


def sash(u, z, d, mat, glass, frame=BACK, gone=()):
    """Three panes by two."""
    w = 0.045
    for a, b in ((u[0], u[0] + w), (u[1] - w, u[1])):
        frame.box("sash", (a, b), (d, d + 0.035), z, mat, 0.005)
    for a, b in ((z[0], z[0] + w), (z[1] - w, z[1])):
        frame.box("sash", (u[0] + 0.001, u[1] - 0.001), (d + 0.001, d + 0.034), (a, b), mat, 0.005)
    wide, high = (u[1] - u[0] - w) / 3, (z[1] - z[0] - w) / 2
    for i in (1, 2):
        x = u[0] + w / 2 + i * wide
        frame.box("sash-bar", (x - 0.009, x + 0.009), (d + 0.005, d + 0.03), z, mat, 0.003)
    y = z[0] + w / 2 + high
    frame.box("sash-bar", u, (d + 0.005, d + 0.03), (y - 0.009, y + 0.009), mat, 0.003)
    for i in range(3):
        for j in range(2):
            if glass and (i, j) not in gone:
                a, b = u[0] + w / 2 + i * wide, z[0] + w / 2 + j * high
                # Old panes never lie in quite the same plane.
                tip = 0.006 * math.sin(i * 2.3 + j * 4.1 + z[0] * 9)
                frame.sheet("pane", [[(a, d + 0.016 - tip, b), (a + wide, d + 0.016 + tip, b)], [(a, d + 0.016 - tip * 0.3, b + high), (a + wide, d + 0.016 + tip * 0.4, b + high)]], glass, smooth=False)


def leaves(looked_at):
    """They stand against the glass from top to bottom."""
    g = Growth(8)
    u0, u1, z0, z1 = WINDOW
    rng = g.rng
    for i in range(9):
        x = rng.uniform(u0 - 0.1, u1 + 0.1)
        climb(g, BACK, (x, -0.47, z0 - 0.35), rng.uniform(-0.5, 0.5), 1.9, rng.uniform(0.006, 0.014), 1, 0, -0.45, 14, None, 0.3)
    way = (BACK.world(0, 1, 0) - BACK.world(0, 0, 0)).normalized()
    dark = lambda x, z: looked_at and math.hypot((x - 1.9) * 0.8, z - 1.27) < 0.14
    for _ in range(430):
        x, z = rng.uniform(u0 - 0.06, u1 + 0.06), rng.uniform(z0 - 0.05, z1 + 0.05)
        d = -0.34 - 0.17 * rng.random() ** 0.8
        if dark(x, z):
            continue
        g.spray(BACK.world(x, d, z), Vector((rng.uniform(-1, 1), rng.uniform(-0.3, 0.3), rng.uniform(-1.0, 0.5))), way * -1 if rng.random() < 0.3 else way, 0.05)
    for _ in range(26):
        g.hip(BACK.world(rng.uniform(u0, u1), rng.uniform(-0.38, -0.34), rng.uniform(z0, z1)), 0.011)
    g.finish("old", "november")
    BACK.box("outside-night", (u0 - 0.3, u1 + 0.3), (-0.95, -0.93), (z0 - 0.3, z1 + 0.3), plain("outside-night", (0.002, 0.002, 0.003), 1.0), 0)
    if looked_at:
        for x in (1.862, 1.94):
            e = BACK.lathe("point", (x, -0.42, 1.27), [(0.0005, -0.008), (0.0085, -0.003), (0.0095, 0.002), (0.0005, 0.008)], glow("point", (1.0, 0.62, 0.2), 2.6), 12, "y")
            e.lightgroup = "still"


def twigs():
    """What is left outside when the rest has gone down with the pipe."""
    g = Growth(18)
    rng = g.rng
    u0, u1, z0, z1 = WINDOW
    for x, lean in ((u0 + 0.05, 0.5), (u0 + 0.16, 0.2), (u1 - 0.1, -0.7), (u0 + 0.5, 0.9)):
        end = (x + lean * 0.3, -0.2, z0 + rng.uniform(0.18, 0.42))
        g.cane([BACK.world(x, -0.2, z0 - 0.02), BACK.world(x + lean * 0.1, -0.19, z0 + 0.12), BACK.world(*end)], 0.007, 0.004, 40)
    g.finish("old")


def stems():
    """A hundred years of it. Nothing thicker than a hand has come in since."""
    g = Growth(28)
    rng = g.rng
    u0, u1, z0, z1 = WINDOW
    for i in range(17):
        x = u0 - 0.1 + (u1 - u0 + 0.2) * (i + 0.5) / 17 + rng.uniform(-0.05, 0.05)
        lean = rng.uniform(-0.55, 0.55)
        r = rng.uniform(0.018, 0.045)
        d = rng.uniform(-0.56, -0.38)
        points = [BACK.world(x + lean * (k / 6 - 0.5) + rng.uniform(-0.05, 0.05), d + rng.uniform(-0.03, 0.03), z0 - 0.5 + (z1 - z0 + 1.1) * k / 6) for k in range(7)]
        g.cane(points, r, r * 0.8, 7, 10, 0.04, 0.05)
    for _ in range(30):
        x, z = rng.uniform(u0, u1), rng.uniform(z0, z1)
        climb(g, BACK, (x, -0.37, z), rng.uniform(-2, 2), 0.5, 0.005, 2, 0, -0.36, 20, None, 0.5)
    g.finish("dead", "dead")


def hanging(mat):
    """The frame has come in after the glass, and hangs by one corner."""
    u0, u1, z0, z1 = WINDOW
    before = set(bpy.data.objects)
    sash((u0, u1), ((z0 + z1) / 2 - 0.02, z1), -0.29, mat, pane("dirty"), gone=[(0, 0), (1, 0), (2, 0), (1, 1), (2, 1)])
    turn(before, BACK, (u0, -0.29, z1), ((0.28, "X"), (0.16, "Y")))
    before = set(bpy.data.objects)
    sash((u0, u1), (z0, (z0 + z1) / 2 + 0.02), -0.25, mat, None)
    # The lower one leans out into the room, with its foot on the sill.
    turn(before, BACK, (u0 + 0.5, -0.22, z0), ((-0.62, "X"), (-0.13, "Y"), (0.16, "Z")))


def turn(before, frame, pivot, turns):
    move = Matrix.Identity(4)
    for angle, axis in turns:
        move = move @ Matrix.Rotation(angle, 4, axis)
    at = frame.matrix @ Matrix.Translation(frame.local(*pivot))
    bpy.context.view_layer.update()
    for obj in set(bpy.data.objects) - before:
        obj.matrix_world = at @ move @ at.inverted() @ obj.matrix_world


def ends():
    """One candle end for every time that it blew."""
    rng = random.Random(19)
    wax = plain("cold-wax", (0.72, 0.66, 0.5), 0.5, 0, 0.1)
    u0, u1, z0, _ = WINDOW
    for i in range(19):
        x = u0 + 0.05 + (u1 - u0 - 0.1) * (i + 0.5) / 19 + rng.uniform(-0.012, 0.012)
        d = -0.06 + 0.055 * math.sin(i * 1.9) + rng.uniform(-0.01, 0.01)
        h, r = rng.uniform(0.022, 0.075), rng.uniform(0.011, 0.015)
        BACK.lathe("candle-end", (x, d, z0), [(r * 2.1, 0), (r * 1.9, 0.004), (r * 1.15, 0.007), (r, h * 0.6), (r * 1.06, h), (r * 0.7, h - 0.004), (0.001, h - 0.006)], wax, 14)
        BACK.rod("dead-wick", (x, d, z0 + h - 0.006), (x + 0.004, d, z0 + h + 0.009), 0.0016, plain("wick", (0.01, 0.008, 0.006), 1.0), 5)


# What is fixed in the room


def grate(time):
    """A small iron grate for a small fire that nobody has ever wanted."""
    u, _, z = place("grate")
    trim = paint(time)
    metal = plain("black-lead", (0.035, 0.035, 0.038), 0.32, 0.8, 0.12) if time != "later" else rusty()
    for a, b in ((u[0], u[0] + 0.14), (u[1] - 0.14, u[1])):
        LEFT.box("pilaster", (a, b), (-0.02, 0.05), (0, 0.84), trim, 0.006)
        LEFT.box("pilaster-foot", (a - 0.012, b + 0.012), (-0.02, 0.062), (0, 0.12), trim, 0.006)
    LEFT.box("frieze", u, (-0.02, 0.05), (0.84, 0.96), trim, 0.006)
    shell.panel(LEFT, "frieze-panel", (u[0] + 0.16, u[1] - 0.16), (0.855, 0.945), 0.05, trim, deep=0.008)
    LEFT.box("mantel", (u[0] - 0.06, u[1] + 0.06), (-0.02, 0.15), (0.96, 1.0), trim, 0.01)
    # An iron plate with an arch in it, and behind that a basket no larger than a hat.
    a, b = u[0] + 0.14, u[1] - 0.14
    top, mid, r = 0.84, (a + b) / 2, 0.2
    arch = [(mid - r, 0.0), (mid - r, 0.42)] + [(mid - r * math.cos(t), 0.42 + r * 0.95 * math.sin(t)) for t in [k / 16 * math.pi for k in range(1, 16)]] + [(mid + r, 0.42), (mid + r, 0.0)]
    edge = []
    for x, y in arch:
        if y < 0.001:
            edge.append((a if x < mid else b, 0.0))
        else:
            t = math.atan2(y - 0.3, x - mid)
            k = min(abs((b - mid) / math.cos(t)) if abs(math.cos(t)) > 1e-3 else 9, abs((top - 0.3) / math.sin(t)) if math.sin(t) > 1e-3 else 9)
            edge.append((mid + k * math.cos(t), 0.3 + k * math.sin(t)))
    LEFT.sheet("grate-plate", [[(x, 0.012, y) for x, y in arch], [(x, 0.006, y) for x, y in edge]], metal, 0.012, smooth=False)
    for p, q in zip(arch, arch[1:]):
        LEFT.rod("arch-bead", (p[0], 0.018, p[1]), (q[0], 0.018, q[1]), 0.01, metal, 8)
    soot = plain("clean-soot", (0.012, 0.011, 0.011), 1.0) if time != "later" else plain("cold-soot", (0.03, 0.028, 0.026), 1.0)
    LEFT.sheet("fire-back", [[(mid - 0.21, 0.0, y), (mid - 0.14, -0.22, y), (mid + 0.14, -0.22, y), (mid + 0.21, 0.0, y)] for y in (0.0, 0.7)], soot, 0.01, smooth=False)
    LEFT.box("fire-top", (mid - 0.22, mid + 0.22), (-0.24, 0.0), (0.66, 0.68), soot, 0)
    for y in (0.13, 0.185, 0.24, 0.295):
        LEFT.rod("grate-bar", (mid - r, 0.03 if y > 0.14 else 0.02, y), (mid + r, 0.03 if y > 0.14 else 0.02, y), 0.007, metal, 8)
    for k in range(5):
        x = mid - r + 0.05 + k * (2 * r - 0.1) / 4
        LEFT.rod("grate-bar", (x, 0.03, 0.12), (x, 0.03, 0.3), 0.005, metal, 6)
    LEFT.box("grate-floor", (mid - r, mid + r), (-0.16, 0.02), (0.11, 0.125), metal, 0.002)
    LEFT.box("hearth-slab", (u[0] - 0.05, u[1] + 0.05), (0.0, 0.42), (-0.01, 0.018), stone("hearth"), 0.008, rough=0.003)
    if time == "before":
        # Paper and sticks, laid by somebody who was thinking of somebody.
        news, stick = plain("newspaper", (0.55, 0.52, 0.44), 1.0, 0, 0.3), wood("raw", "x")
        rng = random.Random(3)
        for i in range(5):
            LEFT.cushion("paper-ball", (mid - 0.17 + i * 0.07, mid - 0.1 + i * 0.07), (-0.13, -0.02), (0.125, 0.2), news, puff=0.3, levels=2, lumps=0.05)
        for i in range(11):
            x = mid - 0.16 + 0.032 * i
            LEFT.beam("kindling", (x, -0.13, 0.2 + rng.uniform(0, 0.03)), (x + rng.uniform(-0.08, 0.08), 0.015, 0.22 + rng.uniform(0, 0.05)), 0.016, 0.012, stick, 0.002)


def crank(time):
    """To ring for somebody: a brass rose on the wall, and a handle that turns a quarter of the way round."""
    u, d, z = place("crank")
    x, y = (u[0] + u[1]) / 2, z[0] + 0.19
    metal = brass()
    LEFT.lathe("rose", (x, 0.0, y), [(0.086, 0), (0.086, -0.006), (0.078, -0.012), (0.07, -0.01), (0.062, -0.016), (0.03, -0.02), (0.026, -0.036), (0.001, -0.038)], metal, 36, "y")
    way = math.radians(38)
    tip = (x + 0.15 * math.cos(way), 0.052, y + 0.15 * math.sin(way))
    LEFT.rod("crank-arm", (x, 0.034, y), tip, 0.0105, metal, 12)
    LEFT.lathe("crank-boss", (x, 0.0, y), [(0.019, -0.03), (0.021, -0.042), (0.014, -0.05), (0.001, -0.052)], metal, 20, "y")
    china = plain("china-knob", (0.68, 0.66, 0.58), 0.15, 0, 0.03) if time != "later" else plain("china-knob", (0.4, 0.4, 0.37), 0.6, 0, 0.2)
    LEFT.lathe("knob", (tip[0], 0.045, tip[2]), [(0.012, 0), (0.016, -0.008), (0.027, -0.022), (0.029, -0.034), (0.02, -0.046), (0.001, -0.05)], china, 24, "y")
    nails(LEFT, "rose-screws", [(x + 0.07 * math.cos(a), 0.011, y + 0.07 * math.sin(a)) for a in (0.6, 2.2, 3.8, 5.4)], 0.006, metal)


def rungs(time):
    """Iron rungs let into the wall, and a hatch over them."""
    u, _, _ = place("rungs")
    metal = {"before": plain("primer", (0.28, 0.06, 0.035), 0.5), "now": plain("rung-iron", (0.13, 0.115, 0.1), 0.42, 0.8, 0.25), "later": rusty()}[time]
    for i in range(9):
        z = 0.2 + i * 0.28
        BACK.rod("rung", (u[0], 0.12, z), (u[1], 0.12, z), 0.016, metal, 12)
        for x in u:
            BACK.rod("rung-end", (x, 0.12, z), (x, -0.05, z), 0.016, metal, 12)


def stairs(time):
    """The head of the stairs, behind a door that has been taken off. Only the first steps can be seen."""
    u0, u1, _, top = DOOR
    timber = paint(time)
    shell.door_frame(RIGHT, (u0, u1), top, timber, (-0.14, 0.03), 0.09)
    skin = plaster({"before": "before", "now": "now", "later": "later"}[time])
    passage = []
    for a, b in ((u0 - 0.14, u0), (u1, u1 + 0.14)):
        passage.append(RIGHT.box("passage-side", (a, b), (-2.6, -0.12), (-2.0, 2.3), skin, 0))
    passage.append(RIGHT.box("passage-end", (u0 - 0.2, u1 + 0.2), (-2.7, -2.6), (-2.0, 2.3), skin, 0))
    passage.append(RIGHT.box("passage-top", (u0 - 0.2, u1 + 0.2), (-2.7, -0.12), (2.2, 2.3), skin, 0))
    for obj in passage:
        # In the model it stands between the sun and the window.
        obj.visible_shadow = time != "before"
    tread = wood({"before": "raw", "now": "door", "later": "rotten"}[time], "x")
    if time == "later":
        # The ends of the treads are still in the wall, like teeth.
        rng = random.Random(7)
        for i in range(7):
            z, d = -0.18 - 0.2 * i, -0.5 - 0.26 * i
            long = rng.uniform(0.1, 0.24)
            RIGHT.box("tooth", (u0, u0 + long), (d - 0.24, d), (z, z + 0.035), tread, 0.008, rough=0.008, seed=i)
            RIGHT.box("tooth", (u1 - rng.uniform(0.06, 0.16), u1), (d - 0.24, d), (z, z + 0.035), tread, 0.008, rough=0.008, seed=i + 9)
        RIGHT.box("landing", (u0, u1), (-0.34, 0.0), (-0.05, 0.0), tread, 0.008, rough=0.008)
        return
    RIGHT.box("landing", (u0, u1), (-0.62, 0.0), (-0.05, 0.0), tread, 0.004)
    for i in range(8):
        z, d = -0.2 - 0.2 * i, -0.6 - 0.25 * i
        RIGHT.box("tread", (u0, u1), (d - 0.28, d), (z, z + 0.035), tread, 0.006, seed=i)
        RIGHT.box("riser", (u0, u1), (d - 0.02, d), (z - 0.17, z), tread, 0.003, seed=i)
    if time == "now":
        rail = wood("dark", "y")
        RIGHT.rod("hand-rail", (u0 + 0.06, -0.3, 0.92), (u0 + 0.06, -2.5, -0.85), 0.024, rail, 12)
        RIGHT.lathe("newel", (u0 + 0.06, -0.3, 0), [(0.036, 0), (0.036, 0.3), (0.024, 0.34), (0.026, 0.8), (0.04, 0.86), (0.04, 0.95), (0.028, 0.98), (0.045, 1.03), (0.001, 1.08)], rail, 20)


# What stands in it


def bedstead(time):
    """In four pieces against the wall. Head, foot, and the two long irons."""
    metal = plain("bed-black", (0.02, 0.02, 0.022), 0.35, 0.3, 0.15) if time == "now" else rusty()
    knob = brass()
    for back, high, u0, u1 in ((0.05, 1.28, 1.44, 2.3), (0.15, 0.98, 1.5, 2.36)):
        frame = leaning(RIGHT, (u0 + u1) / 2, back + 0.22, 0.17)
        post = lambda x, h: (frame.rod("bed-post", (x, 0, 0.0), (x, 0, h), 0.016, metal, 12), frame.lathe("bed-knob", (x, 0, h), [(0.01, 0), (0.014, 0.006), (0.028, 0.026), (0.024, 0.046), (0.001, 0.058)], knob, 18))
        post(u0, high - 0.2)
        post(u1, high - 0.2)
        arch = [(u0 + (u1 - u0) * k / 18, 0, high - 0.28 + 0.24 * math.sin(k / 18 * math.pi) ** 0.8) for k in range(19)]
        for a, b in zip(arch, arch[1:]):
            frame.rod("bed-arch", a, b, 0.011, metal, 8)
        for y in (0.3, high - 0.34):
            frame.rod("bed-rail", (u0, 0, y), (u1, 0, y), 0.009, metal, 8)
        for k in range(1, 7):
            x = u0 + (u1 - u0) * k / 7
            frame.rod("bed-bar", (x, 0, 0.3), (x, 0, high - 0.28 + 0.24 * math.sin(k / 7 * math.pi) ** 0.8), 0.0065, metal, 8)
    for x, foot in ((1.62, 0.52), (1.7, 0.56)):
        RIGHT.beam("bed-side", (x, foot, 0.0), (x - 0.1, 0.04, 1.86), 0.042, 0.008, metal, 0.001)


def sack(time):
    """A root in wet sacking, with a label. It was to go in the ground at once."""
    u, d, z = place("sack")
    at = BACK.world(sum(u) / 2, sum(d) / 2, 0)
    wet = time == "before"
    burlap = cloth("wet-sacking", (0.13, 0.095, 0.05), 110, 0.7) if wet else cloth("dry-sacking", (0.27, 0.2, 0.115), 110)
    rng = random.Random(12)
    rings = []
    for j, (r, h) in enumerate(((0.12, 0.0), (0.2, 0.012), (0.232, 0.08), (0.225, 0.17), (0.19, 0.26), (0.135, 0.335), (0.07, 0.385), (0.05, 0.41), (0.075, 0.445), (0.115, 0.475))):
        ring = []
        for i in range(64):
            a = i / 64 * math.tau
            fold = 1 + 0.055 * math.sin(a * 5 + j * 0.5) + (0.2 if j > 5 else 0.05) * math.sin(a * 11 + 0.4 * j)
            ring.append(at + Vector((r * fold * math.cos(a), r * 0.88 * fold * math.sin(a), h + 0.02 * rough((math.cos(a) * 2, math.sin(a) * 2, j), 1.0))))
        rings.append(ring)
    lofted("sack", rings, burlap)
    twine = plain("twine", (0.4, 0.28, 0.14), 1.0)
    for h in (0.398, 0.412):
        loop = [at + Vector((0.058 * math.cos(t), 0.054 * math.sin(t), h)) for t in [k / 20 * math.tau for k in range(21)]]
        for a, b in zip(loop, loop[1:]):
            FLOOR.rod("twine", tuple(a), tuple(b), 0.0065, twine, 6)
    g = Growth(5)
    foot = at + Vector((0, 0, 0.38))
    for lean, side, long, r in ((-0.1, 0.02, 0.42, 0.013), (0.13, 0.0, 0.36, 0.011), (0.03, 0.09, 0.46, 0.01), (-0.17, -0.05, 0.27, 0.008)):
        # Pruned before it was packed, by somebody who knew how.
        g.cane([foot + Vector((lean * 0.1, side * 0.1, 0)), foot + Vector((lean * 0.5, side * 0.6, long * 0.45)), foot + Vector((lean * 1.3, side, long))], r, r * 0.75, 22, 9, 0.02, 0.1)
    g.finish("young" if wet else "dead")
    if wet:
        red = plain("red-shoot", (0.4, 0.05, 0.03), 0.5, 0, 0.05)
        for p, q in ((Vector((0.11, 0.0, 0.3)), Vector((0.17, -0.03, 0.37))), (Vector((-0.1, 0.01, 0.36)), Vector((-0.07, -0.03, 0.43)))):
            FLOOR.rod("red-shoot", tuple(foot + p), tuple(foot + q), 0.006, red, 7)
            for s in (-1, 1):
                tip = foot + q + Vector((0.02 * s, -0.012, 0.03))
                FLOOR.sheet("red-leaf", [[tuple(foot + q), tuple(foot + q + Vector((0.016 * s, -0.01, 0.005)))], [tuple(foot + q + Vector((0, 0, 0.018))), tuple(tip)]], red)
        g = Growth(6)
        for _ in range(4):
            g.spray(foot + Vector((rng.uniform(-0.1, 0.1), 0, rng.uniform(0.2, 0.36))), Vector((rng.uniform(-1, 1), -0.5, 0.7)), Vector((0, -1, 0.5)), 0.026)
        g.finish("young", "june")
    # The label hangs in front, and is turned to whoever comes in.
    card = plain("label", (0.66, 0.6, 0.44) if wet else (0.42, 0.34, 0.2), 0.9, 0, 0.12)
    u0, face = sum(u) / 2 - 0.03, sum(d) / 2 + 0.215
    frame = leaning(BACK, u0, face, 0.24, -0.1)
    FLOOR.rod("label-string", tuple(at + Vector((0.0, -0.06, 0.4))), tuple(BACK.world(u0, face - 0.04, 0.315)), 0.003, twine, 5)
    frame.box("label", (u0 - 0.09, u0 + 0.09), (0, 0.003), (0.2, 0.325), card, 0.001)
    ink = plain("label-ink", (0.02, 0.014, 0.008), 0.8)
    for i, line in enumerate(("THE ROSE", "FROM HOME", "AT ONCE")):
        pen(frame, line, (u0, 0.0045, 0.29 - 0.036 * i), 0.0036, ink, shell.STROKES, 0.9, 1.7, 3.2, "CENTER")


# The builders' summer


def laths():
    """They have stopped in the middle of the ceiling."""
    raw = wood("raw", "z")
    rng = random.Random(33)
    for i in range(26):
        x, foot = 1.45 + 0.024 * i + rng.uniform(-0.01, 0.01), 0.3 + rng.uniform(-0.05, 0.1)
        RIGHT.beam("lath", (x + rng.uniform(-0.05, 0.05), foot, 0.0), (x + rng.uniform(-0.06, 0.06), 0.02 + rng.uniform(0, 0.03), rng.uniform(1.25, 1.5)), 0.03, 0.007, raw, 0.001)
    FLOOR.cushion("horsehair-bag", (2.25, 2.85), (1.95, 2.5), (0.0, 0.36), cloth("sacking", (0.34, 0.26, 0.15), 120), puff=0.45, lumps=0.07)
    hair = plain("horsehair", (0.1, 0.06, 0.035), 1.0)
    for i in range(260):
        a, t = rng.uniform(0, math.tau), rng.uniform(0.02, 0.13)
        p = Vector((2.38 + t * math.cos(a), 1.98 + t * math.sin(a) * 0.7, 0.33))
        FLOOR.rod("hair", tuple(p), tuple(p + Vector((rng.uniform(-0.05, 0.05), rng.uniform(-0.05, 0.02), rng.uniform(0.01, 0.07)))), 0.0011, hair, 3)
    for i in range(70):
        x, y, a = rng.uniform(-2.2, 2.2), rng.uniform(1.6, 4.3), rng.uniform(0, 3)
        FLOOR.beam("shaving", (x, y, 0.006), (x + math.cos(a) * 0.06, y + math.sin(a) * 0.06, 0.01), 0.014, 0.0012, raw, 0)


def bell_box():
    """The bell-hanger's box. He has gone home without it."""
    x, y, z = place("box")
    raw = wood("raw", "x")
    t = 0.014
    for i in range(3):
        a, b = z[0] + 0.02 + i * 0.085, z[0] + 0.1 + i * 0.085
        FLOOR.box("box-front", x, (y[0], y[0] + t), (a, b), raw, 0.003, seed=i)
        FLOOR.box("box-back", x, (y[1] - t, y[1]), (a, b), raw, 0.003, seed=i + 5)
        for s in ((x[0], x[0] + t), (x[1] - t, x[1])):
            FLOOR.box("box-side", s, (y[0] + t, y[1] - t), (a, b), wood("raw", "y"), 0.003, seed=i)
    FLOOR.box("box-floor", x, y, (z[0] + 0.006, z[0] + 0.02), raw, 0.003)
    straw = plain("straw", (0.55, 0.4, 0.16), 0.9, 0, 0.1)
    rng = random.Random(15)
    for _ in range(420):
        px, py, a, s = rng.uniform(x[0] + 0.03, x[1] - 0.03), rng.uniform(y[0] + 0.03, y[1] - 0.03), rng.uniform(0, 3.2), rng.uniform(0.03, 0.09)
        h = 0.16 + rng.uniform(0, 0.09)
        FLOOR.rod("straw", (px, py, h), (px + s * math.cos(a), py + s * math.sin(a), h + rng.uniform(-0.02, 0.05)), 0.0018, straw, 4)
    bell(FLOOR, ((x[0] + x[1]) / 2 + 0.06, (y[0] + y[1]) / 2 - 0.05, 0.36), 1.5)
    card = plain("ticket", (0.7, 0.64, 0.48), 0.9, 0, 0.1)
    frame = FLOOR
    u0 = x[0] + 0.2
    face = Matrix.Identity(4)
    frame.box("ticket", (u0 - 0.13, u0 + 0.13), (y[0] - 0.003, y[0]), (0.06, 0.225), card, 0.001)
    wall = facing_us(y[0] - 0.0045)
    pen(wall, "KITCHEN", (u0, 0, 0.17), 0.0056, plain("ticket-ink", (0.02, 0.014, 0.008), 0.8), shell.STROKES, 0.8, 1.7, 3.2, "CENTER")
    pen(wall, "NOT WANTED", (u0, 0, 0.09), 0.0044, plain("stain", (0.42, 0.03, 0.015), 0.8), shell.STROKES, 0.95, 1.7, 3.2, "CENTER")


def facing_us(y):
    """A wall across the room, turned to the door, for writing on."""
    frame = shell.Frame("back")
    frame.matrix = Matrix.Translation((0, y, 0))
    return frame


# A hundred years later


def fallen(state):
    shell.crumbs(BACK, (0.1, 3.7), (0.05, 0.9), 0, 170, 0.009, 71)
    shell.crumbs(RIGHT, (1.3, 2.6), (0.05, 1.0), 0, 110, 0.009, 72)
    shell.crumbs(LEFT, (3.0, 4.1), (0.05, 1.0), 0, 120, 0.009, 73)
    shell.crumbs(FLOOR, (-2.6, 2.6), (1.2, 4.4), 0, 200, 0.005, 74)
    shell.crumbs(FLOOR, (0.7, 1.8), (3.3, 4.5), 0, 160, 0.014, 75)
    for i in range(3):
        FLOOR.box("hatch-board", (0.8 + 0.3 * i, 0.98 + 0.3 * i), (3.2 + 0.1 * i, 3.9 + 0.08 * i), (0.01 + 0.02 * i, 0.034 + 0.02 * i), wood("rotten", "y"), 0.004, turn=(0.5 - 0.4 * i, "Z", (1.0 + 0.3 * i, 3.6, 0)), rough=0.006, seed=i)
    if state == "broken":
        u, d, _ = place("glass")
        clear = plain("fallen-glass", (0.34, 0.38, 0.38), 0.12, 0, 0.1)
        shards(BACK, "glass", u, d, 0.004, 90, 0.055, clear, 81, 0.003)
        shards(BACK, "glass", (u[0] - 0.3, u[1] + 0.3), (0.05, 1.5), 0.004, 110, 0.022, clear, 82, 0.002)
