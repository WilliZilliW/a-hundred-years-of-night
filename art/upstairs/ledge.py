"""What he sees when he leans out of the window of the empty bedroom: the wall, going down."""

import math
import random

import bedroom  # First of all: it sets the layout.
import bpy
import kit
import shell
from kit import Frame, Nodes, Style, glow, iron, material, mesh, place, plain, plaster, rough, rusty, stone
from mathutils import Matrix, Vector
from plants import Growth, climb

OUT, FLOOR = Frame("outside"), shell.FLOOR
GROUND = -4.2
PIPE_U, PIPE_D = 5.92, 0.13
IRONS = [1.95 - 0.74 * i for i in range(8)]


def outside(time, see):
    wall(time)
    own_window(time, see)
    if time == "before":
        ground(time, trench=True)
        digging(see["trench"] == "rose")
        return
    ground(time)
    state = see["pipe"]
    if time == "now":
        if state == "firm":
            pipe()
            irons(0)
        elif state == "loose":
            pipe(0.3)
            irons(1)
            rose()
        else:
            irons(2)
            torn_off()
        hopper_stain()
    else:
        irons(3)
        if state == "thicket":
            thicket()
        nettles()


@material
def lime_joints(kind):
    n = Nodes(f"joints-{kind}")
    p = n.geo.outputs["Position"]
    colour = {"before": ((0.3, 0.28, 0.23), (0.44, 0.415, 0.35)), "now": ((0.1, 0.095, 0.08), (0.2, 0.19, 0.16)), "later": ((0.05, 0.05, 0.047), (0.13, 0.13, 0.12))}[kind]
    a = n.noise(p, 12, 7, 0.7)
    return n.finish(n.ramp(a, (0.35, colour[0]), (0.65, colour[1])), 1.0, a, 0.6, 0.012)


def wall(time):
    """Old stones with lime between them, as they look when one's cheek is nearly against them."""
    block = stone("wall")
    shell.courses(OUT, "outer", (4.35, 15.5), (GROUND - 0.5, 2.5), block, (-0.28, 0.0), (0.46, 0.27), [(4.45, 5.55, 0.8, 2.05)], 14, 0.014, 0.022 if time != "later" else 0.034)
    lime = lime_joints(time)
    deep = {"before": -0.014, "now": -0.018, "later": -0.05}[time]
    for u, z in (((4.3, 15.5), (GROUND - 0.5, 0.8)), ((4.3, 15.5), (2.05, 2.6)), ((5.55, 15.5), (0.8, 2.05))):
        OUT.box("lime", u, (-0.3, deep), z, lime, 0)
    # The corner of the house, far along the wall.
    OUT.box("far-corner", (15.5, 15.9), (-0.4, 0.07), (GROUND - 0.5, 2.6), stone("dressed"), 0.01)


def own_window(time, see):
    """The side of the window that he is leaning out of, and its sill."""
    dressed = stone("dressed")
    for i in range(5):
        z = 0.72 + i * 0.28
        OUT.box("window-side", (5.53, 5.53 + (0.3 if i % 2 else 0.2)), (-0.3, 0.02), (z, z + 0.272), dressed, 0.012, rough=0.004, seed=i)
    OUT.box("outer-sill", (4.3, 5.68), (-0.3, 0.11), (0.66, 0.785), dressed, 0.014, rough=0.005)
    # He has his back to the room.
    OUT.box("room", (3.9, 5.7), (-0.6, -0.5), (-1.0, 3.5), plain("room-behind", (0.02, 0.016, 0.01), 1.0), 0)
    OUT.box("inner-sill", (4.3, 5.53), (-0.5, -0.3), (0.66, 0.775), bedroom.paint(time), 0.006)


