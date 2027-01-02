"""The spur of rock on which there was a house. It is a fine evening in June, and the sun is low, and behind whoever is looking.

`ruin`: two stones to lift, a bramble without a leaf on it, and the shadow of one who has come here alone.
`ruinafter`: the same place an hour later in the light, or a quarter of an hour. Three things are not the same.
"""

import math
import random

import bpy
import kit
import stuff
from kit import Frame, Nodes, cloth, lamp, material, mesh, plain, reset, rough
from mathutils import Matrix, Vector
from plants import Growth, crowns, curve
from stuff import boulder, ease, rock

FLOOR = Frame()
RUIN = kit.LAYOUT


def here(name):
    return tuple(tuple(RUIN["onFloor"][name][k]) for k in "xyz")


def brink(x):
    """Where the ground ends. The chasm goes round the spur on two sides of it."""
    return 10.6 - 1.15 * ease(x, 0.5, 2.6) - 3.9 * ease(x, 3.1, 5.6) + 2.2 * ease(-x, 2.0, 9.0) + 0.35 * math.sin(x * 1.3) + rough((x * 0.9, 2, 1), 0.7)


def bare(x, y):
    """In front of whoever stands here the rock itself comes up, worn flat. 1 in the middle of it, and nought where the grass begins."""
    far = math.hypot((x + 0.72) / 1.3, (y - 4.1) / 2.25) + 0.22 * rough((x * 1.3, y * 1.3, 8), 1.6) + 0.1 * rough((x * 4, y * 4, 9), 1.6)
    return 1 - ease(far, 0.86, 1.02)


def ground(x, y):
    dip = 0.10 * math.sin(x * 0.7 + 1) * math.sin(y * 0.5) + rough((x * 0.5, y * 0.5, 3), 0.28) + rough((x * 1.9, y * 1.9, 5), 0.09)
    flat = 1 - 0.75 * math.exp(-((x - 1.0) ** 2 + (y - 3.8) ** 2) / 1.6)
    flat *= 1 - 0.8 * bare(x, y)
    return dip * flat + 0.03 * bare(x, y) - 0.9 * ease(y, brink(x) - 0.5, brink(x) + 0.1) ** 2


@material
def turf():
    n = Nodes("turf")
    p = n.geo.outputs["Position"]
    large, small, fine = n.noise(p, 0.5, 6, 0.6), n.noise(p, 3.5, 7, 0.68), n.noise(p, 26, 6, 0.7)
    mix = n.math("ADD", n.math("MULTIPLY", large, 0.4), n.math("ADD", n.math("MULTIPLY", small, 0.35), n.math("MULTIPLY", fine, 0.25)))
    grass = n.ramp(mix, (0.34, (0.03, 0.04, 0.013)), (0.5, (0.075, 0.095, 0.028)), (0.66, (0.15, 0.15, 0.055)))
    up = n.node("ShaderNodeSeparateXYZ", {0: n.geo.outputs["Normal"]}).outputs[2]
    rock_ = n.ramp(small, (0.3, (0.05, 0.042, 0.032)), (0.7, (0.19, 0.16, 0.125)))
    colour = n.mix(n.value(up, 0.5, 0.8), rock_, grass)
    # The slab is pale, and has cracks that the frost has made, with a little earth in them.
    there = n.node("ShaderNodeVertexColor", layer_name="bare").outputs[0]
    slab = n.ramp(n.math("ADD", n.math("MULTIPLY", large, 0.5), n.math("MULTIPLY", small, 0.5)), (0.34, (0.2, 0.185, 0.155)), (0.52, (0.34, 0.32, 0.275)), (0.68, (0.46, 0.435, 0.38)))
    cracks = n.node("ShaderNodeTexVoronoi", {"Vector": n.node("ShaderNodeVectorMath", {0: p, 1: n.node("ShaderNodeVectorMath", {0: n.node("ShaderNodeTexNoise", {"Vector": p, "Scale": 1.6, "Detail": 7}).outputs[1], 1: (0.5, 0.5, 0.0)}, operation="MULTIPLY").outputs[0]}, operation="ADD").outputs[0], "Scale": 0.9}, feature="DISTANCE_TO_EDGE").outputs[0]
    slab = n.mix(n.math("MULTIPLY", n.value(cracks, 0.0015, 0.007, 0.8, 0), n.value(n.noise(p, 1.1, 4, 0.5), 0.42, 0.56)), slab, (0.05, 0.045, 0.03))
    spots = n.node("ShaderNodeTexVoronoi", {"Vector": p, "Scale": 6.0}).outputs[0]
    slab = n.mix(n.math("MULTIPLY", n.math("MULTIPLY", n.value(spots, 0.14, 0.24, 1, 0), n.value(large, 0.5, 0.6)), 0.6), slab, (0.42, 0.36, 0.14))
    return n.finish(n.mix(there, colour, slab), 1.0, n.math("ADD", small, n.math("MULTIPLY", fine, 0.6)), n.value(there, 0, 1, 0.7, 0.35), 0.06)


@material
def old_stone(light=1.0):
    """Cut once, and rained on since. There is lichen on it, in rings."""
    n = Nodes(f"old-stone-{light}")
    p = n.geo.outputs["Position"]
    large, small, fine = n.noise(p, 2.6, 7, 0.65, 0.5), n.noise(p, 15, 8, 0.7), n.noise(p, 95, 5, 0.7)
    each = n.math("MULTIPLY", n.math("SUBTRACT", n.info.outputs["Random"], 0.5), 0.22)
    tone = n.math("ADD", n.math("ADD", n.math("MULTIPLY", large, 0.55), n.math("MULTIPLY", small, 0.45)), each)
    k = light
    colour = n.ramp(tone, (0.34, (0.07 * k, 0.066 * k, 0.058 * k)), (0.52, (0.17 * k, 0.16 * k, 0.138 * k)), (0.68, (0.29 * k, 0.275 * k, 0.24 * k)))
    spots = n.node("ShaderNodeTexVoronoi", {"Vector": p, "Scale": 7.0}).outputs[0]
    there = n.math("MULTIPLY", n.value(spots, 0.18, 0.27, 1, 0), n.value(large, 0.48, 0.6))
    colour = n.mix(n.math("MULTIPLY", there, 0.75), colour, n.ramp(small, (0.4, (0.34, 0.35, 0.28)), (0.6, (0.44, 0.33, 0.09))))
    up = n.node("ShaderNodeSeparateXYZ", {0: n.geo.outputs["Normal"]}).outputs[2]
    moss = n.math("MULTIPLY", n.value(up, 0.35, 0.85), n.value(n.noise(p, 3.1, 5, 0.6), 0.5, 0.62))
    colour = n.mix(n.math("MULTIPLY", moss, 0.85), colour, (0.06, 0.08, 0.018))
    return n.finish(colour, 0.95, n.math("ADD", n.math("ADD", large, n.math("MULTIPLY", small, 0.7)), n.math("MULTIPLY", fine, 0.3)), 0.9, 0.012)


