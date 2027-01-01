"""The roof: lead underfoot, a parapet with coping stones, a turret that was there before all of it, and what lies beyond."""

import math
import random

import bedroom  # First of all: it sets the layout.
import kit
import shell
from kit import Frame, Nodes, Style, glow, iron, material, mesh, place, plain, rough, rusty, stone, wood
from plants import crowns, curve

WALL, FLOOR = Frame("parapet"), shell.FLOOR
X0, Y0 = 95.9, 4.2
CORNER = 1.1  # Where the parapet turns and comes back towards whoever stands on the roof.
HIGH, THICK, LAND = 0.9, 0.36, -7.2
STONES = [(1.15 + i, 2.15 + i) for i in range(7)]  # The first is the corner, the fifth hangs over the garden door.
DOORS = 4


def roof(time, see):
    leads(time)
    parapet(time)
    coping(time, see.get("coping"))
    hatch(time)
    turret()
    beyond(time)
    if time == "before":
        words(see["word"])
        ready()
        if see["lump"]:
            lump()
    elif time == "now":
        lantern()
    else:
        ruined()


@material
def old_lead(kind="now"):
    n = Nodes(f"roof-lead-{kind}")
    p = n.geo.outputs["Position"]
    large, small, fine = n.noise(p, 1.3, 6, 0.62, 0.5), n.noise(p, 9, 7, 0.7), n.noise(p, 70, 4, 0.6)
    low, high, rough_ = {"before": ((0.26, 0.28, 0.31), (0.5, 0.52, 0.56), 0.38), "now": ((0.075, 0.08, 0.088), (0.19, 0.2, 0.212), 0.66), "later": ((0.13, 0.135, 0.135), (0.33, 0.335, 0.33), 0.9)}[kind]
    colour = n.ramp(n.math("ADD", n.math("MULTIPLY", large, 0.55), n.math("MULTIPLY", small, 0.45)), (0.34, low), (0.66, high))
    colour = n.mix(n.value(small, 0.6, 0.75, 0, 0.5), colour, tuple(v * 1.7 for v in high))
    return n.finish(colour, n.value(large, 0.3, 0.7, rough_ - 0.1, rough_ + 0.14), n.math("ADD", small, n.math("MULTIPLY", fine, 0.3)), 0.3, 0.008, 0.25 if kind != "later" else 0.0)


def leads(time):
    """Sheets of lead, dressed over a roll where they meet."""
    mat = old_lead(time)
    n = 60
    x = 91.2
    k = 0
    while x < 108.5:
        w = 0.78
        for part, (a, b) in enumerate(((-3.0, 1.7), (1.72, Y0 - 0.16))):
            grid = []
            for j in range(n + 1):
                y = a + (b - a) * j / n
                row = []
                for i in range(15):
                    s = i / 14
                    roll = 0.032 * math.exp(-(((s - 0.0) / 0.035) ** 2)) + 0.032 * math.exp(-(((s - 1.0) / 0.035) ** 2))
                    wave = rough((x + s * 2.1, y * 1.4, 3), 0.012) + rough((s * 6 + k, y * 5, 5), 0.005)
                    row.append((x + w * s, y, roll + wave + (0.02 if part == 0 else 0) * 0 - 0.012 * (1 - part)))
                grid.append(row)
            FLOOR.sheet("lead", grid, mat, 0.003)
        x += w
        k += 1
    # The gutter along the parapet, and the lead that goes up the wall.
    FLOOR.box("gutter", (91, 109), (Y0 - 0.17, Y0 + 0.02), (-0.05, -0.035), mat, 0)
    WALL.sheet("upstand", [[(CORNER + 0.02 + 8.3 * i / 90, 0.006 + rough((i * 0.5, z * 9, 2), 0.006), z + rough((i * 0.35, 1, 4), 0.012)) for i in range(91)] for z in (-0.04, 0.05, 0.13, 0.17)], mat, 0.004)
    FLOOR.box("under", (88, 112), (-5, Y0), (-0.5, -0.07), plain("dark", (0.01, 0.01, 0.01), 1.0), 0)


