"""The room itself: walls, floor, ceiling, windows, doors and the cabinet."""

import math
import random

import bpy
from kit import (
    HEIGHT, Frame, Style, brass, cloth, glow, iron, mesh, pane, place, plain, plaster, rough, rusty, stone, sunlit, wood,
)
from mathutils import Vector, noise

BACK, RIGHT, LEFT, FLOOR = Frame("back"), Frame("right"), Frame("left"), Frame()


def cuts(low, high, step, edges):
    """Grid lines that hit every edge exactly."""
    edges = sorted({low, high, *[e for e in edges if low < e < high]})
    lines = list(edges)
    count = round((high - low) / step)
    for i in range(1, count):
        x = low + (high - low) * i / count
        if all(abs(x - e) > step * 0.35 for e in edges):
            lines.append(x)
    return sorted(lines)


def wall(frame, name, openings, mat, u, z=(0, HEIGHT), step=0.05, bow=0.007, gone=None):
    """A wall of old plaster: never quite flat, with exact openings, and worn away where `gone` says so."""
    step = 0.022 if gone else step
    us = cuts(*u, step, [e for o in openings for e in o[:2]])
    zs = cuts(*z, step, [e for o in openings for e in o[2:]])
    verts, faces = [], []
    for line in zs:
        for uu in us:
            zz = line
            away = min([1.0] + [max(o[0] - uu, uu - o[1], o[2] - zz, zz - o[3], 0) for o in openings])
            near = min(away / 0.12, 1)
            if gone and all(abs(uu - e) > 1e-6 for o in openings for e in o[:2]) and all(abs(zz - e) > 1e-6 for o in openings for e in o[2:]):
                uu, zz = uu + rough((uu * 31, zz * 31, 1), step * 0.7), zz + rough((uu * 31, zz * 31, 5), step * 0.7)
            d = rough((uu * 1.3, zz * 1.3, len(name)), bow * 1.6) + rough((uu * 5, zz * 5, 3), bow * 0.5)
            # The lining of an opening lies right behind the plaster and must not come through it.
            verts.append(frame.local(uu, max(d * near, -0.001) if away < 0.16 else d, zz))
    row = len(us)
    for j in range(len(zs) - 1):
        for i in range(row - 1):
            cu, cz = (us[i] + us[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2
            if any(o[0] < cu < o[1] and o[2] < cz < o[3] for o in openings):
                continue
            if gone and gone(cu, cz):
                continue
            faces.append((j * row + i, j * row + i + 1, (j + 1) * row + i + 1, (j + 1) * row + i))
    obj = mesh(name, verts, faces, mat, frame.matrix, smooth=True)
    if gone:
        m = obj.modifiers.new("thick", "SOLIDIFY")
        # Thicker into the wall, never into the room, whichever way the faces happen to point.
        m.thickness, m.offset = 0.018, -1 if sum(f.normal.y * f.area for f in obj.data.polygons) < 0 else 1
    return obj


def reveal(frame, name, o, mat, depth, front=-0.002, sill=True):
    """The four sides of an opening."""
    u0, u1, z0, z1 = o
    t = 0.12
    frame.box(name + "-l", (u0 - t, u0), (-depth, front), (z0 - t, z1 + t), mat, 0.006)
    frame.box(name + "-r", (u1, u1 + t), (-depth, front), (z0 - t, z1 + t), mat, 0.006)
    frame.box(name + "-t", (u0, u1), (-depth, front), (z1, z1 + t), mat, 0.006)
    if sill:
        frame.box(name + "-b", (u0, u1), (-depth, front), (z0 - t, z0), mat, 0.006)


def courses(frame, name, u, z, mat, d=(-0.3, 0.0), size=(0.34, 0.2), holes=(), seed=1, jitter=0.006, joint=0.012, keep=None):
    """Rows of rough blocks, broken like real masonry."""
    rng = random.Random(seed)
    z0, row = z[0], 0
    while z0 < z[1] - 0.03:
        h = min(size[1] * rng.uniform(0.8, 1.2), z[1] - z0)
        if z[1] - z0 - h < 0.07:
            h = z[1] - z0
        u0 = u[0] - (size[0] * 0.5 if row % 2 else 0)
        while u0 < u[1] - 0.02:
            w = size[0] * rng.uniform(0.65, 1.3)
            a, b = max(u0, u[0]), min(u0 + w, u[1])
            if u[1] - b < 0.07:
                b = u[1]
            u0 = b
            if b - a < 0.03:
                continue
            clash = [h2 for h2 in holes if a < h2[1] - 0.01 and b > h2[0] + 0.01 and z0 < h2[3] - 0.01 and z0 + h > h2[2] + 0.01]
            for h2 in clash:
                # Shortens the block instead of dropping it, so that nothing gapes beside an opening.
                if h2[0] - a >= b - h2[1]:
                    b = h2[0]
                else:
                    a = h2[1]
            if b - a < 0.05 or (keep and not keep((a + b) / 2, z0 + h / 2)):
                continue
            out = d[1] + rng.uniform(-jitter, jitter) * 1.5
            frame.box(f"{name}-{row}", (a + joint / 2, b - joint / 2), (d[0], out), (z0 + joint / 2, z0 + h - joint / 2), mat, 0.012, rough=jitter, seed=rng.random())
        z0 += h
        row += 1


def floor(patch=None):
    """Worn flags. `patch` is a place on the right wall (u0, u1, d0, d1) where one is missing."""
    rng = random.Random(4)
    mat = stone("flag")
    FLOOR.box("bed", (-7, 7), (-4, 8), (-0.4, -0.055), stone("hearth"), 0)
    y = -2.6
    while y < 6.2:
        depth = rng.uniform(0.42, 0.66)
        x = -5.6 + rng.uniform(-0.4, 0)
        while x < 5.6:
            w = rng.uniform(0.45, 0.95)
            lift = rng.uniform(-0.004, 0.002)
            corners = [Vector((x + a * w, y + b * depth, 0)) for a in (0, 0.5, 1) for b in (0, 0.5, 1)]
            hole = False
            if patch:
                inverse = RIGHT.matrix.inverted()
                for c in corners:
                    p = inverse @ c
                    if patch[0] - 0.02 < p.x < patch[1] + 0.02 and patch[2] - 0.02 < -p.y < patch[3] + 0.02:
                        hole = True
                middle = RIGHT.world((patch[0] + patch[1]) / 2, (patch[2] + patch[3]) / 2, 0)
                hole = hole or (x < middle.x < x + w and y < middle.y < y + depth)
            tile = FLOOR.box("flag", (x + 0.004, x + w - 0.004), (y + 0.004, y + depth - 0.004), (-0.1, lift), mat, 0.009, rough=0.002, seed=rng.random())
            if hole:
                cutter = bpy.data.objects.get("cutter") or RIGHT.box("cutter", patch[:2], patch[2:], (-0.5, 0.5), None, 0)
                cutter.hide_render = True
                m = tile.modifiers.new("cut", "BOOLEAN")
                m.object, m.operation, m.solver = cutter, "DIFFERENCE", "EXACT"
                tile.modifiers.move(1, 0)
            x += w
        y += depth


def ceiling(time):
    kind = {"before": "raw", "now": "dark", "later": "rotten"}[time]
    boards, beams = wood(kind, "y"), wood("dark" if time == "now" else kind, "x")
    rng = random.Random(9)
    x = -5.6
    while x < 5.6:
        w = rng.uniform(0.17, 0.25)
        if not (time == "later" and rng.random() < 0.1):
            sag = rng.uniform(-0.02, 0) - (rng.random() ** 6 * 0.12 if time == "later" else 0)
            FLOOR.box("board", (x, x + w - 0.004), (-2.6, 6), (HEIGHT + sag, HEIGHT + 0.03 + sag), boards, 0.003, seed=rng.random())
        x += w
    FLOOR.box("loft", (-7, 7), (-4, 8), (HEIGHT + 0.2, HEIGHT + 0.3), plain("dark", (0.01, 0.01, 0.01), 1.0), 0)
    for y in (0.7, 2.1, 3.5, 4.9):
        FLOOR.box("beam", (-5.8, 5.8), (y, y + 0.2), (HEIGHT - 0.2, HEIGHT + 0.02), beams, 0.014, rough=0.008)


def clip(poly, rect):
    """Cuts a polygon to a rectangle."""
    u0, u1, z0, z1 = rect
    for axis, limit, sign in ((0, u0, 1), (0, u1, -1), (1, z0, 1), (1, z1, -1)):
        out = []
        for i, a in enumerate(poly):
            b = poly[(i + 1) % len(poly)]
            ina, inb = (a[axis] - limit) * sign >= 0, (b[axis] - limit) * sign >= 0
            if ina:
                out.append(a)
            if ina != inb:
                t = (limit - a[axis]) / (b[axis] - a[axis])
                out.append(tuple(a[k] + (b[k] - a[k]) * t for k in (0, 1)))
        poly = out
        if not poly:
            return []
    return poly


def lattice(frame, name, rect, d, glass, w=0.13, h=0.19, gone=0.0, seed=3):
    """Small diamond panes in lead. Every pane sits a little crooked, so each one catches the light alone."""
    u0, u1, z0, z1 = rect
    rng = random.Random(seed)
    verts, faces, leads = [], [], []
    rows, columns = int((z1 - z0) / h) + 2, int((u1 - u0) / w) + 2
    for r in range(-1, rows * 2):
        for c in range(-1, columns):
            cu, cz = u0 + (c + (0.5 if r % 2 else 0)) * w, z0 + r * h / 2
            diamond = [(cu - w / 2, cz), (cu, cz - h / 2), (cu + w / 2, cz), (cu, cz + h / 2)]
            shape = clip(diamond, rect)
            for a, b in ((diamond[1], diamond[2]), (diamond[2], diamond[3])):
                piece = clip([a, b, b], rect)
                if len(piece) >= 2 and math.dist(piece[0], piece[1]) > 0.01:
                    leads.append((piece[0], piece[1]))
            if len(shape) < 3 or rng.random() < gone or not glass:
                continue
            tu, tz = rng.gauss(0, 0.022), rng.gauss(0, 0.022)
            start = len(verts)
            verts += [frame.local(u, d + (u - cu) * tu + (z - cz) * tz, z) for u, z in shape]
            faces.append(tuple(range(start, start + len(shape))))
    if faces:
        mesh(name + "-panes", verts, faces, glass, frame.matrix)
    lead = plain("lead", (0.05, 0.052, 0.055), 0.55, 0.6) if Style.dust == 0 else plain("old-lead", (0.12, 0.12, 0.115), 0.9)
    for a, b in leads:
        frame.beam(name + "-lead", (a[0], d + 0.004, a[1]), (b[0], d + 0.004, b[1]), 0.007, 0.007, lead, 0.001)


def end_window(time, blind, day=False):
    u, _, z = place("endWindow")
    o = (*u, *z)
    side = {"before": plaster("before"), "now": wood("dark"), "later": plaster("later")}[time]
    reveal(BACK, "bay", o, side, 0.55, sill=False)
    timber = {"before": wood("raw"), "now": wood("dark"), "later": wood("rotten")}[time]
    w = (u[1] - u[0]) / 3
    for i in range(3):
        a, b = u[0] + i * w, u[0] + (i + 1) * w
        glass = {"before": None, "now": None if day else pane("night"), "later": pane("dirty")}[time]
        lattice(BACK, f"light{i}", (a + 0.03, b - 0.03, z[0] + 0.03, z[1] - 0.03), -0.5, glass, gone=0.34 if time == "later" else 0, seed=3 + i)
        for x in (a, b - 0.03):
            BACK.box("mullion", (x, x + 0.03), (-0.53, -0.46), z, timber, 0.005)
        for y in (z[0], z[1] - 0.03):
            BACK.box("rail", (a, b), (-0.53, -0.46), (y, y + 0.03), timber, 0.005)
    metal = iron() if time != "before" else plain("primer", (0.28, 0.06, 0.035), 0.5)
    for i in range(1, 6):
        x = u[0] + (u[1] - u[0]) * i / 6
        BACK.rod("bar", (x, -0.36, z[0]), (x, -0.36, z[1]), 0.011, metal)
    for y in (z[0] + 0.5, z[0] + 1.1):
        BACK.box("crossbar", u, (-0.367, -0.353), (y, y + 0.028), metal, 0.002)
    # The seat, and the panels under it.
    BACK.box("seat", (u[0] - 0.05, u[1] + 0.05), (-0.5, 0.05), (z[0] - 0.035, z[0]), timber, 0.012)
    BACK.box("seat-front", (u[0] - 0.05, u[1] + 0.05), (-0.05, 0.015), (0, z[0] - 0.035), timber, 0.004)
    for i in range(3):
        a = u[0] - 0.02 + i * (u[1] - u[0] + 0.04) / 3
        panel(BACK, "seat-panel", (a + 0.03, a + (u[1] - u[0] + 0.04) / 3 - 0.03), (0.1, z[0] - 0.09), 0.015, timber)
    for x in (u[0] - 0.09, u[1] + 0.01):
        BACK.box("casing", (x, x + 0.08), (-0.02, 0.028), (z[0], z[1] + 0.09), timber, 0.008)
    BACK.box("casing-top", (u[0] - 0.09, u[1] + 0.09), (-0.02, 0.034), (z[1], z[1] + 0.1), timber, 0.01)
    if time == "now":
        roller(u, z, blind, day)
    if time == "before":
        # Red lead, a brush across the pot. They stopped in the middle of the bars.
        BACK.lathe("paint-pot", (2.62, -0.2, z[0]), [(0.055, 0), (0.06, 0.12), (0.056, 0.12), (0.052, 0.09)], plain("tin", (0.3, 0.3, 0.3), 0.4, 0.8), 20)
        BACK.rod("brush", (2.55, -0.24, z[0] + 0.125), (2.75, -0.14, z[0] + 0.135), 0.009, wood("raw", "x"))


def roller(u, z, blind, day=False):
    """The blind. It hangs straight, and it is never quite where he left it."""
    bottom = z[0] + 0.03 + 0.16 * blind
    linen = (sunlit if day else cloth)("linen", (0.36, 0.27, 0.14), 300)
    grid = []
    for j in range(24):
        y = z[1] - 0.05 - (z[1] - 0.05 - bottom) * j / 23
        slack = j / 23
        grid.append([(u[0] + 0.02 + (u[1] - u[0] - 0.04) * i / 40, -0.075 + 0.006 * math.sin(i * 0.55 + 1) * slack + rough((i * 0.2, y * 2, 1), 0.012) * slack, y) for i in range(41)])
    BACK.sheet("blind", grid, linen, 0.002)
    BACK.rod("roller", (u[0] + 0.01, -0.075, z[1] - 0.045), (u[1] - 0.01, -0.075, z[1] - 0.045), 0.026, wood("dark", "x"), 14)
    BACK.box("blind-rail", (u[0] + 0.02, u[1] - 0.02), (-0.086, -0.064), (bottom - 0.03, bottom), wood("oak", "x"), 0.006)
    BACK.rod("cord", ((u[0] + u[1]) / 2, -0.06, bottom - 0.03), ((u[0] + u[1]) / 2, -0.055, bottom - 0.14), 0.0025, linen, 6)
    BACK.lathe("acorn", ((u[0] + u[1]) / 2, -0.055, bottom - 0.165), [(0.002, 0), (0.011, 0.008), (0.012, 0.018), (0.005, 0.028)], wood("oak"), 12)


def panel(frame, name, u, z, d, mat, turn=None, deep=0.012):
    """A raised panel with a moulding round it."""
    m = 0.022
    for a, b, c, e in ((u[0], u[1], z[0], z[0] + m), (u[0], u[1], z[1] - m, z[1]), (u[0], u[0] + m, z[0], z[1]), (u[1] - m, u[1], z[0], z[1])):
        frame.box(name + "-mould", (a, b), (d - 0.004, d + deep), (c, e), mat, 0.006, turn=turn)
    frame.box(name, (u[0] + m + 0.03, u[1] - m - 0.03), (d - 0.004, d + deep * 0.8), (z[0] + m + 0.03, z[1] - m - 0.03), mat, 0.01, turn=turn)


# Placed so that they never hide the two lights, neither from the table nor from the door.
BARS = (2.15, 2.4)


def side_window(time, state, day=False):
    u, _, z = place("sideWindow")
    o = (*u, *z)
    side = plaster({"before": "before", "now": "now", "later": "later"}[time])
    reveal(RIGHT, "slit", o, side, 0.38)
    timber = {"before": wood("raw"), "now": wood("dark"), "later": wood("rotten")}[time]
    glass = {"before": None, "now": None if day else pane("night"), "later": pane("dirty")}[time]
    broken = state in ("broken", "dirtyBroken")
    rect = (u[0] + 0.02, u[1] - 0.02, z[0] + 0.02, z[1] - 0.02)
    middle = (u[0] + u[1]) / 2
    if glass and not broken and state != "face":
        RIGHT.box("glass-l", (rect[0], middle), (-0.306, -0.3), (rect[2], rect[3]), glass, 0)
        RIGHT.box("glass-r", (middle, rect[1]), (-0.306, -0.3), (rect[2], rect[3]), glass, 0)
    if broken:
        RIGHT.box("glass-l", (rect[0], middle), (-0.306, -0.3), (rect[2], rect[3]), glass, 0)
        rng = random.Random(8)
        corners = [(middle, rect[2]), (rect[1], rect[2]), (rect[1], rect[3]), (middle, rect[3])]
        for i, (a, b) in enumerate(zip(corners, corners[1:] + corners[:1])):
            for k in range(3):
                p, q = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in (k / 3, (k + 1) / 3)]
                mid = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
                centre = ((middle + rect[1]) / 2, (rect[2] + rect[3]) / 2)
                reach = rng.uniform(0.15, 0.55)
                tip = tuple(mid[n] + (centre[n] - mid[n]) * reach for n in (0, 1))
                mesh("shard", [RIGHT.local(x, -0.303, y) for x, y in (p, q, tip)], [(0, 1, 2)], glass, RIGHT.matrix)
        for i in range(9):
            x, dd = rng.uniform(u[0], u[1]), rng.uniform(-0.25, -0.02)
            mesh("splinter", [RIGHT.local(x + rng.uniform(-0.03, 0.03), dd + rng.uniform(-0.03, 0.03), z[0] + rng.uniform(0.002, 0.012)) for _ in range(3)], [(0, 1, 2)], pane("dirty") if time == "later" else plain("shine", (0.25, 0.3, 0.32), 0.08), RIGHT.matrix)
    for x in (u[0], middle - 0.011, u[1] - 0.022):
        RIGHT.box("sash", (x, x + 0.022), (-0.32, -0.285), z, timber, 0.003)
    for y in (z[0], z[1] - 0.022):
        RIGHT.box("sash", u, (-0.32, -0.285), (y, y + 0.022), timber, 0.003)
    metal = iron() if time != "before" else plain("primer", (0.28, 0.06, 0.035), 0.5)
    for x in BARS:
        RIGHT.rod("small-bar", (x, -0.12, z[0]), (x, -0.12, z[1]), 0.0095, metal, 12)
    if time == "now":
        spots = {"lights": (2.235, 2.325, 0.0055), "near": (2.231, 2.324, 0.009), "face": None, "dark": None, "broken": None}[state]
        if spots:
            for x in spots[:2]:
                e = RIGHT.lathe("point", (x, -0.292, 1.525), [(0.0005, 0), (spots[2], spots[2] * 0.8), (spots[2] * 0.8, spots[2] * 1.7), (0.0005, spots[2] * 3)], glow("point", (1.0, 0.72, 0.34), 9), 10)
                e.lightgroup = "still"


def bent(amount, boards=False):
    """How far the garden door leans into the room at a place."""
    u, _, z = place("gardenDoor")

    def d(x, y):
        a = min(max((x - u[0]) / (u[1] - u[0]), 0), 1)
        b = min(max(y / z[1], 0), 1)
        # Held by the hinges on the left and by the bolts on the right. The middle gives.
        across = math.sin(math.pi * a**0.85) ** 0.9
        up = 0.62 + 0.38 * math.sin(math.pi * min(b * 1.15, 1))
        edge = amount * 0.22 * a**4
        return amount * across * up + edge

    return d


def slab(frame, name, u, d, z, mat, shift, steps=(3, 14)):
    """A plank that follows a bend."""
    verts, faces = [], []
    nu, nz = steps
    for dd in d:
        for j in range(nz + 1):
            for i in range(nu + 1):
                x, y = u[0] + (u[1] - u[0]) * i / nu, z[0] + (z[1] - z[0]) * j / nz
                verts.append(frame.local(x, dd + shift(x, y), y))
    n = (nu + 1) * (nz + 1)
    at = lambda s, i, j: s * n + j * (nu + 1) + i
    for j in range(nz):
        for i in range(nu):
            faces.append((at(0, i, j), at(0, i + 1, j), at(0, i + 1, j + 1), at(0, i, j + 1)))
            faces.append((at(1, i, j), at(1, i, j + 1), at(1, i + 1, j + 1), at(1, i + 1, j)))
    for i in range(nu):
        faces.append((at(0, i, 0), at(1, i, 0), at(1, i + 1, 0), at(0, i + 1, 0)))
        faces.append((at(0, i, nz), at(0, i + 1, nz), at(1, i + 1, nz), at(1, i, nz)))
    for j in range(nz):
        faces.append((at(0, 0, j), at(0, 0, j + 1), at(1, 0, j + 1), at(1, 0, j)))
        faces.append((at(0, nu, j), at(1, nu, j), at(1, nu, j + 1), at(0, nu, j + 1)))
    centre = frame.local(sum(u) / 2, sum(d) / 2, sum(z) / 2)
    from mathutils import Matrix

    return mesh(name, [v - centre for v in verts], faces, mat, frame.matrix @ Matrix.Translation(centre), bevel=0.004)


def door_leaf(frame, u, z, shift, kind, planks=6, bolts=None, seed=2):
    """Planks on ledges with a brace, long strap hinges on the left. `bolts` is how far each has given."""
    rng = random.Random(seed)
    w = (u[1] - u[0]) / planks
    for i in range(planks):
        gap = rng.uniform(0.002, 0.005)
        slab(frame, f"plank{i}", (u[0] + i * w + gap / 2, u[0] + (i + 1) * w - gap / 2), (-0.045, 0.0), (z[0] + 0.012 + rng.uniform(0, 0.006), z[1] - 0.006), wood(kind, "z"), shift)
    for y in (0.22, 0.94, 1.7):
        slab(frame, "ledge", (u[0] + 0.03, u[1] - 0.03), (0.0, 0.028), (y, y + 0.14), wood(kind, "x"), shift, (18, 2))
    metal = iron()
    for y in (0.25, 1.73):
        slab(frame, "strap", (u[0] - 0.03, u[0] + 0.62), (0.028, 0.035), (y, y + 0.055), metal, shift, (14, 1))
        for k in range(5):
            x = u[0] + 0.06 + k * 0.125
            frame.lathe("nail", (x, 0.035 + shift(x, y + 0.027), y + 0.0275), [(0.012, 0), (0.011, 0.003), (0.004, 0.007)], metal, 10, "y").scale.y = -1
    for i in range(planks):
        for y in (0.29, 1.01, 1.77):
            x = u[0] + (i + 0.5) * w + rng.uniform(-0.02, 0.02)
            frame.lathe("nail", (x, 0.028 + shift(x, y), y), [(0.008, 0), (0.007, 0.003), (0.002, 0.005)], metal, 8, "y").scale.y = -1
    return metal


def bolt(frame, edge, z, d, metal, given=0.0, drawn=0.0):
    """A long iron bolt in two staples, shot into the frame. `given`: 1 bent, 2 pulling its screws. `drawn`: how far back, in metres."""
    a, b = edge - 0.3, edge + 0.055
    tilt = 0.05 if given == 2 else 0.0
    frame.box("bolt-plate", (a + 0.02, edge - 0.03), (d(a) + 0.028, d(a) + 0.034), (z - 0.045, z + 0.045), metal, 0.002, turn=(tilt, "Y", (edge - 0.03, 0, z)))
    for x in (a + 0.05, edge - 0.07):
        out = 0.012 if given == 2 and x > edge - 0.1 else 0
        frame.box("staple", (x, x + 0.024), (d(x) + 0.03 + out, d(x) + 0.064 + out), (z - 0.026, z + 0.026), metal, 0.006)
    points = [(a - drawn, d(a) + 0.05), (edge - 0.09 - drawn, d(edge - 0.09) + 0.05 + 0.02 * given), (edge + 0.005 - drawn, max(d(edge), 0) * 0.5 + 0.046 + (0.012 if given else 0) + 0.4 * d(edge - drawn) * bool(drawn)), (b - drawn, 0.046 + (d(edge - 0.05) if drawn > 0.05 else 0))]
    for (x0, d0), (x1, d1) in zip(points, points[1:]):
        frame.rod("bolt", (x0, d0, z), (x1, d1, z), 0.0125, plain("worn-iron", (0.16, 0.155, 0.15), 0.32, 0.95) if Style.dust == 0 else metal, 12)
    frame.rod("bolt-knob", (a + 0.09 - drawn, d(a) + 0.05, z), (a + 0.09 - drawn, d(a) + 0.1, z - 0.01), 0.009, metal, 10)
    frame.box("keeper", (edge + 0.02, edge + 0.065), (0.026, 0.064), (z - 0.03, z + 0.03), metal, 0.005)
    if given == 2:
        for k, (x, y) in enumerate(((a + 0.045, z + 0.036), (a + 0.045, z - 0.036), (a + 0.2, z + 0.036))):
            frame.rod("screw", (x, d(x) + 0.02, y), (x + 0.004 * k, d(x) + 0.056, y - 0.004), 0.004, plain("bright", (0.5, 0.48, 0.44), 0.3, 0.9), 8)


def door_frame(frame, u, top, mat, d=(-0.14, 0.03), w=0.1):
    frame.box("jamb-l", (u[0] - w, u[0]), d, (0, top + w), mat, 0.008)
    frame.box("jamb-r", (u[1], u[1] + w), d, (0, top + w), mat, 0.008)
    frame.box("lintel", (u[0] - w - 0.03, u[1] + w + 0.03), (d[0], d[1] + 0.012), (top, top + w * 1.3), mat, 0.01)


def props(kind, shoe, count, spare):
    """Two square props with iron shoes, from the boards down to the stone stop."""
    for i in range(count):
        x = 0.65 + i * 0.28
        RIGHT.beam("prop", (x, 0.6, 0.05), (x, 0.17, 1.56), 0.085, 0.075, wood(kind, "z"), 0.006)
        shoes(RIGHT, (x, 0.6, 0.05), (x, 0.17, 1.56), shoe)
    for i in range(spare):
        x = 1.55 + (1 - i) * 0.17
        RIGHT.beam("spare", (x, 0.34, 0.02), (x + 0.02, 0.06, 1.62), 0.085, 0.075, wood(kind, "z"), 0.006)
        shoes(RIGHT, (x, 0.34, 0.02), (x + 0.02, 0.06, 1.62), shoe)


def spare_boards():
    """The three boards, stood against the wall behind the props, one beside another and with their feet in a row."""
    for i, (x, lean) in enumerate(((1.545, 0.012), (1.655, -0.006), (1.785, 0.016))):
        foot, head = (x, 0.15 + 0.045 * i, 0.004), (x + lean, 0.03 + 0.034 * i, 1.25)
        RIGHT.beam("spare-board", foot, head, 0.18, 0.03, wood("raw", "z"), 0.005)


def shoes(frame, a, b, mat):
    a, b = Vector(a), Vector(b)
    way = (b - a).normalized()
    frame.beam("shoe", tuple(a - way * 0.012), tuple(a + way * 0.11), 0.097, 0.087, mat, 0.003)


def cross_boards(kind, shift):
    rng = random.Random(6)
    for y in (0.45, 0.95, 1.45):
        tilt = rng.uniform(-0.012, 0.012)
        slope = lambda x, _y: 0
        RIGHT.box("cross", (0.17 + rng.uniform(0, 0.03), 1.43 + rng.uniform(-0.02, 0.02)), (0.085, 0.13), (y, y + 0.18), wood(kind, "x"), 0.005, turn=(tilt, "Y", (0.8, 0.1, y + 0.09)), rough=0.002, seed=y)


def cabinet(time, state):
    u, _, z = place("cabinet")
    o = (*u, *z)
    timber = {"before": wood("raw"), "now": wood("oak"), "later": wood("rotten")}[time]
    inside = stone("wall") if time != "now" else plaster("niche") if False else stone("wall")
    # The niche: rough stone behind, so that chalk can be written on it.
    BACK.box("niche-back", (u[0] - 0.02, u[1] + 0.02), (-0.46, -0.4), (z[0] - 0.05, z[1] + 0.05), plain("bare", (0.2, 0.17, 0.13), 0.95, 0, 0.1) if time == "before" else plain("limewash", (0.15, 0.13, 0.1) if time == "now" else (0.17, 0.17, 0.16), 0.95), 0)
    reveal(BACK, "niche", o, inside, 0.42)
    if time != "before":
        w = 0.07
        for a, b, c, e in ((u[0] - w, u[0], z[0] - w, z[1] + w), (u[1], u[1] + w, z[0] - w, z[1] + w), (u[0], u[1], z[1], z[1] + w), (u[0], u[1], z[0] - w, z[0])):
            BACK.box("cabinet-frame", (a, b), (-0.03, 0.022), (c, e), timber, 0.008)
        BACK.box("cabinet-head", (u[0] - w - 0.03, u[1] + w + 0.03), (-0.02, 0.05), (z[1] + w, z[1] + w + 0.045), timber, 0.012)
    if state != "shut":
        chalk(BACK, ["PROPS IN HERE", "WHEN DONE"], ((u[0] + u[1]) / 2, -0.399, 1.46), 0.074)
    if state == "shut":
        cabinet_door(u, z, timber, 0)
    elif state in ("full", "empty"):
        cabinet_door(u, z, timber, math.radians(98))
    elif state in ("shoes", "bare"):
        cabinet_door(u, z, timber, math.radians(94), sag=0.035)
    elif state == "fallen":
        cabinet_door(u, z, timber, 0, fallen=True)
    if state == "full":
        for i, x in enumerate((3.32, 3.47, 3.98)):
            BACK.beam("board", (x, -0.18, z[0]), (x + 0.02, -0.36, 1.72 - 0.06 * i), 0.18 if i < 2 else 0.12, 0.028, wood("raw", "z"), 0.004)
        for x in (3.68, 3.82):
            a, b = (x, -0.13, z[0] + 0.012), (x - 0.015, -0.32, 1.66)
            BACK.beam("prop", a, b, 0.085, 0.075, wood("raw", "z"), 0.006)
            shoes(BACK, a, b, iron())
    if state in ("fallen", "shoes"):
        rng = random.Random(5)
        for i, x in enumerate((3.36, 3.55, 3.74, 3.93)):
            BACK.box("iron-shoe", (x - 0.05, x + 0.05), (-0.24, -0.14), (z[0], z[0] + 0.11), rusty(), 0.006, turn=(rng.uniform(-0.15, 0.15), "Z", (x, -0.19, 0)))
            BACK.box("rot", (x - 0.036, x + 0.036), (-0.225, -0.155), (z[0] + 0.1, z[0] + 0.125 + rng.uniform(0, 0.05)), wood("rotten"), 0.01, rough=0.012, seed=i)
    if time == "later":
        crumbs(BACK, (u[0] + 0.05, u[1] - 0.05), (-0.36, -0.05), z[0], 40, 0.018, 7)


# Letters as strokes, on a grid of 4 by 6.
STROKES = {
    "A": ["0,0 2,6 4,0", "0.8,2.2 3.3,2.3"], "D": ["0,0 0,6", "0,6 2.6,5.4 3.8,3 2.6,0.6 0,0"], "E": ["3.4,6 0,6 0,0 3.6,0.1", "0,3.1 2.7,3.2"],
    "H": ["0,0 0,6", "4,0 3.9,6", "0,3 4,3.2"], "I": ["0.6,0 0.6,6"], "N": ["0,0 0.1,6 3.8,0 3.9,6"], "O": ["2,6 0.3,4.6 0,2.6 0.9,0.3 2.4,0 3.9,1.8 3.9,4.2 2.8,5.9 1.8,6"],
    "P": ["0,0 0.1,6", "0,6 2.8,5.8 3.6,4.5 2.6,3 0,2.8"], "R": ["0,0 0.1,6", "0,6 2.8,5.8 3.5,4.6 2.6,3.2 0,2.9", "1.5,3 3.9,0"],
    "S": ["3.5,5.2 2.2,6 0.6,5.4 0.5,4 3.2,2.4 3.5,1 2.2,0 0.2,0.7"], "T": ["2,0 2,6", "0,5.9 4,6"], "W": ["0,6 1,0 2.2,4 3.2,0 4.4,6"],
}


def chalk(frame, lines, at, size, flat=False):
    """Writes with a lump of lime: broken strokes, heavier where the hand turned."""
    rng = random.Random(len(lines[0]) * 7)
    white = plain("chalk", (0.8, 0.79, 0.74) if Style.dust == 0 else (0.62, 0.62, 0.58), 1.0, 0, 0.2)
    unit = size / 6
    for n, text in enumerate(lines):
        width = sum(2.6 if c in " I" else 5.6 for c in text) * unit
        x, base = -width / 2, -n * size * 1.55
        for c in text:
            tilt, lift = rng.uniform(-0.05, 0.09), rng.uniform(-0.5, 0.5)
            for stroke in STROKES.get(c, []):
                points = [tuple(float(v) for v in p.split(",")) for p in stroke.split()]
                fine = []
                for a, b in zip(points, points[1:]):
                    steps = max(2, int(math.dist(a, b) * 2.2))
                    fine += [(a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps) for k in range(steps)]
                fine.append(points[-1])
                spots = []
                for px, py in fine:
                    py = py + lift + rng.uniform(-0.12, 0.12)
                    spots.append((x + (px + py * tilt + rng.uniform(-0.1, 0.1)) * unit, base + py * unit))
                for p, q in zip(spots, spots[1:]):
                    if rng.random() < 0.06:
                        continue
                    w = unit * rng.uniform(0.55, 1.0)
                    if flat:
                        a, b = (at[0] + p[0], at[1] - p[1], at[2]), (at[0] + q[0], at[1] - q[1], at[2])
                    else:
                        a, b = (at[0] + p[0], at[1], at[2] + p[1]), (at[0] + q[0], at[1], at[2] + q[1])
                    if math.dist(a, b) > 1e-5:
                        frame.beam("chalk", a, b, w, w * 0.35, white, 0)
            x += (2.6 if c in " I" else 5.6) * unit


def cabinet_door(u, z, mat, angle, sag=0.0, fallen=False):
    """Two panels in a frame, brass keyhole, hung on the left."""
    turn = (-angle, "Z", (u[0], 0.0, 0)) if angle else None
    if fallen:
        turn = (math.radians(-68), "X", (0, 0.42, 0.0))
    z = (z[0] + 0.004 - sag, z[1] - 0.004 - sag)
    if fallen:
        z = (0.03, 0.03 + z[1] - z[0])
    dd = 0.0 if not fallen else 0.42
    s = 0.11
    box = lambda n, a, b, c, e, f=(-0.03, 0.0), m=mat, bv=0.004: BACK.box(n, (a, b), (f[0] + dd, f[1] + dd), (c, e), m, bv, turn=turn)
    box("stile", u[0] + 0.004, u[0] + s, *z)
    box("stile", u[1] - s, u[1] - 0.004, *z)
    middle = z[0] + (z[1] - z[0]) * 0.46
    for c, e in ((z[0], z[0] + s * 1.3), (middle, middle + s), (z[1] - s, z[1])):
        box("rail", u[0] + s, u[1] - s, c, e)
    for c, e in ((z[0] + s * 1.3, middle), (middle + s, z[1] - s)):
        box("field", u[0] + s, u[1] - s, c, e, (-0.022, -0.012))
        if fallen and c > middle:
            continue
        panel(BACK, "door-panel", (u[0] + s, u[1] - s), (c, e), -0.012 + dd, mat, turn)
    y = middle + s / 2
    x = u[1] - s / 2
    box("escutcheon", x - 0.021, x + 0.021, y - 0.042, y + 0.042, (0.0, 0.004), brass(), 0.002)
    box("keyhole", x - 0.005, x + 0.005, y - 0.02, y + 0.008, (0.003, 0.0048), plain("hole", (0.002, 0.002, 0.002), 1.0), 0)
    for hz in (z[0] + 0.2, z[1] - 0.26):
        box("hinge", u[0] - 0.012, u[0] + 0.035, hz, hz + 0.09, (-0.002, 0.006), brass(), 0.002)


def crumbs(frame, u, d, z, count, size, seed, mat=None):
    """Rubble: bits of plaster and stone."""
    rng = random.Random(seed)
    mat = mat or stone("wall")
    for _ in range(count):
        s = size * rng.paretovariate(2.4) * 0.7
        s = min(s, size * 4)
        x, y = rng.uniform(*u), rng.uniform(*d)
        frame.box("crumb", (x - s, x + s), (y - s * 0.8, y + s * 0.8), (z - s * 0.2, z + s * rng.uniform(0.5, 1.1)), mat, s * 0.3, turn=(rng.uniform(0, 3), "Z", (x, y, 0)), rough=s * 0.35, seed=rng.random())


def garden_door(time, state, floor_state):
    u, _, z = place("gardenDoor")
    top = z[1]
    if time == "before":
        opening(u, top)
        return
    timber = wood("dark" if time == "now" else "rotten")
    door_frame(RIGHT, u, top, timber)
    kind = "door" if time == "now" else "rotten"
    if state == "forced":
        folded_door(u, top)
    # `bare`: everything has been taken away from it, and so many of its bolts have been drawn.
    bare = int(state[4:]) if state.startswith("bare") else None
    # `taken`: the same, and what is missing has been carried away.
    boards = int(state[-1]) if state.startswith(("boards", "taken")) else None
    if state.startswith(("shut", "bare")) or boards is not None or state == "standing":
        level = int(state[4:]) if state.startswith("shut") else 0
        amount = {0: 0.0, 1: 0.055, 2: 0.095, 3: 0.13, 4: 0.17}[level] if state.startswith("shut") else 0.03
        d = bent(amount)
        metal = door_leaf(RIGHT, (u[0] + 0.006, u[1] - 0.006 - (0.02 if level >= 3 else 0)), (0, top), d, kind)
        given = [0, 2 if level >= 4 else 0, 1 if level >= 2 else 0]
        # The top one first, then the lower one, and the one in the middle only three parts out.
        back = [0.11 if (bare or 0) >= 2 else 0, 0.033 if bare == 3 else 0, 0.11 if (bare or 0) >= 1 else 0]
        for y, g, b in zip((0.63, 1.16, 1.63), given, back):
            bolt(RIGHT, u[1], y, lambda x: d(x, 1.0), metal, g, b)
        # The latch that lifts and drops.
        RIGHT.box("latch", (u[1] - 0.2, u[1] + 0.03), (d(1.2, 1.36) + 0.03, d(1.2, 1.36) + 0.042), (1.34, 1.365), metal, 0.003)
        RIGHT.rod("latch-ring", (u[1] - 0.15, d(1.15, 1.32) + 0.03, 1.31), (u[1] - 0.15, d(1.15, 1.32) + 0.075, 1.29), 0.008, metal)
    if bare is not None:
        props("raw", iron(), 0, 2)
        spare_boards()
    if boards is not None or state in ("standing", "forced"):
        new = "raw" if time == "now" else "rotten"
        shoe = iron() if time == "now" else rusty()
        cross_boards(new, None)
        count = 2 if boards is None else boards
        props(new, shoe, count, 2 - count if state.startswith("boards") and time == "now" else 0)
    if state in ("fallen", "tilted"):
        lying_door(u, state == "tilted")


def folded_door(u, top):
    """Held as high as the boards go. Above them something has leaned on it until it lay over into the room."""
    metal, timber, across = iron(), wood("rotten", "z"), wood("rotten", "x")
    rng = random.Random(31)
    planks, fold = 6, 1.64
    w = (u[1] - u[0]) / planks
    flat = lambda x, y: 0.0
    # The hinge holds its side for longest.
    leans = (14, 31, 58, 74, 69, 81)
    for i, lean in enumerate(leans):
        a, b = u[0] + i * w + 0.002, u[0] + (i + 1) * w - 0.002
        torn = 0.03 * rng.random()
        slab(RIGHT, f"plank{i}", (a, b), (-0.045, 0.0), (0.014, fold - 0.02 - torn), timber, flat)
        turn = (-math.radians(lean), "X", (a, 0.0, fold))
        high = top - 0.01 - rng.uniform(0, 0.03)
        RIGHT.box(f"plank-over{i}", (a, b), (-0.045, 0.0), (fold + 0.01, high), timber, 0.004, turn=turn, rough=0.003, seed=i)
        if i != 3:
            RIGHT.box("ledge", (a + (0.03 if i == 0 else -0.004), b + (0.004 if i < 5 else -0.03)), (0.0, 0.028), (1.71, 1.85), across, 0.004, turn=turn, rough=0.004, seed=i)
        if i < 3:
            RIGHT.box("strap", (a - (0.03 if i == 0 else 0.004), b + 0.004), (0.028, 0.035), (1.73, 1.785), metal, 0.002, turn=turn)
        # Old wood does not break across. It goes into long splinters.
        for _ in range(9):
            x, s = rng.uniform(a + 0.008, b - 0.008), rng.uniform(0.004, 0.012)
            foot, long, bow = fold - 0.05, rng.uniform(0.05, 0.16), math.radians(lean) * rng.uniform(0.2, 0.75)
            d = rng.uniform(-0.04, -0.004)
            RIGHT.beam("splinter", (x, d, foot), (x + rng.uniform(-0.01, 0.01), d + long * math.sin(bow), foot + long * math.cos(bow)), s, s * 0.6, timber, 0.001)
    for y in (0.22, 0.94):
        slab(RIGHT, "ledge", (u[0] + 0.03, u[1] - 0.03), (0.0, 0.028), (y, y + 0.14), across, flat, (18, 2))
    slab(RIGHT, "strap", (u[0] - 0.03, u[0] + 0.62), (0.028, 0.035), (0.25, 0.305), metal, flat, (14, 1))
    for y in (0.63, 1.16):
        bolt(RIGHT, u[1], y, lambda x: 0.0, metal, 0)
    # The top bolt is still shot. It holds a piece of wood as long as a hand.
    RIGHT.box("keeper", (u[1] + 0.02, u[1] + 0.065), (0.026, 0.064), (1.6, 1.66), metal, 0.005)
    RIGHT.rod("bolt", (u[1] - 0.07, 0.07, 1.6), (u[1] + 0.055, 0.046, 1.63), 0.0125, metal, 12)
    RIGHT.box("latch", (u[1] - 0.2, u[1] + 0.03), (0.03, 0.042), (1.34, 1.365), metal, 0.003)
    for _ in range(26):
        x, d, t, long = rng.uniform(0.1, 1.7), rng.uniform(0.25, 1.5), rng.uniform(0, 3.1), rng.uniform(0.05, 0.26)
        RIGHT.beam("chip", (x, d, 0.008), (x + long * math.cos(t), d + long * math.sin(t), 0.012), rng.uniform(0.008, 0.03), 0.008, timber, 0.002)


def lying_door(u, tilted):
    """Broken in and flat on the floor, or caught on the stone that somebody set there."""
    before = set(bpy.data.objects)
    d = lambda x, y: 0.006 * math.sin(x * 3) + 0.005 * math.sin(y * 4)
    metal = door_leaf(RIGHT, u, (0, 2.0), d, "rotten")
    RIGHT.rod("bolt", (u[1] - 0.3, 0.05, 1.16), (u[1] + 0.06, 0.07, 1.13), 0.0125, metal)
    from mathutils import Matrix

    pivot = RIGHT.local(0.8, 0.06, 0.0)
    fall = math.radians(-88.2 if not tilted else -83.5)
    # Falls into the room round its lower edge, and a little askew.
    move = Matrix.Translation(Vector((0.02, 0, 0.05 if not tilted else 0.03))) @ Matrix.Translation(pivot) @ Matrix.Rotation(math.radians(2.5), 4, "Z") @ Matrix.Rotation(-fall, 4, "X") @ Matrix.Translation(-pivot)
    for obj in set(bpy.data.objects) - before:
        obj.matrix_world = RIGHT.matrix @ move @ RIGHT.matrix.inverted() @ obj.matrix_world


def opening(u, top):
    """The hole in the wall in the builders' summer: two props under a beam, and a sheet drawn aside."""
    raw = wood("raw", "z")
    RIGHT.box("lintel-beam", (u[0] - 0.28, u[1] + 0.28), (-0.3, 0.06), (top + 0.02, top + 0.24), wood("raw", "x"), 0.01, rough=0.006)
    for x in (0.44, 1.12):
        a, b = (x, 0.02, 0.03), (x, 0.02, top + 0.02)
        RIGHT.beam("prop", a, b, 0.085, 0.075, raw, 0.006)
        shoes(RIGHT, a, b, plain("new-iron", (0.1, 0.1, 0.105), 0.4, 0.9))
        RIGHT.box("wedge", (x - 0.07, x + 0.07), (-0.05, 0.09), (0.0, 0.028), wood("raw", "x"), 0.003)
    canvas = cloth("sheet", (0.72, 0.68, 0.58), 260)
    RIGHT.rod("line", (u[0] - 0.25, -0.16, top - 0.02), (u[1] + 0.2, -0.16, top - 0.03), 0.005, canvas, 6)
    grid = []
    for j in range(40):
        t = j / 39
        y = (top - 0.02) * (1 - t) + 0.05 * t
        row = []
        for i in range(60):
            s = i / 59
            wide = 0.34 + 0.1 * t
            x = u[0] - 0.08 + wide * s
            fold = math.sin(s * 30 + 1.5 * math.sin(t * 3)) * (0.022 + 0.022 * t)
            row.append((x, -0.16 + fold + 0.09 * t * t * math.sin(s * 3 + 1), y - 0.012 * abs(math.sin(s * 15)) * (1 - t)))
        grid.append(row)
    RIGHT.sheet("canvas", grid, canvas, 0.002)


def key_wall(time, state):
    """The wall beside the garden door, and the stone in it."""
    u, _, z = place("markedStone")
    if time == "before":
        # Half built. Everything is bedded in, except the marked stone and the course on top.
        block = stone("dressed")
        around = [(u[0], u[1], z[0], z[1])]
        courses(RIGHT, "fresh", (1.4, 1.93), (0.0, 1.98), block, (-0.3, 0.0), (0.3, 0.19), around, 21, 0.004, 0.014)
        hollow(RIGHT, u, z, block)
        if state in ("marked", "blank"):
            RIGHT.box("marked", (u[0] + 0.006, u[1] - 0.006), (-0.28, 0.012), (z[0] + 0.006, z[1] - 0.006), block, 0.01, rough=0.003, seed=3)
            if state == "marked":
                flame_mark(RIGHT, (u[0] + u[1]) / 2, 0.0135, (z[0] + z[1]) / 2, 0.075)
        else:
            RIGHT.box("pulled", (1.5, 1.83), (0.16, 0.42), (0.004, 0.25), block, 0.01, turn=(0.3, "Z", (1.66, 0.3, 0)), rough=0.003, seed=3)
            if state == "packet":
                paper = plain("paper", (0.72, 0.66, 0.5), 0.9, 0, 0.12)
                # It leans on the back of the hollow, as the key in it still will when the paper is gone.
                a, b = 0.62, z[0] + 0.004
                foot, head = (1.705, -0.17, b + 0.03), (1.705 - 0.17 * math.sin(a), -0.205, b + 0.03 + 0.17 * math.cos(a))
                RIGHT.beam("packet", foot, head, 0.036, 0.075, paper, 0.012)
                at = lambda t: tuple(foot[k] + (head[k] - foot[k]) * t for k in range(3))
                RIGHT.beam("string", at(0.44), at(0.475), 0.039, 0.078, plain("twine", (0.4, 0.28, 0.14), 1.0), 0.012)
        return
    if time == "now":
        if state == "crack":
            # Hair cracks round one stone, under the plaster.
            points = [(u[0], z[0]), (u[1], z[0] + 0.01), (u[1] - 0.005, z[1]), (u[0] + 0.01, z[1] - 0.005), (u[0], z[0])]
            crack(points, 31)
            crack([(u[1] - 0.005, z[1]), (u[1] + 0.05, z[1] + 0.13), (u[1] + 0.03, z[1] + 0.27)], 32)
            crack([(u[0], z[0]), (u[0] - 0.05, z[0] - 0.09)], 33)
        return
    hollow(RIGHT, u, z, stone("wall"))
    RIGHT.box("fallen-stone", (1.53, 1.85), (0.31, 0.54), (0.0, 0.23), stone("dressed"), 0.012, turn=(0.25, "Z", (1.69, 0.42, 0)), rough=0.006)
    flame_mark(RIGHT, 1.745, 0.572, 0.12, 0.07, math.radians(-14.3))
    floor_z = z[0] + 0.006
    # The key leans on the back of the hollow, so that anyone who looks in sees what it is. What it
    # leaves behind has its shape: a print in rust, or a clean one in the dust.
    size, turn = 0.14, 0.62
    middle = floor_z + size * 0.5 * math.cos(turn) + 0.004
    if state == "key":
        # No dust falls in there. The rust has to be seen from the room.
        key(RIGHT, (1.665, -0.217, middle), rusty(0.12), size, turn, 0.25)
    if state == "stain":
        key(RIGHT, (1.665, -0.2425, middle), plain("stain", (0.13, 0.024, 0.008), 1.0, 0, 0.3), size, turn, 0)
        crumbs(RIGHT, (1.6, 1.76), (-0.235, -0.17), floor_z, 90, 0.0016, 14, plain("stain", (0.13, 0.024, 0.008), 1.0, 0, 0.3))
    if state == "hollow":
        key(RIGHT, (1.665, -0.2425, middle), plain("clean-patch", (0.46, 0.44, 0.39), 1.0, 0, 0.12), size, turn, 0)


def hollow(frame, u, z, mat):
    """The place behind a stone that has been taken out."""
    t, deep = 0.1, 0.3
    frame.box("hollow-back", (u[0] - t, u[1] + t), (-deep - 0.05, -0.24), (z[0] - t, z[1] + t), mat, 0)
    frame.box("hollow-floor", (u[0] - 0.02, u[1] + 0.02), (-deep, -0.012), (z[0] - t, z[0] + 0.004), mat, 0.006)


def crack(points, seed):
    rng = random.Random(seed)
    dark = plain("crack", (0.022, 0.017, 0.01), 1.0)
    for (u0, z0), (u1, z1) in zip(points, points[1:]):
        n = max(3, int(math.dist((u0, z0), (u1, z1)) / 0.022))
        last = (u0, z0)
        for i in range(1, n + 1):
            t = i / n
            wobble = 0 if i == n else 1
            p = (u0 + (u1 - u0) * t + rng.uniform(-0.011, 0.011) * wobble, z0 + (z1 - z0) * t + rng.uniform(-0.011, 0.011) * wobble)
            # A hair wide, and gone in places. The eye joins it up.
            w = rng.uniform(0.0009, 0.0024)
            if rng.random() > 0.2:
                RIGHT.beam("crack", (last[0], 0.0085, last[1]), (p[0], 0.0085, p[1]), w, 0.008, dark, 0)
            last = p


def flame_mark(frame, u, d, z, size, turn=0.0):
    """The mason's mark: a small flame, cut with a chisel."""
    dark = plain("cut", (0.035, 0.028, 0.02), 1.0)
    outline = []
    for i in range(25):
        t = i / 24 * math.tau
        y = math.cos(t)
        w = 0.42 * math.sin(t) * (1 - 0.42 * y) * (1 if y < 0.2 else max(0.0, 1 - (y - 0.2) * 0.75))
        outline.append((w * size, y * size))
    co, si = math.cos(turn), math.sin(turn)
    for a, b in zip(outline, outline[1:]):
        p, q = [(u + x * co, d + x * si, z + y) for x, y in (a, b)]
        if math.dist(p, q) > 1e-4:
            frame.beam("mark", p, q, 0.006, 0.006, dark, 0)
    p, q = (u, d, z - size * 0.65), (u, d, z + size * 0.15)
    frame.beam("mark", p, q, 0.005, 0.006, dark, 0)


def key(frame, at, mat, length, turn, lean=None):
    """An old cabinet key. It lies flat, or stands on its bit with the bow leaning back."""
    co, si = math.cos(turn), math.sin(turn)
    along, across, up = (co, si, 0), (-si, co, 0), (0, 0, 1)
    if lean is not None:
        cl, sl = math.cos(lean), math.sin(lean)
        along, across, up = (si, co * sl, -co * cl), (co, -si * sl, si * cl), (0, cl, sl)
    p = lambda a, b, c=0: tuple(at[k] + a * along[k] + b * across[k] + c * up[k] for k in range(3))
    size = length / 0.11
    frame.rod("key-shaft", p(-length * 0.25, 0), p(length * 0.5, 0), 0.004 * size, mat, 8)
    # The bow is one round ring.
    n, m = 40, 10
    verts = []
    for i in range(n):
        t = i * math.tau / n
        for j in range(m):
            q = j * math.tau / m
            out = 0.0035 * math.cos(q)
            verts.append(frame.local(*p(-length * 0.4 + math.cos(t) * (0.017 + out) * size, math.sin(t) * (0.02 + out) * size, 0.0035 * size * math.sin(q))))
    faces = [(i * m + j, (i + 1) % n * m + j, (i + 1) % n * m + (j + 1) % m, i * m + (j + 1) % m) for i in range(n) for j in range(m)]
    mesh("key-bow", verts, faces, mat, frame.matrix, smooth=True)
    for a, w in ((0.44, 0.02), (0.36, 0.015)):
        q, r = p(length * a, 0), p(length * a, w * size)
        frame.beam("key-bit", q, r, 0.007 * size, 0.004 * size, mat, 0)


def stop(name, frame, mat, worn=True):
    """The stone a prop is set against. Eleven years, or a hundred and fifty, have hollowed it."""
    u, d, z = place(name)
    nu, nd = 14, 6
    grid = lambda top: [
        [
            (
                u[0] + (u[1] - u[0]) * i / nu + rough((j * 0.8, i, 1), 0.012 if worn else 0.004),
                d[0] + (d[1] - d[0]) * j / nd + rough((i * 0.8, j, 2), 0.012 if worn else 0.004),
                (z[1] - (0.032 * math.exp(-(((i / nu - 0.5) * 3.2) ** 2)) * (0.4 + 0.6 * (1 - j / nd)) if worn else 0) + rough((i * 0.4, j * 0.4, len(name)), 0.007) - (0.012 * max(0, rough((i * 0.9, j * 0.9, 3), 1.6)) if i in (0, nu) or j in (0, nd) else 0)) if top else -0.05,
            )
            for i in range(nu + 1)
        ]
        for j in range(nd + 1)
    ]
    verts, faces = [], []
    for level in (True, False):
        verts += [frame.local(*p) for row in grid(level) for p in row]
    n, row = (nu + 1) * (nd + 1), nu + 1
    for j in range(nd):
        for i in range(nu):
            a = j * row + i
            faces += [(a, a + 1, a + row + 1, a + row), (n + a, n + a + row, n + a + row + 1, n + a + 1)]
    edge = [i for i in range(row)] + [j * row + nu for j in range(1, nd + 1)] + [nd * row + i for i in range(nu - 1, -1, -1)] + [j * row for j in range(nd - 1, 0, -1)]
    for a, b in zip(edge, edge[1:] + edge[:1]):
        faces.append((a, b, n + b, n + a))
    return mesh(name, verts, faces, mat, frame.matrix, bevel=0.012)