def block(name, at, size, turn, mat, seed):
    """A stone that has been squared by somebody, and then has fallen off a wall."""
    rng = random.Random(seed)
    made = FLOOR.box(name, (-size[0] / 2, size[0] / 2), (-size[1] / 2, size[1] / 2), (-size[2] / 2, size[2] / 2), mat, 0.016, rough=0.014, seed=seed)
    tip = Matrix.Rotation(turn[0], 4, "X") @ Matrix.Rotation(turn[1], 4, "Y")
    made.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(turn[2], 4, "Z") @ tip @ made.matrix_world
    return made


def spur():
    verts, faces = [], []
    rows, columns = 260, 300
    for j in range(rows + 1):
        t = j / rows
        for i in range(columns + 1):
            x = (i / columns * 2 - 1)
            x = 13 * (0.45 * x + 0.55 * x**3)
            y = 1.3 + (brink(x) + 0.25 - 1.3) * t
            verts.append((x, y, ground(x, y)))
    w = columns + 1
    for j in range(rows):
        for i in range(columns):
            faces.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i))
    made = mesh("spur", verts, faces, turf(), smooth=True)
    layer = made.data.color_attributes.new("bare", "FLOAT_COLOR", "POINT")
    for i, (x, y, _) in enumerate(verts):
        v = bare(x, y)
        layer.data[i].color = (v, v, v, 1)