def parapet(time):
    block = stone("dressed")
    lime = {"before": (0.5, 0.48, 0.42), "now": (0.1, 0.095, 0.08), "later": (0.1, 0.1, 0.095)}[time]
    joint = plain("parapet-lime", lime, 1.0, 0, 0.2)
    shell.courses(WALL, "parapet", (CORNER, 9.6), (0.0, HIGH), block, (-THICK, 0.0), (0.62, 0.3), (), 31, 0.006, 0.014)
    WALL.box("parapet-core", (CORNER + 0.01, 9.6), (-THICK + 0.02, -0.014), (-0.3, HIGH - 0.008), joint, 0)
    # The side that comes back. It is seen along its length.
    side = Frame("parapet")
    from mathutils import Matrix

    side.matrix = Matrix(((0, -1, 0, X0 + CORNER), (1, 0, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))
    shell.courses(side, "side", (-3.0, Y0 + THICK), (0.0, HIGH), block, (-THICK, 0.0), (0.62, 0.3), (), 32, 0.006, 0.014)
    side.box("side-core", (-3.0, Y0 + THICK - 0.02), (-THICK + 0.02, -0.014), (-0.3, HIGH - 0.008), joint, 0)
    for i in range(6):
        slab(side, (Y0 - 0.5 - i - 0.98, Y0 - 0.5 - i), i + 60, time)
    # The wall of the house below it, as far as it can be seen over the edge.
    WALL.box("house-wall", (CORNER - THICK, 9.6), (-THICK, -0.1), (LAND - 1, -0.3), stone("wall"), 0)


def slab(frame, u, seed, time, out=0.0, lean=0.0, d=(-0.45, 0.1)):
    """A coping stone. It is a little higher in the middle, so that the rain knows where to go."""
    rng = random.Random(seed)
    z0, z1 = HIGH + 0.008, HIGH + 0.2
    worn = 0.004 if time == "before" else 0.011
    grid_u, grid_d = 12, 6
    shape = lambda i, j, top: (
        u[0] + 0.006 + (u[1] - u[0] - 0.012) * i / grid_u + rough((i, j, seed), worn),
        d[0] - out + (d[1] - d[0]) * j / grid_d + rough((i * 0.7, j, seed + 3), worn),
        (z1 + 0.035 * math.sin(math.pi * j / grid_d) + rough((i * 0.5, j * 0.6, seed + 7), worn * 1.3) - lean * (1 - j / grid_d)) if top else z0 - lean * (1 - j / grid_d),
    )
    verts, faces = [], []
    for top in (True, False):
        verts += [frame.local(*shape(i, j, top)) for j in range(grid_d + 1) for i in range(grid_u + 1)]
    row, n = grid_u + 1, (grid_u + 1) * (grid_d + 1)
    for j in range(grid_d):
        for i in range(grid_u):
            a = j * row + i
            faces += [(a, a + 1, a + row + 1, a + row), (n + a, n + a + row, n + a + row + 1, n + a + 1)]
    edge = list(range(row)) + [j * row + grid_u for j in range(1, grid_d + 1)] + [grid_d * row + i for i in range(grid_u - 1, -1, -1)] + [j * row for j in range(grid_d - 1, 0, -1)]
    faces += [(a, b, n + b, n + a) for a, b in zip(edge, edge[1:] + edge[:1])]
    return mesh("coping", verts, faces, stone("dressed"), frame.matrix, bevel=0.012)


def coping(time, state):
    """Which stone has crept out, or gone."""
    if time == "before":
        # They have come as far as the turret. The rest of the wall is still bare, with a bed of lime begun.
        for i in (5, 6):
            slab(WALL, STONES[i], i, time)
        bed = plain("wet-lime", (0.62, 0.6, 0.54), 1.0, 0, 0.15)
        grid = [[(5.75 + 0.42 * i / 20, -0.34 + 0.32 * j / 12, HIGH + 0.012 + 0.014 * abs(math.sin(i * 0.9 + j * 0.3)) + rough((i, j, 3), 0.012)) for i in range(21)] for j in range(13)]
        WALL.sheet("lime-bed", grid, bed)
        return
    loose = 0 if state == "corner" else DOORS
    for i, u in enumerate(STONES):
        if i == loose:
            tongue(u, state == "gap" or time == "later")
            if time == "now" and state != "gap":
                slab(WALL, u, i, time, 0.17, 0.016)
                continue
            # Nothing but the bed that it lay on.
            continue
        slab(WALL, u, i, time)


def tongue(u, gone):
    """The sheet of lead that it lay on. It has gone out over the edge together with the stone."""
    lead = old_lead("before" if Style.dust == 0 else "later")
    grid = []
    far = 0.5 if gone else 0.47
    for j in range(24):
        t = j / 23
        d = -0.02 - far * t
        over = max(-0.36 - d, 0)
        row = []
        for i in range(21):
            s = i / 20
            row.append((u[0] + 0.05 + (u[1] - u[0] - 0.1) * s, d + over * 0.35, HIGH + 0.004 - over * 1.1 + rough((s * 7, t * 5, 2), 0.011) * (1 if gone else 0.3) + (0.02 * math.sin(s * 9) * t if gone else 0)))
        grid.append(row)
    WALL.sheet("lead-bed", grid, lead, 0.003)
    if gone:
        shell.crumbs(WALL, (u[0], u[1]), (-0.3, 0.0), HIGH + 0.006, 26, 0.008, 12, plain("old-lime", (0.4, 0.38, 0.32), 1.0))
        shell.crumbs(WALL, (u[0], u[1]), (0.03, 0.4), 0.0, 22, 0.01, 13, plain("old-lime", (0.4, 0.38, 0.32), 1.0))


def words(where):
    """They do what is written in chalk."""
    name = "cornerWord" if where == "corner" else "doorWord"
    u, _, z = place(name)
    middle = (u[0] + u[1]) / 2
    shell.chalk(WALL, ["LEAD", "HERE"], (middle - 0.1, 0.012, z[1] - 0.16), 0.115)
    arrow(middle + 0.3, z[0] + 0.07, z[1] - 0.04)
    if where == "door":
        # Somebody has gone over the other place with his sleeve.
        u, _, z = place("cornerWord")
        smear = plain("chalk-smear", (0.42, 0.4, 0.34), 1.0, 0, 0.45)
        rng = random.Random(3)
        for k in range(11):
            y = z[0] + 0.05 + 0.03 * k
            a = u[0] + 0.1 + rng.uniform(0, 0.2)
            grid = [[(a + 0.5 * t, 0.0105, y + 0.05 * math.sin(t * 2.4) + s * 0.011) for t in [i / 14 for i in range(15)]] for s in (0, 1)]
            WALL.sheet("smear", grid, smear)


def arrow(u, low, high):
    white = plain("chalk", (0.8, 0.79, 0.74), 1.0, 0, 0.2)
    rng = random.Random(5)
    for a, b in (((0, 0), (0.015, 1)), ((0.015, 1), (-0.055, 0.72)), ((0.015, 1), (0.08, 0.74))):
        last = None
        for i in range(15):
            t = i / 14
            p = (u + a[0] + (b[0] - a[0]) * t + rng.uniform(-0.003, 0.003), 0.012, low + (high - low) * (a[1] + (b[1] - a[1]) * t))
            if last:
                WALL.beam("chalk", last, p, rng.uniform(0.011, 0.019), 0.006, white, 0)
            last = p


def lump():
    x, y, z = place("lump")
    white = plain("chalk", (0.8, 0.79, 0.74), 1.0, 0, 0.2)
    # A broken end, a worn end, and a hollow where somebody's thumb goes.
    obj = FLOOR.cushion("chalk-lump", (x[0], x[1] + 0.02), (y[0] + 0.01, y[1] - 0.01), z, white, puff=0.25, levels=3, lumps=0.05, turn=(0.4, "Z", (x[0], y[0], 0)))
    for v in obj.data.vertices:
        a = v.co.x / 0.08
        v.co.z *= 1 - 0.28 * max(a, 0) + 0.06 * math.sin(v.co.y * 90 + v.co.x * 50)
        v.co.y *= 1 - 0.2 * max(a, 0) ** 2
        if v.co.z > 0:
            v.co.z -= 0.016 * math.exp(-((v.co.x - 0.02) ** 2 + v.co.y**2) / 0.0007)


def ready():
    """Coping stones on two battens, and one roll of sheet lead."""
    x, y, _ = place("ready")
    raw = wood("raw", "y")
    for a in (x[0] + 0.14, x[1] - 0.22):
        FLOOR.box("batten", (a, a + 0.08), (y[0] - 0.04, y[1] + 0.04), (0.005, 0.06), raw, 0.004)
    frame = Frame("parapet")
    from mathutils import Matrix

    for i, (dx, dz) in enumerate(((0.0, 0.06 - HIGH),)):
        frame.matrix = Matrix.Translation((x[0] + dx, y[1] - 0.45, dz))
        slab(frame, (0.0, x[1] - x[0]), 80 + i, "before")
    frame.matrix = Matrix.Translation((x[0] + 1.35, y[1] - 0.2, -HIGH)) @ Matrix.Rotation(-0.2, 4, "Z")
    x, y, z = place("sheet")
    lead = old_lead("before")
    # Rolled up, with the last of it lying open.
    r, n = 0.075, 110
    grid = []
    for j in range(n):
        t = j / (n - 1)
        a = t * math.tau * 2.6
        q = 0.022 + (r - 0.022) * t
        grid.append([(x[0] + (x[1] - x[0]) * i / 8, y[0] + 0.1 + q * math.cos(a), 0.085 + q * math.sin(a) + rough((i, j * 0.1, 2), 0.004)) for i in range(9)])
    end = grid[-1][0]
    for j in range(1, 12):
        t = j / 11
        grid.append([(x[0] + (x[1] - x[0]) * i / 8, end[1] + 0.2 * t + 0.02, max(end[2] - 0.11 * t**0.5 * (end[2] / 0.1), 0.012) + 0.008 * math.sin(i * 1.7) * t) for i in range(9)])
    FLOOR.sheet("lead-roll", grid, lead, 0.0035)
    FLOOR.lathe("lime-bucket", (98.45, 3.72, 0), [(0.1, 0), (0.112, 0.005), (0.15, 0.27), (0.156, 0.27), (0.145, 0.255), (0.12, 0.15), (0.001, 0.15)], plain("zinc", (0.34, 0.35, 0.36), 0.45, 0.7), 28)
    FLOOR.lathe("lime", (98.45, 3.72, 0.19), [(0.136, 0), (0.09, 0.02), (0.001, 0.03)], plain("lime", (0.72, 0.7, 0.64), 1.0, 0, 0.2), 24)
    shell.crumbs(FLOOR, (98.0, 102.4), (3.5, 4.1), 0.0, 90, 0.008, 45, plain("lime-crumb", (0.6, 0.57, 0.5), 1.0))
    FLOOR.beam("mallet-handle", (100.95, 3.72, 0.035), (101.28, 3.86, 0.035), 0.03, 0.03, wood("raw", "z"), 0.01)
    FLOOR.beam("mallet", (101.22, 3.95, 0.055), (101.34, 3.76, 0.055), 0.11, 0.11, wood("oak", "z"), 0.02)


def hatch(time):
    """A curb round a hole, and a lid that lies open on the leads."""
    x, y, z = place("hatch")
    timber = wood({"before": "raw", "now": "door", "later": "rotten"}[time], "x")
    lead = old_lead(time)
    t = 0.06
    for a, b in (((x[0], x[1]), (y[0], y[0] + t)), ((x[0], x[1]), (y[1] - t, y[1])), ((x[0], x[0] + t), (y[0] + t, y[1] - t)), ((x[1] - t, x[1]), (y[0] + t, y[1] - t))):
        FLOOR.box("curb", a, b, (-0.05, z[1]), timber, 0.006, rough=0.0 if time != "later" else 0.008)
    for a, b in (((x[0] - 0.01, x[1] + 0.01), (y[0] - 0.01, y[0])), ((x[0] - 0.01, x[1] + 0.01), (y[1], y[1] + 0.01)), ((x[0] - 0.01, x[0]), y), ((x[1], x[1] + 0.01), y)):
        FLOOR.box("curb-lead", a, b, (-0.05, z[1] * 0.55), lead, 0.003, rough=0.002)
    # Nothing of the leads may be seen in the hole.
    FLOOR.box("shaft", (x[0] + t, x[1] - t), (y[0] + t, y[1] - t), (-0.04, 0.05), glow("down", (0.0, 0.0, 0.0), 0.0), 0)
    metal = iron() if time != "later" else rusty()
    for h in (0.28, 0.12):
        FLOOR.rod("rung", (x[0] + 0.14, y[1] - t - 0.05, h), (x[1] - 0.14, y[1] - t - 0.05, h), 0.0125, metal, 10)
    if time == "later":
        return
    FLOOR.box("lid", (x[1] + 0.05, x[1] + 0.86), (y[0] - 0.02, y[1] + 0.02), (0.02, 0.055), wood("raw" if time == "before" else "door", "y"), 0.005, rough=0.002, turn=(0.08, "Z", (x[1], y[0], 0)))
    for b in (y[0] + 0.1, y[1] - 0.18):
        FLOOR.box("lid-bar", (x[1] + 0.08, x[1] + 0.83), (b, b + 0.08), (0.055, 0.082), timber, 0.004, turn=(0.08, "Z", (x[1], y[0], 0)))


def lantern():
    """The stable lantern. Four panes, a ring, and a roof with a chimney."""
    x, y, z = place("lantern")
    cx, cy, w = sum(x) / 2, sum(y) / 2, (x[1] - x[0]) / 2
    tin = plain("lantern-tin", (0.05, 0.048, 0.045), 0.45, 0.7, 0.25)
    h = z[1] - 0.1
    FLOOR.box("lantern-foot", (cx - w, cx + w), (cy - w, cy + w), (0.003, 0.03), tin, 0.004)
    for a in (-1, 1):
        for b in (-1, 1):
            FLOOR.box("lantern-post", (cx + a * (w - 0.008) - 0.006, cx + a * (w - 0.008) + 0.006), (cy + b * (w - 0.008) - 0.006, cy + b * (w - 0.008) + 0.006), (0.03, h), tin, 0.001)
    for v in (-0.03, 0.03):
        FLOOR.rod("lantern-guard", (cx + v, cy - w - 0.004, 0.03), (cx + v, cy - w - 0.004, h), 0.0022, tin, 6)
    FLOOR.box("lantern-rim", (cx - w - 0.004, cx + w + 0.004), (cy - w - 0.004, cy + w + 0.004), (h, h + 0.014), tin, 0.003)
    FLOOR.lathe("lantern-roof", (cx, cy, h + 0.014), [(w * 1.2, 0), (w * 0.5, 0.055), (w * 0.42, 0.06), (w * 0.42, 0.085), (w * 0.62, 0.088), (w * 0.3, 0.112), (0.001, 0.116)], tin, 4)
    ring = [(cx + 0.05 * math.cos(a), cy, h + 0.125 + 0.05 + 0.05 * math.sin(a)) for a in [k / 24 * math.tau for k in range(25)]]
    for a, b in zip(ring, ring[1:]):
        FLOOR.rod("lantern-ring", a, b, 0.0035, tin, 6)
    wax = plain("wax", (0.74, 0.62, 0.4), 0.45)
    FLOOR.rod("lantern-candle", (cx, cy, 0.03), (cx, cy, 0.122), 0.0125, wax, 16)


def turret():
    """It ends in a point like a flame. There is no door to it, and there never was one. No time has done anything to it."""
    u, d, z = place("turret")
    cx, cy = X0 + sum(u) / 2, Y0 - sum(d) / 2
    sides, rows = 96, 150
    verts, faces = [], []
    for j in range(rows + 1):
        h = -2.0 + (z[1] + 2.0) * j / rows
        for i in range(sides):
            a = i / sides * math.tau
            if h < 1.5:
                # A round shaft that swells a little where the flame begins.
                r = 0.5 + 0.1 * kit_smooth(h, 1.1, 1.5)
                twist = 0.0
            else:
                t = (h - 1.5) / (z[1] - 1.5)
                r = 0.63 * math.sin(math.pi * (0.36 + 0.64 * t) ** 0.9) ** 1.15 * (1 - 0.2 * t) + 0.002
                r = max(r, 0.006)
                twist = 0.1 * kit_smooth(t, 0.0, 0.25) * (1 - t)
            b = a + h * 1.15
            ridge = 1 + twist * (abs(math.sin(b * 2.5)) * 2 - 1)
            lean = 0.07 * kit_smooth(h, 1.9, z[1]) ** 1.5
            verts.append((cx - lean + r * ridge * math.cos(a), cy + r * ridge * math.sin(a), h + rough((math.cos(a) * 2, math.sin(a) * 2, h * 2), 0.006)))
    for j in range(rows):
        for i in range(sides):
            k = (i + 1) % sides
            faces.append((j * sides + i, j * sides + k, (j + 1) * sides + k, (j + 1) * sides + i))
    faces.append(tuple(range(rows * sides, (rows + 1) * sides)))
    dust, grey = Style.dust, Style.grey
    Style.dust = Style.grey = 0.0
    try:
        mesh("turret", verts, faces, flame_stone(), smooth=True)
    finally:
        Style.dust, Style.grey = dust, grey


@material
def flame_stone():
    """A dark stone, without a joint in it. It is not the stone of the house."""
    n = Nodes("flame-stone")
    p = n.geo.outputs["Position"]
    large, fine = n.noise(p, 2.1, 6, 0.6, 0.8), n.noise(p, 34, 6, 0.7)
    colour = n.ramp(large, (0.3, (0.03, 0.036, 0.034)), (0.55, (0.065, 0.075, 0.07)), (0.75, (0.11, 0.122, 0.112)))
    return n.finish(colour, n.value(large, 0.3, 0.7, 0.5, 0.75), n.math("ADD", large, n.math("MULTIPLY", fine, 0.35)), 0.3, 0.008)


def kit_smooth(x, a, b):
    t = min(max((x - a) / (b - a), 0), 1)
    return t * t * (3 - 2 * t)


def ruined():
    shell.crumbs(FLOOR, (97.2, 103.5), (2.6, 4.1), 0.0, 220, 0.009, 90)
    rng = random.Random(9)
    lead = old_lead("later")
    for k in range(5):
        # Seams that have opened, and lifted.
        x, y = 98.0 + 0.8 * k, rng.uniform(2.2, 3.4)
        grid = [[(x + 0.35 * i / 6, y + 0.5 * j / 8, 0.02 + 0.09 * (j / 8) ** 2 * (1 + 0.4 * math.sin(i + k)) + rough((i, j, k), 0.01)) for i in range(7)] for j in range(9)]
        FLOOR.sheet("lifted", grid, lead, 0.003)


# What lies beyond


# The river in the builders' summer: down from the hills on the right, and in under the bank.
RIVER = [(178, 250), (150, 215), (158, 180), (132, 160), (136, 138), (112, 128), (114, 114), (98, 106), (92, 97)]


def along_river():
    """The middle of it, every few metres."""
    return [(p.x, p.y) for p in curve([(x, y, 0) for x, y in RIVER], 2.5)]


def height(x, y, time, water=()):
    """The lie of the land, from the roof. The gardens, the wall, the ravine, and the hills that close it all in."""
    away = y - Y0
    lawn = LAND + 0.25 * math.sin(x * 0.07) * kit_smooth(away, 8, 30)
    fall = -3.5 * kit_smooth(away, 50, 88)
    hills = 30 * kit_smooth(away, 125, 340) + 9 * math.sin(x * 0.012 + 0.6) * kit_smooth(away, 130, 270) + 5 * math.sin(x * 0.031 + away * 0.01) * kit_smooth(away, 135, 270)
    ground = lawn + fall + hills + rough((x * 0.06, away * 0.06, 3), 1.4) * kit_smooth(away, 40, 110) + rough((x * 0.35, away * 0.35, 8), 0.35) * kit_smooth(away, 12, 40)
    if time == "before":
        # There is no ravine yet. There is a green bank, and the river goes in under it.
        ground += 4.2 * math.exp(-(((x - 89) / 11) ** 2) - ((away - 88) / 4.5) ** 2)
        near = min((math.hypot(x - a, y - b) for a, b in water), default=99)
        return ground - 1.6 * math.exp(-((near / 3.6) ** 2))
    start, wide = (90, 15) if time == "now" else (68, 30)
    edge = start + 5 * math.sin(x * 0.055) + 3 * math.sin(x * 0.17 + 1)
    return ground - 19 * kit_smooth(away, edge, edge + 3) * (1 - kit_smooth(away, edge + wide - 3, edge + wide))


@material
def land(time):
    """Far things take the colour of the air."""
    n = Nodes(f"land-{time}")
    p = n.geo.outputs["Position"]
    large, small = n.noise(p, 0.045, 6, 0.6), n.noise(p, 0.55, 7, 0.68)
    mix = n.math("ADD", n.math("MULTIPLY", large, 0.5), n.math("MULTIPLY", small, 0.5))
    low, high = {"before": ((0.045, 0.085, 0.025), (0.19, 0.22, 0.075)), "now": ((0.012, 0.015, 0.011), (0.05, 0.055, 0.035)), "later": ((0.15, 0.15, 0.14), (0.4, 0.395, 0.37))}[time]
    up = n.node("ShaderNodeSeparateXYZ", {0: n.geo.outputs["Normal"]}).outputs[2]
    rock = {"before": (0.17, 0.15, 0.12), "now": (0.003, 0.003, 0.004), "later": (0.03, 0.03, 0.03)}[time]
    colour = n.mix(n.value(up, 0.55, 0.85), rock, n.ramp(mix, (0.36, low), (0.64, high)))
    far = n.node("ShaderNodeCameraData").outputs[1]
    air, reach, most = {"before": ((0.5, 0.66, 0.92), 520, 0.7), "now": ((0.02, 0.028, 0.045), 400, 0.85), "later": ((0.72, 0.75, 0.75), 190, 0.995)}[time]
    veil = n.value(far, 40, reach, 0, most)
    surface = n.node("ShaderNodeBsdfDiffuse", {"Color": colour, "Normal": n.bump(small, 0.5, 0.3)}).outputs[0]
    haze = n.node("ShaderNodeEmission", {"Color": air, "Strength": {"before": 1.5, "now": 0.5, "later": 0.62}[time]}).outputs[0]
    both = n.node("ShaderNodeMixShader", {0: veil, 1: surface, 2: haze}).outputs[0]
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(both, out.inputs[0])
    return n.mat


@material
def sky(time):
    n = Nodes(f"sky-{time}")
    p = n.geo.outputs["Position"]
    flat = n.node("ShaderNodeVectorMath", {0: p, 1: (0.0042, 0.0042, 0.011)}, operation="MULTIPLY").outputs[0]
    cloud = n.noise(flat, 1.0, 9, 0.6, 0.7)
    torn = n.noise(flat, 3.1, 8, 0.65, 1.2)
    mix = n.math("ADD", n.math("MULTIPLY", cloud, 0.72), n.math("MULTIPLY", torn, 0.28))
    if time == "now":
        # The moon is somewhere behind it, low on the left, and the clouds run past.
        split = n.node("ShaderNodeSeparateXYZ", {0: p})
        dx = n.math("DIVIDE", n.math("SUBTRACT", split.outputs[0], 10.0), 190.0)
        dz = n.math("DIVIDE", n.math("SUBTRACT", split.outputs[2], 72.0), 80.0)
        glow_ = n.math("EXPONENT", n.math("MULTIPLY", n.math("ADD", n.math("MULTIPLY", dx, dx), n.math("MULTIPLY", dz, dz)), -1.0))
        colour = n.ramp(mix, (0.36, (0.012, 0.018, 0.034)), (0.5, (0.035, 0.046, 0.07)), (0.62, (0.12, 0.145, 0.185)))
        strength = n.math("ADD", 0.55, n.math("MULTIPLY", glow_, 2.6))
    elif time == "before":
        colour = n.ramp(mix, (0.44, (0.3, 0.52, 0.95)), (0.54, (0.62, 0.77, 1.0)), (0.62, (1.0, 0.98, 0.93)))
        strength = 1.5
    else:
        colour = n.ramp(mix, (0.35, (0.66, 0.69, 0.69)), (0.65, (0.8, 0.82, 0.82)))
        strength = 0.66
    e = n.node("ShaderNodeEmission", {"Color": colour, "Strength": strength})
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(e.outputs[0], out.inputs[0])
    return n.mat


def beyond(time):
    rows, columns = 190, 200
    verts, faces = [], []
    water = along_river() if time == "before" else ()
    for j in range(rows + 1):
        # Nothing nearer than this can be seen over the parapet.
        y = Y0 + 1.5 + 36 * min(j / 12, 1) + 395 * (max(j - 12, 0) / (rows - 12)) ** 1.8
        wide = 18 + y * 1.25
        for i in range(columns + 1):
            x = 100 + wide * (2 * i / columns - 1)
            verts.append((x, y, height(x, y, time, water)))
    for j in range(rows):
        for i in range(columns):
            a = j * (columns + 1) + i
            faces.append((a, a + 1, a + columns + 2, a + columns + 1))
    mesh("land", verts, faces, land(time), smooth=True).lightgroup = "still"
    grid = [[(100 + 620 * (2 * i / 20 - 1), 455, -60 + 420 * j / 10) for i in range(21)] for j in range(11)]
    e = FLOOR.sheet("sky", grid, sky(time))
    e.lightgroup, e.visible_shadow, e.visible_diffuse = "still", False, False
    garden(time)
    if time == "before":
        river()


def tree(rng, x, y, z, s):
    """A few lumps that lean on each other. No two of them alike."""
    for _ in range(rng.randint(2, 5)):
        a, r = rng.uniform(0, math.tau), s * rng.uniform(0.1, 0.75)
        w = s * rng.uniform(0.45, 0.95)
        high = s * rng.uniform(0.5, 1.15)
        yield (x + r * math.cos(a), y + 0.6 * r * math.sin(a), z + high * 0.75), w, high


def garden(time):
    """Hedges, a wall, and the thorns along the ravine."""
    rng = random.Random(15)
    leaf = {"before": (0.05, 0.09, 0.024), "now": (0.01, 0.014, 0.009), "later": (0.16, 0.155, 0.14)}[time]
    hedge = plain("garden-hedge", leaf, 1.0, 0, 0.5)
    if time == "later":
        # Only the bones of them, along the edge.
        for i in range(60):
            x = 100 + rng.uniform(-62, 62)
            y = Y0 + 64 + 5 * math.sin(x * 0.055) + 3 * math.sin(x * 0.17 + 1) - rng.uniform(0, 7)
            z, s = height(x, y, time), rng.uniform(1.2, 2.8)
            for k in range(9):
                a = rng.uniform(0, math.tau)
                middle = (x + s * 0.3 * math.cos(a), y, z + s * rng.uniform(0.5, 0.9))
                FLOOR.rod("dead-thorn", (x, y, z - 0.5), middle, 0.1, hedge, 5)
                FLOOR.rod("dead-thorn", middle, (x + s * 0.9 * math.cos(a + 0.5), y, z + s * rng.uniform(1.1, 1.8)), 0.06, hedge, 5)
        return
    for x, y, long in ((74, 74, 15), (103, 72, 20), (92, 80, 9), (126, 78, 18), (52, 79, 14)):
        z = height(x + long / 2, y, time)
        FLOOR.cushion("hedge", (x, x + long), (y, y + 1.8), (z - 0.6, z + 1.7), hedge, puff=0.3, levels=3, lumps=0.9)
    wall = plain("garden-wall", (0.3, 0.27, 0.21) if time == "before" else (0.035, 0.035, 0.032), 1.0, 0, 0.4)
    for i in range(64):
        x = 14 + i * 2.7
        z = height(x + 1.3, 86.0, time)
        FLOOR.box("garden-wall", (x, x + 2.72), (85.7, 86.3), (z - 1.5, z + 1.9 + rng.uniform(-0.08, 0.08)), wall, 0.05, seed=i)
    lumps = []
    for i in range(120):
        far = rng.random()
        x = 100 + rng.uniform(-95, 95) * (1 + far)
        y = 89 + rng.uniform(-3, 4) if far < 0.35 else 118 + 190 * (far - 0.35)
        if time == "before" and min(math.hypot(x - a, y - b) for a, b in along_river()) < 7:
            continue
        lumps += tree(rng, x, y, height(x, y, time), rng.uniform(1.1, 2.9) * (1 + 0.5 * far))
    crowns("thorns", lumps, hedge)


def river():
    """It glitters, and then it goes in under a green bank and is not seen again."""
    way = along_river()
    water = plain("river", (0.3, 0.45, 0.66), 0.12, 0.3, 0.05)
    grid = []
    for i, (x, y) in enumerate(way):
        a, b = way[max(i - 1, 0)], way[min(i + 1, len(way) - 1)]
        long = math.dist(a, b)
        nx, ny = -(b[1] - a[1]) / long, (b[0] - a[0]) / long
        z = height(x, y, "before", way) + 0.75
        grid.append([(x + s * 3.3 * nx, y + s * 3.3 * ny, z) for s in (-1, 0, 1)])
    FLOOR.sheet("river", grid, water)
    light = glow("river-light", (0.92, 0.96, 1.0), 2.2)
    rng = random.Random(3)
    for _ in range(170):
        x, y, z = grid[rng.randrange(1, len(grid) - 1)][1]
        x, y = x + rng.uniform(-2, 2), y + rng.uniform(-2, 2)
        FLOOR.box("glitter", (x - 0.5, x + 0.5), (y - 0.25, y + 0.25), (z + 0.06, z + 0.1), light, 0).lightgroup = "still"