def ground(time, trench=False):
    """Seen from above, and far enough down."""
    if time == "later":
        mat = veiled()
    elif time == "now":
        mat = turf("night")
    else:
        mat = turf("noon")
    u, d, _ = place("trench")
    n = 90
    verts, faces = [], []
    xs = [6.0 - 40.0 * (i / n) ** 1.5 for i in range(n + 1)]
    ys = [4.9 + 34.0 * (j / n) ** 2.0 for j in range(n + 1)]
    for j, y in enumerate(ys):
        for i, x in enumerate(xs):
            verts.append((x, y, GROUND + rough((x * 0.5, y * 0.5, 3), 0.12) + rough((x * 2.4, y * 2.4, 5), 0.035)))
    for j in range(n):
        for i in range(n):
            x, y = (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2
            if trench and 5 - u[1] - 0.1 < x < 5 - u[0] + 2.2 and y < 5 + d[1]:
                continue
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    mesh("ground", verts, faces, mat, smooth=True).lightgroup = "still" if time == "later" else ""
    if time == "later":
        return
    blades(time, u, d, trench)


@material
def veiled():
    """Dead ground that goes over into the grey, and nobody can say where."""
    n = Nodes("veiled")
    p = n.geo.outputs["Position"]
    large, small = n.noise(p, 1.6, 7, 0.65), n.noise(p, 11, 7, 0.7)
    mix = n.math("ADD", n.math("MULTIPLY", large, 0.5), n.math("MULTIPLY", small, 0.5))
    colour = n.ramp(mix, (0.34, (0.1, 0.098, 0.09)), (0.66, (0.36, 0.35, 0.325)))
    ground = n.node("ShaderNodeBsdfDiffuse", {"Color": colour, "Normal": n.bump(small, 0.7, 0.05)}).outputs[0]
    grey = n.node("ShaderNodeEmission", {"Color": (0.8, 0.83, 0.83), "Strength": 0.62}).outputs[0]
    far = n.math("ADD", n.node("ShaderNodeCameraData").outputs[1], n.math("MULTIPLY", n.math("SUBTRACT", large, 0.5), 5.0))
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeMixShader", {0: n.value(far, 6.4, 12.5), 1: ground, 2: grey}).outputs[0], out.inputs[0])
    return n.mat


@material
def turf(kind):
    n = Nodes(f"turf-{kind}")
    p = n.geo.outputs["Position"]
    large, fine = n.noise(p, 1.3, 6, 0.6), n.noise(p, 42, 5, 0.7)
    low, high = {"night": ((0.02, 0.03, 0.012), (0.075, 0.085, 0.035)), "noon": ((0.05, 0.085, 0.02), (0.15, 0.2, 0.055))}[kind]
    mix = n.math("ADD", n.math("MULTIPLY", large, 0.5), n.math("MULTIPLY", fine, 0.5))
    return n.finish(n.ramp(mix, (0.36, low), (0.64, high)), 1.0, fine, 0.9, 0.05)


def blades(time, u, d, trench):
    """Grass. Along the wall it is thicker, where the drain is."""
    rng = random.Random(6)
    verts, faces = [], []
    for _ in range(60000):
        x = 2.0 - 24 * rng.random() ** 1.9
        near = rng.random() < 0.2 and time == "now"
        y = 5.02 + (0.7 * rng.random() if near else 20 * rng.random() ** 1.7)
        if trench and 5 - u[1] - 0.15 < x and y < 5 + d[1] + 0.06:
            continue
        h = rng.uniform(0.06, 0.15) * (2.1 if near else 1)
        a, lean = rng.uniform(0, math.tau), rng.uniform(0.02, 0.1)
        z = GROUND + rough((x * 0.5, y * 0.5, 3), 0.12) - 0.01
        # Thinner on the ground further off, and wider, so that no edge can be seen where it ends.
        w = (0.008 if not near else 0.012) * (1 + 0.16 * math.hypot(x, y - 5))
        k = len(verts)
        verts += [(x - w * math.sin(a), y + w * math.cos(a), z), (x + w * math.sin(a), y - w * math.cos(a), z), (x + lean * math.cos(a), y + lean * math.sin(a), z + h)]
        faces.append((k, k + 1, k + 2))
    colour = (0.05, 0.066, 0.024) if time == "now" else (0.13, 0.19, 0.045)
    mesh("blades", verts, faces, plain("blades", colour, 0.9, 0, 0.3))


# The pipe


def cast():
    return plain("cast-iron", (0.045, 0.05, 0.047), 0.48, 0.55, 0.3)


def pipe(lean=0.0):
    """Cast iron, in lengths as long as a man, with a collar where each goes into the next."""
    metal = cast()
    top, low = place("pipe")[2][1], GROUND + 0.28
    at = lambda z: (PIPE_U - 0.35 * lean * ((z - low) / (top - low)) ** 2, PIPE_D + lean * ((z - low) / (top - low)) ** 1.6, z)
    n = 24
    for i in range(n):
        a, b = low + (top - low) * i / n, low + (top - low) * (i + 1) / n
        OUT.rod("pipe", at(a), at(b), 0.053, metal, 20)
    for i in range(1, 5):
        z = low + (top - low) * i / 4.2
        u, d, _ = at(z)
        OUT.lathe("collar", (u, d, z - 0.07), [(0.054, 0), (0.07, 0.006), (0.07, 0.1), (0.076, 0.105), (0.076, 0.13), (0.054, 0.135)], metal, 24)
    OUT.rod("shoe", at(low), (PIPE_U, PIPE_D + 0.17, low - 0.16), 0.053, metal, 20)
    OUT.box("gully", (PIPE_U - 0.2, PIPE_U + 0.2), (0.12, 0.52), (GROUND - 0.1, GROUND + 0.05), stone("hearth"), 0.02, rough=0.01)
    # Every iron is a band round the pipe, with an ear on each side. When it goes, the irons go with it.
    for k, z in enumerate(IRONS):
        if lean or z < low:
            continue
        band(at(z), metal)
    if lean:
        for k, z in enumerate(IRONS[:-1]):
            band(at(z), metal)


def band(at, metal):
    u, d, z = at
    OUT.lathe("band", (u, d, z - 0.02), [(0.055, 0), (0.062, 0), (0.062, 0.04), (0.055, 0.04)], metal, 24)


def irons(state):
    """What the pipe is held with. 0: in the stone. 1: coming out of it. 2: holes. 3: rusted, and nothing in them."""
    rng = random.Random(40 + state)
    metal = rusty() if state == 3 else cast()
    dark = plain("iron-hole", (0.006, 0.006, 0.006), 1.0)
    low = GROUND + 0.28
    for k, z in enumerate(IRONS):
        for s in (-1, 1):
            u = PIPE_U + s * 0.1
            if state == 0:
                OUT.box("ear", (u - 0.045, u + 0.045), (0.0, 0.028), (z - 0.02, z + 0.02), metal, 0.004)
                OUT.rod("spike", (u, 0.02, z), (PIPE_U + s * 0.055, PIPE_D - 0.02, z), 0.013, metal, 8)
                OUT.lathe("spike-head", (u + s * 0.02, 0.028, z), [(0.014, 0), (0.012, -0.008), (0.001, -0.011)], metal, 10, "y")
            elif state in (1, 2):
                OUT.lathe("hole", (u, 0.006, z), [(0.034 + rng.uniform(0, 0.012), 0.0), (0.02, 0.012), (0.001, 0.02)], dark, 9, "y")
                OUT.box("broken-lime", (u - 0.06, u + 0.06), (-0.02, 0.005), (z - 0.05, z + 0.045), plain("raw-lime", (0.17, 0.155, 0.125), 1.0, 0, 0.4), 0.01, rough=0.026, seed=k * 3 + s)
                if state == 1:
                    t = (z - low) / (2.4 - low)
                    if t > 0:
                        d = PIPE_D + 0.3 * t**1.6
                        x = PIPE_U - 0.35 * 0.3 * t * t
                        OUT.rod("pulled-spike", (x + s * 0.06, d, z), (x + s * 0.1, d - 0.16, z + rng.uniform(-0.03, 0.02)), 0.011, metal, 8)
            else:
                OUT.rod("old-iron", (u, -0.06, z), (u + rng.uniform(-0.01, 0.01), 0.1, z + rng.uniform(-0.012, 0.004)), 0.017, metal, 9)
        if state == 3:
            # One across the ends. It looks like a ladder, and it is one.
            OUT.beam("old-band", (PIPE_U - 0.15, 0.1, z + rng.uniform(-0.01, 0.01)), (PIPE_U + 0.15, 0.1, z + rng.uniform(-0.01, 0.01)), 0.034, 0.01, metal, 0.002)
            stain = plain("rust-run", (0.17, 0.075, 0.035), 1.0, 0, 0.4)
            for s in (-1, 1):
                u = PIPE_U + s * 0.1
                long = rng.uniform(0.25, 0.5)
                grid = [[(u + side * 0.022 * (1 - 0.7 * t) + rough((t * 4, side, k), 0.012), 0.0165 + rough((t * 3, k, 2), 0.004), z - 0.02 - long * t) for side in (-1, 0, 1)] for t in [j / 9 for j in range(10)]]
                OUT.sheet("rust-run", grid, stain)


def hopper_stain():
    damp = plain("damp", (0.035, 0.04, 0.03), 0.6, 0, 0.3)
    grid = [[(PIPE_U - 0.25 + s * 0.05 + rough((s, t * 5, 3), 0.05), 0.0155, GROUND + 0.1 + 1.5 * t) for s in range(3)] for t in [j / 9 for j in range(10)]]
    OUT.sheet("damp", grid, damp)


# The rose


def inside(u, z):
    """Where it may climb: not over the window, and not under the ground."""
    return z > GROUND and not (4.5 < u < 5.5 and 0.9 < z < 1.95)


def rose():
    """Eleven years of rainwater. It has gone in behind the pipe, and then it has gone on growing."""
    g = Growth(41)
    foot = (6.3, 0.16, GROUND - 0.05)
    way = [foot, (6.22, 0.12, GROUND + 0.5), (6.02, 0.07, GROUND + 1.1), (5.9, 0.05, GROUND + 1.8), (5.97, 0.06, GROUND + 2.6), (5.88, 0.07, GROUND + 3.4), (5.95, 0.08, GROUND + 4.2), (5.86, 0.1, GROUND + 5.1), (5.92, 0.12, 1.6), (5.8, 0.12, 2.3)]
    g.cane([OUT.world(*p) for p in way], 0.05, 0.028, 9, 14, 0.03, 0.05)
    second = [(6.36, 0.2, GROUND), (6.5, 0.1, GROUND + 0.8), (6.3, 0.07, GROUND + 1.7), (6.1, 0.06, GROUND + 2.5), (6.06, 0.16, GROUND + 3.3), (6.2, 0.07, GROUND + 4.3), (6.1, 0.07, GROUND + 5.3), (6.3, 0.06, 2.2)]
    g.cane([OUT.world(*p) for p in second], 0.03, 0.016, 9, 11, 0.03, 0.05)
    rng = g.rng
    for k in range(30):
        t = rng.uniform(0.12, 1.0)
        z = GROUND + 6.4 * t
        side = rng.choice((-1, 1, 1))
        # Thin and bare at the foot, and a roof of leaves about the window.
        climb(g, OUT, (5.95 + rng.uniform(-0.1, 0.2), 0.05, z), side * rng.uniform(0.35, 1.5), rng.uniform(0.9, 2.3) * (0.5 + 0.6 * t), rng.uniform(0.006, 0.014), 0, 5 + 22 * t**1.5, 0.05, 16, inside, 0.3, 3)
    for k in range(9):
        climb(g, OUT, (5.5 + rng.uniform(-0.2, 0.3), 0.06, rng.uniform(0.0, 0.7)), rng.uniform(-1.3, 0.2), 1.3, 0.008, 1, 34, 0.07, 16, inside, 0.35, 5)
    g.finish("old", "november")


def torn_off():
    """It went, with the rose and everything that was in it."""
    g = Growth(42)
    rng = g.rng
    # The root, broken off at the knee.
    g.cane([OUT.world(6.3, 0.16, GROUND - 0.05), OUT.world(6.24, 0.13, GROUND + 0.3), OUT.world(6.14, 0.1, GROUND + 0.56)], 0.06, 0.052, 9, 14, 0.02, 0.06)
    pale = plain("split-wood", (0.5, 0.36, 0.18), 0.9)
    top = OUT.world(6.14, 0.1, GROUND + 0.56)
    for i in range(9):
        a = i / 9 * math.tau
        p = top + Vector((0.034 * math.cos(a), 0.034 * math.sin(a), -0.02))
        FLOOR.beam("split", tuple(p), tuple(p + Vector((rng.uniform(-0.02, 0.02), rng.uniform(-0.02, 0.02), rng.uniform(0.07, 0.2)))), 0.02, 0.006, pale, 0.001)
    # Three pieces of pipe in the grass.
    metal = cast()
    for a, b in (((-1.5, 6.5), (-3.1, 7.3)), ((-3.3, 7.2), (-4.6, 6.3)), ((-0.6, 6.9), (-1.35, 8.2))):
        z = GROUND + 0.09
        FLOOR.rod("fallen-pipe", (*a, z), (*b, z), 0.053, metal, 20)
        FLOOR.rod("fallen-collar", (*b, z), (b[0] + (b[0] - a[0]) * 0.06, b[1] + (b[1] - a[1]) * 0.06, z), 0.072, metal, 20)
    for k in range(46):
        x, y = -0.5 - 4.2 * rng.random(), 6.2 + 2.1 * rng.random()
        a = rng.uniform(0, math.tau)
        points = []
        for i in range(8):
            a += rng.uniform(-0.6, 0.6)
            x, y = x + 0.17 * math.cos(a), y + 0.17 * math.sin(a)
            points.append((x, y, GROUND + 0.06 + 0.3 * abs(math.sin(i * 0.7 + k)) * rng.random()))
        r = rng.choice((0.006, 0.008, 0.012, 0.022))
        line = g.cane(points, r, r * 0.6, 14, 7, 0.04, 0.1)
        for p in line[::2]:
            if rng.random() < 0.55 and r < 0.02:
                g.spray(p, Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), 0.4)), Vector((0, 0, 1)), 0.05)
    # And what is still hanging from the wall.
    for k in range(12):
        climb(g, OUT, (5.95 + rng.uniform(-0.5, 0.7), 0.04, rng.uniform(-3.4, 1.9)), rng.uniform(1.8, 4.4), rng.uniform(0.4, 1.0), 0.007, 2, 5, 0.03, 16, inside, 0.3)
    g.finish("old", "november")