def blades(count, where, seed, long=(0.08, 0.3), colours=((0.05, 0.085, 0.02), (0.1, 0.13, 0.035), (0.24, 0.2, 0.085))):
    """June grass. It has come up between everything, and is in seed."""
    rng = random.Random(seed)
    for part, colour in enumerate(colours):
        verts, faces = [], []
        for _ in range([count // 2, count // 3, count // 6][part]):
            spot = where(rng)
            if not spot:
                continue
            x, y = spot
            z = ground(x, y) - 0.01
            high = rng.uniform(*long) * (1.45 if part == 2 else 1)
            a = rng.gauss(0.5, 0.9)
            lean = Vector((math.cos(a), math.sin(a), 0)) * high * rng.uniform(0.15, 0.6)
            foot = Vector((x, y, z))
            # A blade is never thinner than it can be drawn.
            wide = max(0.0022, 0.0006 * math.hypot(x, y)) * (0.75 if part == 2 else 1)
            side = Vector((math.cos(a + 1.57), math.sin(a + 1.57), 0)) * wide
            n = len(verts)
            middle = foot + lean * 0.35 + Vector((0, 0, high * 0.6))
            verts += [foot - side, foot + side, middle + side * 0.8, middle - side * 0.8, foot + lean + Vector((0, 0, high))]
            faces += [(n, n + 1, n + 2, n + 3), (n + 3, n + 2, n + 4)]
        mesh("blades", verts, faces, plain(f"june-{part}", colour, 0.6, 0, 0.3))


def clear_of_stones(x, y):
    (a, b), (c, d), _ = here("flatStone")
    return not (a - 0.25 < x < b + 0.12 and c - 0.2 < y < d + 0.1)


def near(rng):
    x = rng.gauss(0.3, 3.0)
    y = 1.9 + 8.6 * rng.random() ** 1.7
    if y > brink(x) - 0.05 or abs(x) > 1.2 * y + 1.0:
        return None
    # It does not grow on the rock, and not where somebody has been standing.
    if not clear_of_stones(x, y) or bare(x, y) > 0.12 or rng.random() < 0.8 * math.exp(-((x - 0.75) ** 2 + (y - 2.9) ** 2) / 1.1):
        return None
    return x, y


def daisies():
    """It is June, and nobody has come up here with a scythe."""
    rng = random.Random(77)
    white, hearts = ([], []), ([], [])
    for _ in range(420):
        spot = near(rng)
        if not spot or rng.random() > 0.35 + 0.65 * (rough((spot[0] * 0.8, spot[1] * 0.8, 5), 1.0) > 0.05):
            continue
        x, y = spot
        p = Vector((x, y, ground(x, y) + rng.uniform(0.1, 0.24)))
        out = Vector((rng.uniform(-0.4, 0.4), -0.7, 1)).normalized()
        side = out.cross(Vector((0, 1, 0))).normalized()
        up = side.cross(out)
        for (verts, faces), r, lift in ((white, rng.uniform(0.012, 0.017), 0), (hearts, 0.005, 0.002)):
            n = len(verts)
            verts.append(p + out * lift)
            verts += [p + out * lift + (side * math.cos(k / 10 * math.tau) + up * math.sin(k / 10 * math.tau)) * r for k in range(10)]
            faces += [(n, n + 1 + k, n + 1 + (k + 1) % 10) for k in range(10)]
    mesh("daisies", *white, plain("daisy", (0.75, 0.73, 0.66), 0.9, 0, 0.1))
    mesh("daisy-hearts", *hearts, plain("daisy-heart", (0.6, 0.4, 0.04), 0.9, 0, 0.1))


def at_the_edge(rng):
    x = rng.uniform(-11, 9)
    return x, brink(x) - 0.06 - 0.9 * rng.random() ** 2


# What is left of it


def outline(s, top):
    """How high the wall still is, from its left end to its right one."""
    return top * (0.88 + 0.12 * math.sin(s * 5.0)) * (1 - 0.95 * ease(s, 0.42, 1.02)) * (1 - 0.42 * ease(-s, -0.26, 0.03)) + 0.12 * math.sin(s * 31) + 0.08 * math.sin(s * 57)


def fragment():
    """One piece of a wall, and it is a yard thick. Part of a round-headed opening is still in it, and nothing to be seen through that."""
    (x0, x1), (y0, y1), (_, top) = here("fragment")
    mat = old_stone(0.95)
    rng = random.Random(8)
    wide, deep = x1 - x0, 0.95
    z, course = -0.15, 0
    while z < top:
        high = rng.choice((0.13, 0.17, 0.21, 0.26, 0.32))
        # It is highest a little to the left of the middle, and comes down to the right in steps.
        x = x0 + rng.uniform(-0.1, 0.1)
        while x < x1:
            long = rng.choice((0.17, 0.25, 0.34, 0.45, 0.62)) * rng.uniform(0.85, 1.15)
            mid = x + long / 2
            s = (mid - x0) / wide
            limit = min(outline(t, top) for t in (s - 0.07, s, s + 0.1)) + rough((mid * 2, course, 1), 0.35)
            # A slit, such as one shoots out of.
            slit = abs(mid - (x0 + 0.34 * wide)) < 0.33 and 1.25 < z < 2.15
            if z + high * 0.5 < limit and not slit:
                for d in (0, 1):
                    if d == 1 and rng.random() < 0.12:
                        continue
                    y = y0 + 0.25 * d * 2 + rng.uniform(-0.03, 0.03) + 0.25
                    block("wall-stone", (mid, y, z + high / 2), (long - 0.016, 0.5, high - 0.014), (rng.uniform(-0.035, 0.035), rng.uniform(-0.03, 0.03), rng.uniform(-0.05, 0.05)), mat, rng.randint(0, 9999))
            x += long
        z += high
        course += 1
    # Mortar behind all the joints.
    dark = plain("old-mortar", (0.13, 0.12, 0.1), 1.0, 0, 0.5)
    grid = []
    for side in (0.07, 0.93):
        row = []
        for i in range(41):
            s = i / 40
            limit = outline(min(s + 0.1, 1.05), top) - 0.32
            row.append((x0 + 0.1 + (wide - 0.25) * s, y0 + side * deep, max(limit, 0.0)))
        grid.append(row)
    down = [[(p[0], p[1], -0.2) for p in row] for row in grid]
    FLOOR.sheet("core", [down[0], grid[0], grid[1], down[1]], dark)
    # A wall like this is two faces, and between them whatever was lying about.
    for k in range(150):
        s = rng.uniform(0.34, 1.0)
        r = rng.uniform(0.07, 0.17)
        z = outline(min(s + 0.06, 1.05), top) - rng.uniform(0.1, 0.5)
        if z > 0:
            boulder("filling", (x0 + wide * s, y0 + rng.uniform(0.2, 0.85), z), (r * 1.2, r, r), mat, 1200 + k, 0.8, 12)
    hole = plain("slit-dark", (0.01, 0.01, 0.011), 1.0)
    mid = x0 + 0.34 * wide
    FLOOR.box("slit", (mid - 0.12, mid + 0.12), (y0 + 0.02, y0 + 0.1), (1.3, 2.2), hole, 0)
    for s in (-1, 1):
        for k in range(4):
            block("slit-side", (mid + s * 0.25, y0 + 0.22, 1.33 + 0.235 * k), (0.26, 0.5, 0.222), (0, 0, 0.01 * k), mat, 300 + k + 9 * s)
    block("slit-top", (mid, y0 + 0.24, 2.33), (0.86, 0.52, 0.2), (0, 0.02, 0), mat, 77)
    # Plaster that has held on, low down where it was behind something.
    white = plain("last-plaster", (0.33, 0.315, 0.27), 0.95, 0, 0.6)
    sides = 260
    for cx, cz, r, seed in ((x0 + 1.85, 0.62, 0.42, 4), (x0 + 0.45, 0.45, 0.3, 11)):
        torn = lambda a: 1 + 0.34 * rough((math.cos(a) * 0.9, math.sin(a) * 0.9, seed), 1.3) + 0.1 * rough((math.cos(a) * 3, math.sin(a) * 3, seed), 1.3) + 0.03 * rough((math.cos(a) * 11, math.sin(a) * 11, seed), 1.3)
        ring = [(cx + r * 1.25 * torn(a) * math.cos(a), y0 - 0.045, cz + r * torn(a) * math.sin(a)) for a in (i / sides * math.tau for i in range(sides))]
        back = [(x, y + 0.09, z) for x, y, z in ring]
        # A fan, since an outline like that is not one that can be filled in any other way.
        fan = [(2 * sides, i, (i + 1) % sides) for i in range(sides)]
        mesh("plaster", [*ring, *back, (cx, y0 - 0.045, cz)], [*fan, *((i, (i + 1) % sides, sides + (i + 1) % sides, sides + i) for i in range(sides))], white)


def rubble():
    """Everything else. It lies where it has fallen, and most of it has not fallen here but into the chasm."""
    mat = old_stone(1.0)
    rng = random.Random(15)
    (x0, x1), (y0, y1), (_, top) = here("rubble")
    for k in range(74):
        t = rng.random()
        x, y = rng.uniform(x0, x1), y0 + (y1 - y0) * t
        if x < 1.9 and y < 4.45:
            continue
        pile = top * 0.62 * math.exp(-(((x - 1.5) / 1.3) ** 2 + ((y - 5.3) / 0.6) ** 2)) * rng.random()
        size = (rng.uniform(0.22, 0.58), rng.uniform(0.2, 0.42), rng.uniform(0.14, 0.3))
        block("fallen", (x, y, ground(x, y) + size[2] * 0.3 + pile), size, (rng.gauss(0, 0.32), rng.gauss(0, 0.32), rng.uniform(0, 3.1)), mat, 500 + k)
    for k in range(70):
        x, y = rng.uniform(-3.6, 4.4), rng.uniform(3.2, 8.6)
        if not clear_of_stones(x, y) or bare(x, y) > 0.3 or y > brink(x) - 0.3:
            continue
        r = rng.uniform(0.04, 0.15)
        boulder("small", (x, y, ground(x, y) + r * 0.25), (r, r * rng.uniform(0.7, 1.1), r), mat, 700 + k, 0.7, 12)
    # The foot of the wall goes on towards the edge. One can see how thick it was.
    for k in range(9):
        block("footing", (-1.1 + 0.52 * k, 7.0 + 0.16 * k, 0.05), (0.5, 0.72, 0.3 - 0.018 * k), (0, rng.gauss(0, 0.05), 0.3 + rng.gauss(0, 0.05)), mat, 900 + k)


def splinters():
    """It was the leg of a desk. It has been turned on a lathe, and nobody has done that to a tree."""
    (x0, x1), (y0, y1), _ = here("splinters")
    grey = plain("grey-wood", (0.2, 0.175, 0.14), 0.95, 0, 0.6)
    a, b = Vector((x0 + 0.06, y0 + 0.16, 0.05)), Vector((x1 - 0.16, y0 + 0.52, 0.2))
    way = (b - a).normalized()
    side = way.cross(Vector((0, 0, 1))).normalized()
    up = side.cross(way)
    rings, verts, faces = 70, [], []
    for i in range(rings + 1):
        t = i / rings
        r = 0.026 + 0.012 * math.sin(t * 14) * (0.2 < t < 0.75) + (0.014 if 0.16 < t < 0.2 or 0.74 < t < 0.78 else 0) - 0.02 * ease(t, 0.9, 1.0)
        for k in range(16):
            q = k / 16 * math.tau
            jag = 0.05 * rough((k * 0.9, 3, 1), 1.0) * ease(t, 0.9, 1.0)
            verts.append(a + way * ((b - a).length * t + jag) + (side * math.cos(q) + up * math.sin(q)) * r)
        if i:
            o = (i - 1) * 16
            faces += [(o + k, o + (k + 1) % 16, o + 16 + (k + 1) % 16, o + 16 + k) for k in range(16)]
    mesh("desk-leg", verts, faces, grey, smooth=True)
    rng = random.Random(4)
    for k in range(7):
        x, y, long = rng.uniform(x0, x1 - 0.2), rng.uniform(y0, y1), rng.uniform(0.18, 0.5)
        q = rng.uniform(-0.6, 0.9)
        p = (x, y, ground(x, y) + 0.03)
        FLOOR.beam("splinter", p, (x + long * math.cos(q), y + long * math.sin(q), ground(x, y) + 0.04 + rng.uniform(0, 0.1)), rng.uniform(0.02, 0.08), rng.uniform(0.008, 0.018), grey, 0.002)
    brass = plain("old-brass", (0.3, 0.22, 0.08), 0.5, 0.7, 0.5)
    FLOOR.lathe("desk-ring", (x0 + 0.52, y0 + 0.08, ground(x0 + 0.5, y0) + 0.02), [(0.026, 0), (0.03, 0.004), (0.026, 0.008), (0.021, 0.004), (0.026, 0)], brass, 30)


# The bramble


def bush(flowering):
    """In the evening light there is nothing on it but thorns. Later it is a rose, and always has been."""
    (x0, x1), (y0, y1), (_, top) = here("bush")
    growth, rng = Growth(31), random.Random(31)
    mid = ((x0 + x1) / 2, (y0 + y1) / 2)
    tips = []
    for k in range(30):
        a = rng.uniform(0, math.tau)
        foot = Vector((mid[0] + 0.22 * math.cos(a), mid[1] + 0.2 * math.sin(a), ground(*mid) - 0.03))
        out, high = rng.uniform(0.35, 1.05), top * rng.uniform(0.5, 1.02)
        way = Vector((math.cos(a) * out * 0.95, math.sin(a) * out * 0.6, 0))
        points = [foot, foot + way * 0.18 + Vector((0, 0, high * 0.5)), foot + way * 0.55 + Vector((0, 0, high * 0.93)), foot + way * 0.92 + Vector((0, 0, high * 0.9)), foot + way * 1.2 + Vector((0, 0, high * rng.uniform(0.45, 0.75)))]
        line = growth.cane(points, rng.uniform(0.008, 0.015), 0.003, 20, 7, 0.03, 0.12)
        for p, q in zip(line, line[1:]):
            t = (p - foot).length / (high + out)
            if t > 0.22 and rng.random() < 0.085:
                b = rng.uniform(0, math.tau)
                turn = Vector((math.cos(b), math.sin(b) * 0.7, rng.uniform(-0.3, 0.7))) * rng.uniform(0.14, 0.42)
                twig = growth.cane([p, p + turn * 0.55 + Vector((0, 0, 0.05)), p + turn], 0.005, 0.002, 22, 5, 0.03)
                tips.append((twig[-1], turn.normalized()))
                if flowering:
                    for s in twig[1::2]:
                        growth.spray(s, Vector((rng.uniform(-1, 1), rng.uniform(-1, 0.6), rng.uniform(-0.3, 0.8))).normalized(), Vector((rng.uniform(-0.4, 0.4), -0.5, 1)).normalized(), 0.05)
            if flowering and t > 0.18 and rng.random() < 0.55:
                growth.spray(p, Vector((rng.uniform(-1, 1), rng.uniform(-1, 0.6), rng.uniform(-0.3, 0.8))).normalized(), Vector((rng.uniform(-0.4, 0.4), -0.5, 1)).normalized(), 0.055)
    growth.finish("old" if flowering else "dead", "june")
    if flowering:
        flowers(tips, rng)


def flowers(tips, rng):
    """Five petals, and a great many of them: it has gone back to being a wild one. It is the colour of the one in the jar."""
    petals = [([], []) for _ in range(3)]
    hearts = ([], [])
    for at, way in tips:
        for _ in range(rng.choice((1, 1, 2, 3))):
            p = at + Vector([rng.uniform(-0.05, 0.05) for _ in range(3)])
            # They look to where the light is, and that is where we stand.
            out = (way * 0.5 + Vector((rng.uniform(-0.6, 0.6), -1.0, rng.uniform(0.1, 0.9)))).normalized()
            side = out.cross(Vector((0, 0, 1))).normalized()
            up = side.cross(out)
            size = rng.uniform(0.034, 0.05)
            verts, faces = petals[rng.randrange(3)]
            spin = rng.uniform(0, 1.2)
            for k in range(5):
                a = spin + k / 5 * math.tau
                n = len(verts)
                verts.append(p)
                for b, r, lift in ((-0.52, 0.72, 0.2), (-0.26, 1.02, 0.34), (0, 0.9, 0.28), (0.26, 1.02, 0.34), (0.52, 0.72, 0.2)):
                    q = a + b * 1.15
                    verts.append(p + (side * math.cos(q) + up * math.sin(q)) * size * r + out * size * lift)
                faces += [(n, n + 1, n + 2), (n, n + 2, n + 3), (n, n + 3, n + 4), (n, n + 4, n + 5)]
            hv, hf = hearts
            n = len(hv)
            hv.append(p + out * size * 0.3)
            for k in range(8):
                q = k / 8 * math.tau
                hv.append(p + (side * math.cos(q) + up * math.sin(q)) * size * 0.2 + out * size * 0.16)
            hf += [(n, n + 1 + k, n + 1 + (k + 1) % 8) for k in range(8)]
    for k, colour in enumerate(((0.62, 0.2, 0.24), (0.72, 0.33, 0.35), (0.78, 0.5, 0.48))):
        mesh("petals", *petals[k], petal(k, colour), smooth=False)
    mesh("hearts", *hearts, plain("rose-heart", (0.6, 0.42, 0.06), 0.8, 0, 0.2))


@material
def petal(k, colour):
    """Thin enough for the sun to come through."""
    n = Nodes(f"petal-{k}")
    a = n.node("ShaderNodeBsdfDiffuse", {"Color": (*colour, 1)}).outputs[0]
    b = n.node("ShaderNodeBsdfTranslucent", {"Color": (*colour, 1)}).outputs[0]
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeMixShader", {0: 0.4, 1: a, 2: b}).outputs[0], out.inputs[0])
    return n.mat


# The book


def find(state):
    """Two stones, and under them, in the only dry place on this rock, a book."""
    mat = old_stone(1.12)
    (x0, x1), (y0, y1), (_, flat) = here("flatStone")
    mid = ((x0 + x1) / 2, (y0 + y1) / 2)
    if state == "after":
        block("flat", (mid[0], mid[1], flat - 0.13), (x1 - x0 - 0.03, y1 - y0, 0.25), (0.02, -0.015, 0.06), mat, 41)
        block("under", (mid[0] - 0.05, mid[1] + 0.04, 0.05), (0.7, 0.5, 0.3), (0, 0.03, -0.12), mat, 43)
        # The two that have been lifted.
        block("above", (1.98, 3.3, ground(1.98, 3.3) + 0.12), (0.5, 0.4, 0.27), (0.08, -0.1, 0.5), mat, 21)
        block("below", (0.2, 4.1, ground(0.2, 4.1) + 0.13), (0.56, 0.46, 0.29), (-0.1, 0.07, -0.3), mat, 22)
        return
    (a0, a1), (b0, b1), (c0, c1) = here("stoneBelow")
    (d0, d1), (e0, e1), (f0, f1) = here("stoneAbove")
    for k, (x, y, s, t) in enumerate(((0.47, 3.76, (0.24, 0.42, 0.26), 0.2), (1.4, 3.78, (0.26, 0.46, 0.25), -0.15), (0.95, 4.12, (0.72, 0.24, 0.3), 0.05))):
        block("bed", (x, y, ground(x, y) + 0.06), s, (0.03, 0.02 * k, t), mat, 60 + k)
    dust = plain("dry-earth", (0.13, 0.1, 0.065), 1.0, 0, 0.5)
    FLOOR.sheet("hollow", [[(0.5 + 0.95 * i / 24, 3.42 + 0.62 * j / 16, 0.012 + rough((i * 0.3, j * 0.3, 4), 0.022)) for i in range(25)] for j in range(17)], dust)
    if state == "two":
        block("above", ((d0 + d1) / 2, (e0 + e1) / 2, (f0 + f1) / 2), (d1 - d0, e1 - e0, f1 - f0 - 0.02), (0.05, -0.06, 0.22), mat, 21)
    else:
        block("above", (1.98, 3.3, ground(1.98, 3.3) + 0.12), (0.5, 0.4, 0.27), (0.08, -0.1, 0.5), mat, 21)
    if state in ("two", "one"):
        block("below", ((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2), (a1 - a0, b1 - b0, c1 - c0 - 0.02), (-0.03, 0.04, -0.1), mat, 22)
    else:
        block("below", (0.2, 4.1, ground(0.2, 4.1) + 0.13), (0.56, 0.46, 0.29), (-0.1, 0.07, -0.3), mat, 22)
        diary((0.94, 3.68, 0.045), math.radians(-14))


def diary(at, turn, big=1.0):
    """Shut. One corner of it is crumpled, where the stone has been, and the back is broken."""
    leather, pages = plain("old-binding", (0.085, 0.045, 0.024), 0.75, 0, 0.5), plain("old-pages", (0.5, 0.42, 0.27), 0.95, 0, 0.3)
    m = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(0.05, 4, "X") @ Matrix.Scale(big, 4)
    w, h, t = 0.13, 0.18, 0.042

    def leafy(name, z, grow, mat, curl):
        grid = []
        for j in range(25):
            row = []
            for i in range(19):
                x, y = (i / 18 * 2 - 1) * (w + grow), (j / 24 * 2 - 1) * (h + grow)
                # The corner.
                c = ease((x / w + y / h) / 2, 0.45, 1.05)
                row.append(tuple(m @ Vector((x - 0.05 * c, y - 0.05 * c, z + curl * c * (0.05 + 0.02 * math.sin(x * 90) + 0.02 * math.sin(y * 70)) + rough((x * 9, y * 9, z * 50), 0.006)))))
            grid.append(row)
        return FLOOR.sheet(name, grid, mat, 0.004)

    leafy("cover", 0.0, 0.006, leather, 0.0)
    for k in range(7):
        leafy("leaves", 0.005 + k * (t - 0.008) / 7, -0.002 - 0.001 * (k % 3), pages, 0.25 + 0.1 * k)
    leafy("cover", t, 0.006, leather, 1.0)
    back = FLOOR.box("spine", (-w - 0.012, -w + 0.004), (-h - 0.005, h + 0.005), (-0.003, t + 0.006), leather, 0.005, rough=0.003)
    back.matrix_world = m @ back.matrix_world


def after(beside):
    _, _, (_, flat) = here("flatStone")
    diary((0.9, 3.58, flat + 0.005), math.radians(9))
    (x0, x1), (y0, y1), _ = here("beside")
    at = Vector(((x0 + x1) / 2, (y0 + y1) / 2, flat + 0.003))
    if beside == "second":
        # Green cloth, and it has been in the rain as well. There is something between its pages.
        cover, pages = plain("green-cloth", (0.05, 0.12, 0.075), 0.9, 0, 0.5), plain("novel-pages", (0.56, 0.49, 0.34), 0.95, 0, 0.3)
        m = Matrix.Translation(at) @ Matrix.Rotation(math.radians(-17), 4, "Z") @ Matrix.Scale(1.25, 4)
        for name, x, y, z, mat in (("book", (-0.085, 0.085), (-0.115, 0.115), (0, 0.005), cover), ("book", (-0.08, 0.082), (-0.11, 0.11), (0.005, 0.034), pages), ("book", (-0.085, 0.085), (-0.115, 0.115), (0.034, 0.039), cover), ("book", (-0.09, -0.079), (-0.115, 0.115), (0.0, 0.039), cover)):
            o = FLOOR.box(name, x, y, z, mat, 0.002, rough=0.002)
            o.matrix_world = m @ o.matrix_world
        pin = plain("tortoise", (0.16, 0.06, 0.018), 0.2, 0, 0.4)
        for s in (-1, 1):
            p, q = m @ Vector((0.03 + 0.006 * s, -0.128, 0.022)), m @ Vector((0.03 + 0.006 * s, -0.09, 0.022))
            FLOOR.rod("pin", tuple(p), tuple(q), 0.0022, pin, 8)
    elif beside == "cup":
        # Upside down on its saucer. That is how one says that one has had enough.
        white, blue = plain("china", (0.66, 0.64, 0.58), 0.18, 0, 0.12), plain("china-blue", (0.07, 0.11, 0.26), 0.2, 0, 0.1)
        FLOOR.lathe("saucer", tuple(at), [(0.001, 0.004), (0.045, 0.004), (0.05, 0.006), (0.09, 0.022), (0.092, 0.024), (0.088, 0.025), (0.05, 0.011), (0.001, 0.009)], white, 64)
        FLOOR.lathe("saucer-line", tuple(at), [(0.08, 0.0222), (0.084, 0.0238), (0.085, 0.0243), (0.081, 0.0228)], blue, 64)
        top = [(0.05, 0.0), (0.052, 0.001), (0.05, 0.018), (0.043, 0.042), (0.031, 0.06), (0.026, 0.063), (0.026, 0.069), (0.023, 0.069), (0.022, 0.064), (0.001, 0.063)]
        cup = tuple(at + Vector((0, 0, 0.01)))
        FLOOR.lathe("cup", cup, top, white, 64)
        FLOOR.lathe("cup-line", cup, [(0.0519, 0.004), (0.0526, 0.005), (0.0518, 0.009), (0.0512, 0.008)], blue, 64)
        a = [Vector((0.047, 0.0, 0.03)), Vector((0.078, 0.0, 0.026)), Vector((0.079, 0.0, 0.05)), Vector((0.038, 0.0, 0.054))]
        turn = Matrix.Translation(cup) @ Matrix.Rotation(math.radians(-35), 4, "Z")
        line = curve([turn @ p for p in a], 0.004)
        for p, q in zip(line, line[1:]):
            FLOOR.rod("ear", tuple(p), tuple(q), 0.0042, white, 10)


# What is further off


@material
def heaven():
    """A clear evening with a few long clouds in the east, and the light of the west on them."""
    n = Nodes("june-sky")
    p = n.geo.outputs["Position"]
    way = n.node("ShaderNodeVectorMath", {0: p}, operation="NORMALIZE").outputs[0]
    z = n.node("ShaderNodeSeparateXYZ", {0: way}).outputs[2]
    colour = n.ramp(z, (0.0, (0.72, 0.52, 0.4)), (0.07, (0.66, 0.55, 0.5)), (0.17, (0.42, 0.47, 0.54)), (0.4, (0.2, 0.3, 0.45)))
    drawn = n.node("ShaderNodeVectorMath", {0: way, 1: (2.6, 2.6, 21)}, operation="MULTIPLY").outputs[0]
    cloud = n.noise(drawn, 1.5, 9, 0.62, 0.9)
    lit = n.ramp(z, (0.02, (0.95, 0.66, 0.45)), (0.2, (0.9, 0.72, 0.6)))
    colour = n.mix(n.math("MULTIPLY", n.value(cloud, 0.52, 0.66), 0.75), colour, lit)
    e = n.node("ShaderNodeEmission", {"Color": colour, "Strength": 0.95})
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(e.outputs[0], out.inputs[0])
    return n.mat


@material
def hills():
    n = Nodes("far-side")
    p = n.geo.outputs["Position"]
    large, small = n.noise(p, 0.12, 6, 0.62), n.noise(p, 1.3, 7, 0.7)
    up = n.node("ShaderNodeSeparateXYZ", {0: n.geo.outputs["Normal"]}).outputs[2]
    green = n.ramp(n.math("ADD", n.math("MULTIPLY", large, 0.6), n.math("MULTIPLY", small, 0.4)), (0.35, (0.07, 0.095, 0.03)), (0.65, (0.2, 0.21, 0.08)))
    bare = n.ramp(small, (0.32, (0.05, 0.04, 0.032)), (0.68, (0.22, 0.18, 0.14)))
    colour = n.mix(n.value(up, 0.45, 0.72), bare, green)
    far = n.node("ShaderNodeCameraData").outputs[1]
    veil = n.value(far, 25, 420, 0.06, 0.82)
    surface = n.node("ShaderNodeBsdfDiffuse", {"Color": colour, "Normal": n.bump(small, 0.8, 0.5)}).outputs[0]
    haze = n.node("ShaderNodeEmission", {"Color": (0.5, 0.45, 0.43), "Strength": 0.75}).outputs[0]
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeMixShader", {0: veil, 1: surface, 2: haze}).outputs[0], out.inputs[0])
    return n.mat


def far_top(x):
    return 2.0 + 3.0 * math.sin(x * 0.045 + 0.6) + 1.6 * math.sin(x * 0.13) + rough((x * 0.25, 1, 2), 2.2)


def far_side():
    """The other rim of the chasm, and hills. It is not as far down as it sounds."""
    verts, faces = [], []
    nx, nz = 460, 80
    for j in range(nz + 1):
        t = j / nz
        for i in range(nx + 1):
            x = -115 + 230 * i / nx
            z = -34 + (far_top(x) + 34) * t
            y = 62 + 0.006 * (x - 5) ** 2 * 0.5 + 6.0 * rough((x * 0.07, z * 0.03, 1), 1.6) + 2.6 * rough((x * 0.22, z * 0.16, 7), 1.6) + 1.2 * rough((x * 0.8, z * 0.4, 9), 1.2) + 0.14 * (z + 34)
            verts.append((x, y, z))
    # And some way back from the edge of it, or the edge would throw a shadow on what is behind.
    for back in (2, 5, 9, 14):
        for i in range(nx + 1):
            x, y, z = verts[nz * (nx + 1) + i]
            verts.append((x, y + back, z + 0.05 * back))
    nz += 4
    w = nx + 1
    for j in range(nz):
        for i in range(nx):
            faces.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i))
    mesh("far-cliff", verts, faces, hills(), smooth=True)
    grid = []
    for j in range(70):
        y = 74 * 1.03**j
        row = []
        for i in range(161):
            x = (i / 80 - 1) * (80 + y * 0.9)
            z = far_top(x) * (1 - ease(y, 80, 130)) + 2.6 * ease(y, 80, 130) + rough((x * 0.03, y * 0.03, 3), 6.0) * ease(y, 70, 140) + 62 * ease(y, 130, 420) * (0.75 + 0.35 * math.sin(x * 0.009 + 1.4) + 0.14 * math.sin(x * 0.027))
            row.append((x, y, z - 0.2))
        grid.append(row)
    FLOOR.sheet("hills", grid, hills())


@material
def spray_of_water(name="spray", strong=0.5):
    """What comes up out of the chasm, and is blown away."""
    n = Nodes(name)
    p = n.coord.outputs["Object"]
    g = n.coord.outputs["Generated"]
    x, _, z = (n.node("ShaderNodeSeparateXYZ", {0: g}).outputs[k] for k in range(3))
    cloud = n.noise(p, 0.22, 7, 0.62, 1.1)
    sides = n.math("MULTIPLY", n.value(x, 0.0, 0.3), n.value(x, 0.7, 1.0, 1, 0))
    rise = n.math("MULTIPLY", n.value(z, 0.0, 0.12), n.value(z, 0.25, 1.0, 1, 0))
    thick = n.math("MULTIPLY", n.math("MULTIPLY", sides, rise), n.value(cloud, 0.34, 0.72))
    light = n.node("ShaderNodeEmission", {"Color": (0.95, 0.8, 0.68), "Strength": 0.85}).outputs[0]
    clear = n.node("ShaderNodeBsdfTransparent").outputs[0]
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeMixShader", {0: n.math("MULTIPLY", thick, strong), 1: clear, 2: light}).outputs[0], out.inputs[0])
    return n.mat


@material
def falling():
    """White where it leaves the rock, and torn long before it gets to the bottom."""
    n = Nodes("falling")
    p = n.coord.outputs["Object"]
    drawn = n.node("ShaderNodeVectorMath", {0: p, 1: (1.5, 1.0, 0.13)}, operation="MULTIPLY").outputs[0]
    strands, lumps = n.noise(drawn, 1.1, 8, 0.66, 0.5), n.noise(p, 0.5, 6, 0.6)
    x = n.node("ShaderNodeSeparateXYZ", {0: n.coord.outputs["Generated"]}).outputs[0]
    side = n.math("MULTIPLY", n.value(x, 0.0, 0.22), n.value(x, 0.78, 1.0, 1, 0))
    thick = n.math("MULTIPLY", side, n.value(n.math("ADD", n.math("MULTIPLY", strands, 0.75), n.math("MULTIPLY", lumps, 0.25)), 0.34, 0.58, 0.12, 1.0))
    white = n.node("ShaderNodeBsdfDiffuse", {"Color": (0.85, 0.84, 0.8, 1)}).outputs[0]
    own = n.node("ShaderNodeEmission", {"Color": (0.9, 0.78, 0.7), "Strength": 0.3}).outputs[0]
    both = n.node("ShaderNodeAddShader", {0: white, 1: own}).outputs[0]
    clear = n.node("ShaderNodeBsdfTransparent").outputs[0]
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeMixShader", {0: thick, 1: clear, 2: both}).outputs[0], out.inputs[0])
    return n.mat


def fall():
    """A river comes out of the country beyond, and does not go on."""
    for k, (x0, x1, top, out) in enumerate(((15.0, 21.5, 3.6, 0.0), (16.5, 20.5, 3.4, 1.2), (24.2, 25.8, 2.6, 0.0))):
        grid = []
        for j in range(41):
            t = j / 40
            z = top - 38 * t
            grid.append([(x0 + (x1 - x0) * i / 20 + 0.5 * rough((i * 0.3, t * 3, k), 1.0), 57.5 - out - 3.2 * (1 - (1 - min(t * 2.5, 1)) ** 2) + 0.6 * rough((i * 0.6, t * 2, k + 4), 1.0), z - 0.35 * rough((i * 0.5, 1, k), 1.0)) for i in range(21)])
        o = FLOOR.sheet("fall", grid, falling())
        o.visible_shadow = False


def water():
    fall()
    for k, (x0, x1, y, low, high, strong) in enumerate(((0, 42, 50, -26, 3.5, 0.6), (-4, 34, 30, -17, 2.4, 0.5), (1, 26, 21, -13, 1.4, 0.5), (-34, 14, 42, -22, 1.5, 0.4), (4, 19, 14, -9, 0.3, 0.42))):
        o = mesh("spray", [(x0, y, low), (x1, y, low), (x1, y, high), (x0, y, high)], [(0, 1, 2, 3)], spray_of_water(f"spray-{k}", strong))
        o.visible_shadow = o.visible_diffuse = o.visible_glossy = False


@material
def leaves(kind):
    n = Nodes(f"tree-leaves-{kind}")
    p = n.geo.outputs["Position"]
    patch = n.math("ADD", n.math("MULTIPLY", n.noise(p, 1.3, 4, 0.6), 0.5), n.math("MULTIPLY", n.noise(p, 11, 3, 0.6), 0.5))
    low, mid, high = {"near": ((0.018, 0.032, 0.008), (0.055, 0.085, 0.018), (0.14, 0.165, 0.04)), "far": ((0.03, 0.045, 0.02), (0.07, 0.085, 0.035), (0.14, 0.14, 0.06))}[kind]
    return n.finish(n.ramp(patch, (0.35, low), (0.52, mid), (0.68, high)), 0.7)


def trees():
    """They have been planted in a row. Nobody who sees it thinks anything of it at first."""
    growth, rng = Growth(12), random.Random(12)
    wood = ([], [])
    verts, faces = [], []
    for k, (x, y, tall) in enumerate(((-6.6, 9.6, 3.6), (-8.0, 12.6, 4.3), (-4.4, 11.6, 3.5), (-10.4, 15.0, 4.8), (-2.7, 12.3, 3.0), (-7.4, 7.0, 3.3))):
        foot = Vector((x, y, -0.15))
        lean = Vector((rng.uniform(-0.2, 0.35), rng.uniform(-0.2, 0.2), 0))
        growth.cane([foot, foot + lean * 0.4 + Vector((0, 0, tall * 0.28)), foot + lean + Vector((0, 0, tall * 0.55))], 0.13, 0.07, 0, 10, 0.1, 0.25)
        for _ in range(9):
            a = rng.uniform(0, math.tau)
            start = foot + lean * 0.7 + Vector((0, 0, tall * rng.uniform(0.3, 0.55)))
            out = Vector((math.cos(a), math.sin(a), 0)) * tall * rng.uniform(0.2, 0.42)
            growth.cane([start, start + out * 0.5 + Vector((0, 0, tall * 0.12)), start + out + Vector((0, 0, tall * rng.uniform(0.15, 0.4)))], 0.045, 0.012, 0, 6, 0.12, 0.2)
        lumps = [(foot + lean + Vector((rng.gauss(0, 0.24), rng.gauss(0, 0.24), rng.uniform(0.5, 0.98))) * tall, rng.uniform(0.2, 0.36) * tall * 0.55) for _ in range(17)]
        # The leaves are single ones, and there are a great many.
        for middle, r in lumps:
            for _ in range(560):
                v = Vector([rng.gauss(0, 1) for _ in range(3)]).normalized() * r * rng.uniform(0.55, 1.08)
                p = middle + Vector((v.x, v.y, v.z * 0.75))
                s = rng.uniform(0.028, 0.055)
                u = Vector([rng.gauss(0, 1) for _ in range(3)]).normalized() * s
                q = u.cross(Vector([rng.gauss(0, 1) for _ in range(3)]).normalized()).normalized() * s * 0.55
                n = len(verts)
                verts += [p - u, p + q, p + u, p - q]
                faces.append((n, n + 1, n + 2, n + 3))
    growth.finish("old")
    mesh("orchard", verts, faces, leaves("near"), smooth=False)
    lumps = []
    for _ in range(150):
        x = rng.uniform(-70, 75)
        y = rng.uniform(66, 92)
        r = rng.uniform(1.2, 2.7)
        lumps.append(((x, y + 4, far_top(x) + r * 0.7), r, r * 0.9))
    crowns("far-trees", lumps, leaves("far"), 5, 0.35)


# The one who has come here, and nobody else


# Half of somebody who stands with their hands in their pockets: how far out, and how high. Of the whole height, and seen from behind.
BODY = [(0.0, 0.44), (0.088, 0.44), (0.094, 0.52), (0.08, 0.6), (0.087, 0.66), (0.11, 0.73), (0.13, 0.785), (0.136, 0.808), (0.128, 0.826), (0.1, 0.838), (0.06, 0.85), (0.042, 0.862), (0.04, 0.89), (0.0, 0.89)]


def shadow_of(x, y, tall, hat=False, elbow=0.215, turned=0.0):
    """Somebody who is behind us, and of whom one sees only what is between them and the sun. So they have no thickness."""
    dark = plain("nobody", (0.1, 0.1, 0.1), 1.0)
    at = lambda u, z: (x + u * tall, y, z * tall)

    def shape(points):
        mesh("nobody", [at(*q) for q in points], [tuple(range(len(points)))], dark)

    def limb(a, b, r, s):
        """Round at both ends."""
        way = math.atan2(b[1] - a[1], b[0] - a[0])
        end = lambda c, r, q: [(c[0] + r * math.cos(q + k / 10 * math.pi), c[1] + r * math.sin(q + k / 10 * math.pi)) for k in range(11)]
        shape(end(a, r, way + math.pi / 2) + end(b, s, way - math.pi / 2))

    shape(BODY + [(-u, z) for u, z in reversed(BODY[1:-1])])
    for s, out in ((-1, elbow), (1, elbow * 0.94)):
        limb((s * 0.05, 0.47), (s * 0.06, 0.02), 0.046, 0.03)
        limb((s * 0.112, 0.797), (s * out, 0.645), 0.029, 0.025)
        limb((s * out, 0.645), (s * 0.098, 0.545), 0.025, 0.02)
    shape([(turned + 0.056 * math.cos(k / 24 * math.tau), 0.932 + 0.067 * math.sin(k / 24 * math.tau)) for k in range(24)])
    if hat:
        shape([(turned - 0.118, 0.952), (turned + 0.118, 0.948), (turned + 0.118, 0.962), (turned + 0.066, 0.972), (turned + 0.06, 1.03), (turned, 1.042), (turned - 0.06, 1.034), (turned - 0.066, 0.976), (turned - 0.118, 0.967)])


def unseen():
    for o in bpy.data.objects:
        if o.name.split(".")[0] == "nobody":
            o.visible_camera = o.visible_diffuse = o.visible_glossy = False


SUN = (math.radians(18.5), math.radians(2.0))  # How high, and how far from straight behind us.


def light():
    import study_room as room

    high, side = SUN
    way = Vector((math.sin(side) * math.cos(high), math.cos(side) * math.cos(high), -math.sin(high)))
    lamp_ = lamp("evening", "SUN", (0, 0, 9), 4.6, (1.0, 0.66, 0.36), "a", turn=way.to_track_quat("-Z", "Y").to_euler())
    lamp_.data.angle = math.radians(0.9)
    room.world((0.5, 0.62, 0.85), 0.5)
    dome = bpy.data.objects.new("dome", None)
    verts, faces = [], []
    for j in range(13):
        b = math.radians(-12 + 75 * j / 12)
        for i in range(49):
            a = math.radians(20 + 140 * i / 48)
            verts.append((1200 * math.cos(b) * math.cos(a), 1200 * math.cos(b) * math.sin(a), 1200 * math.sin(b)))
    for j in range(12):
        for i in range(48):
            faces.append((j * 49 + i, j * 49 + i + 1, (j + 1) * 49 + i + 1, (j + 1) * 49 + i))
    o = mesh("sky", verts, faces, heaven(), smooth=True)
    o.lightgroup, o.visible_shadow = "still", False
    o.visible_diffuse = o.visible_glossy = False
    for o in bpy.data.objects:
        if o.name.split(".")[0] in ("spray", "far-cliff", "hills"):
            o.lightgroup = "still"


def build(time, which="ruin", find_="two", beside="second"):
    reset()
    bpy.context.scene.cycles.transparent_max_bounces = 32
    spur()
    fragment()
    rubble()
    splinters()
    far_side()
    water()
    trees()
    blades(70000, near, 5, (0.06, 0.26))
    blades(5200, at_the_edge, 6, (0.1, 0.3))
    daisies()
    later = which == "ruinafter"
    bush(later)
    find("after" if later else find_)
    shadow_of(-0.5, -0.35, 1.74)
    if later:
        after(beside)
        shadow_of(-1.42, -0.3, 1.7, True, 0.165, 0.012)
    unseen()
    light()