def thicket():
    """It has been broken off once, near the root, and has come again."""
    g = Growth(43)
    rng = g.rng
    for k in range(15):
        u = 6.25 + rng.uniform(-0.25, 0.35)
        points = [(u, 0.12 + 0.1 * rng.random(), GROUND - 0.1)]
        z, aim = GROUND, 5.2 + 2.4 * rng.random()
        while z < 2.6:
            z += 0.55
            t = (z - GROUND) / 6.8
            points.append((u + (aim - u) * t + 0.26 * math.sin(t * 7 + k * 2.1), 0.17 + 0.1 * math.sin(t * 9 + k * 1.3), z))
        r = rng.uniform(0.014, 0.036)
        g.cane([OUT.world(*p) for p in points], r, r * 0.7, 7, 10, 0.04, 0.05)
    for k in range(36):
        climb(g, OUT, (6.0 + rng.uniform(-0.9, 1.6), 0.1, GROUND + 6.6 * rng.random()), rng.uniform(-1.6, 1.6), rng.uniform(0.8, 2.0), rng.uniform(0.006, 0.014), 1, 1.6, 0.14, 24, lambda a, b: a > 5.62, 0.4)
    g.finish("dead", "dead")


def nettles():
    g = Growth(44)
    rng = g.rng
    for _ in range(260):
        x, y = 1.2 - 6.5 * rng.random(), 5.1 + 1.3 * rng.random() ** 1.6
        h = rng.uniform(0.3, 0.95)
        top = Vector((x + rng.uniform(-0.1, 0.1), y + rng.uniform(-0.1, 0.1), GROUND + h))
        g.cane([(x, y, GROUND - 0.02), tuple(top)], 0.006, 0.003, 0, 4, 0.2)
        for k in range(6):
            a = k * 1.57 + rng.uniform(-0.3, 0.3)
            p = Vector((x, y, GROUND)).lerp(top, 0.35 + 0.65 * k / 5)
            g.leaflet(p, Vector((math.cos(a), math.sin(a), -0.25)).normalized(), Vector((0, 0, 1)), rng.uniform(0.07, 0.13))
    g.finish("dead", "dead")


# The builders' trench


def digging(planted):
    """Good black earth, and a heap of it waiting to go back."""
    u, d, _ = place("trench")
    earth = soil()
    a, b = 5 - u[1], 5 - u[0] + 2.2
    y0, y1 = 5.0, 5 + d[1]
    n, m = 110, 14
    grid = []
    for j in range(m + 1):
        t = j / m
        row = []
        for i in range(n + 1):
            x = a + (b - a) * i / n
            wall_in = 0.1 * (1 - (2 * t - 1) ** 2)
            end = min((x - a) / 0.25, 1)
            deep = 0.62 * min(min(t, 1 - t) * 7, 1) * end
            row.append((x, y0 + (y1 - y0) * t + wall_in * 0 + rough((x * 3, t * 3, 1), 0.05) * (1 if 0 < j < m else 0.4), GROUND - deep + rough((x * 5, t * 6, 2), 0.045)))
        grid.append(row)
    FLOOR.sheet("trench", grid, earth)
    FLOOR.box("trench-rim", (a - 0.5, b), (y1 - 0.01, y1 + 0.5), (GROUND - 0.7, GROUND - 0.012), earth, 0.02, rough=0.01)
    FLOOR.box("trench-rim", (a - 0.5, a + 0.01), (y0 - 0.1, y1 + 0.5), (GROUND - 0.7, GROUND - 0.012), earth, 0.02, rough=0.01)
    # The heap beside it.
    grid = []
    for j in range(40):
        t = j / 39
        row = []
        for i in range(120):
            s = i / 119
            x = -4.3 + 5.9 * s
            high = (0.42 + rough((x * 1.3, 2, 2), 0.42)) * math.sin(math.pi * t) ** 1.1 * min(s * 7, (1 - s) * 9, 1)
            row.append((x, 5.95 + 1.35 * t + rough((x * 1.6, t * 2, 7), 0.5) * (t - 0.1), GROUND - 0.04 + high * (1 + rough((x * 3, t * 4, 9), 0.9)) + rough((x * 8, t * 9, 4), 0.09)))
        grid.append(row)
    FLOOR.sheet("heap", grid, earth)
    rng = random.Random(23)
    for i in range(620):
        x, y, s = rng.uniform(-4.6, 1.5), rng.gauss(6.65, 0.45), 0.012 + 0.05 * rng.random() ** 2.5
        FLOOR.box("clod", (x - s, x + s), (y - s, y + s), (GROUND + 0.01, GROUND + 0.01 + 1.5 * s + 0.42 * math.exp(-(((y - 6.62) / 0.36) ** 2)) * rng.random()), earth, s * 0.4, rough=s * 0.4, seed=i, turn=(rng.uniform(0, 3), "Z", (x, y, 0)))
    # Drain pipes at the far end, and the spade where somebody left it to go and eat.
    clay = plain("clay", (0.33, 0.13, 0.065), 0.8, 0, 0.25)
    for i in range(3):
        x = -3.35 + 0.02 * i - 0.66 * i
        if i < 1:
            FLOOR.rod("drain", (x + 0.1, 5.42, GROUND - 0.5), (x + 0.72, 5.44, GROUND - 0.5), 0.085, clay, 20)
    for i in range(4):
        FLOOR.rod("drain-ready", (-5.2 - 0.02 * i, 6.1 + 0.2 * i, GROUND + 0.09), (-4.55 - 0.02 * i, 6.14 + 0.2 * i, GROUND + 0.09), 0.085, clay, 20)
    shaft = kit.wood("raw", "z")
    FLOOR.beam("spade", (-2.55, 6.6, GROUND + 0.25), (-2.2, 6.95, GROUND + 1.35), 0.036, 0.036, shaft, 0.01)
    FLOOR.beam("spade-grip", (-2.27, 6.84, GROUND + 1.35), (-2.13, 7.05, GROUND + 1.35), 0.034, 0.034, shaft, 0.01)
    FLOOR.beam("spade-blade", (-2.55, 6.6, GROUND + 0.28), (-2.68, 6.46, GROUND - 0.02), 0.19, 0.008, plain("steel", (0.35, 0.35, 0.35), 0.25, 0.9), 0.002)
    if planted:
        standing()


def standing():
    """It landed on its feet."""
    at = Vector((-1.62, 5.42, GROUND - 0.56))
    burlap = kit.cloth("wet-sacking", (0.2, 0.15, 0.08), 110, 0.7)
    from shapes import lofted

    rings = [[at + Vector((r * (1 + 0.06 * math.sin(k * 0.9)) * math.cos(k / 40 * math.tau), r * math.sin(k / 40 * math.tau), h)) for k in range(40)] for r, h in ((0.1, 0), (0.2, 0.03), (0.235, 0.12), (0.2, 0.25), (0.1, 0.36), (0.055, 0.4), (0.1, 0.46))]
    lofted("sack", rings, burlap)
    g = Growth(5)
    foot = at + Vector((0, 0, 0.38))
    for lean, side, long in ((-0.13, 0.05, 0.5), (0.16, 0.03, 0.45), (0.03, 0.14, 0.55), (-0.2, -0.08, 0.34)):
        g.cane([foot, foot + Vector((lean * 0.5, side * 0.6, long * 0.45)), foot + Vector((lean * 1.3, side, long))], 0.014, 0.01, 22, 9, 0.02, 0.1)
    for _ in range(12):
        g.spray(foot + Vector((g.rng.uniform(-0.2, 0.2), g.rng.uniform(-0.08, 0.14), g.rng.uniform(0.15, 0.5))), Vector((g.rng.uniform(-1, 1), g.rng.uniform(-1, 1), 0.4)), Vector((0, 0, 1)), 0.05)
    g.finish("young", "june")
    FLOOR.box("label", (at.x + 0.12, at.x + 0.3), (at.y + 0.1, at.y + 0.22), (GROUND - 0.2, GROUND - 0.195), plain("label", (0.72, 0.66, 0.5), 0.9, 0, 0.1), 0.001, turn=(0.5, "X", (at.x + 0.2, at.y + 0.15, GROUND - 0.2)))


@material
def soil():
    n = Nodes("soil")
    p = n.geo.outputs["Position"]
    a, b = n.noise(p, 9, 8, 0.72), n.noise(p, 55, 5, 0.7)
    return n.finish(n.ramp(n.math("ADD", n.math("MULTIPLY", a, 0.6), n.math("MULTIPLY", b, 0.4)), (0.34, (0.03, 0.019, 0.011)), (0.66, (0.12, 0.08, 0.046))), 1.0, n.math("ADD", a, b), 0.9, 0.03)
