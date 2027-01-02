"""What the years do to the study, one thing after another: dust, a coat on a chair, a shelf on its knees, a wall without its
plaster, and in the end a room with nothing in it but a clock."""

import math
import random

import borrow  # noqa: F401  First: it puts this folder before all others.
import bpy
import shell
import things
from hound import flesh
from kit import HEIGHT, Frame, Nodes, Style, brass, cloth, glow, lamp, material, mesh, place, plain, plaster, rough, rusty, stone, wood
from mathutils import Matrix, Vector
from shapes import shards
from shell import BACK, FLOOR, LEFT, RIGHT

CAMERA = Vector((0, -1.2, 1.6))


def smooth(x, a, b):
    t = min(max((x - a) / (b - a), 0), 1)
    return t * t * (3 - 2 * t)


def remove(*names):
    for o in list(bpy.data.objects):
        if o.name.split(".")[0] in names:
            bpy.data.objects.remove(o)


# Dust


@material
def dust(deep=0.0):
    """Grey, and brown where it is thick. It has no grain that one could see, only the wind has."""
    n = Nodes("dust")
    p = n.geo.outputs["Position"]
    large, small, fine = n.noise(p, 1.1, 6, 0.6, 0.5), n.noise(p, 9, 7, 0.68), n.noise(p, 130, 3, 0.7)
    tone = n.math("ADD", n.math("MULTIPLY", large, 0.5), n.math("ADD", n.math("MULTIPLY", small, 0.3), n.math("MULTIPLY", fine, 0.2)))
    colour = n.ramp(tone, (0.34, (0.1, 0.09, 0.076)), (0.5, (0.2, 0.182, 0.156)), (0.66, (0.31, 0.288, 0.25)))
    dust_, grey = Style.dust, Style.grey
    Style.dust = Style.grey = 0
    try:
        return n.finish(colour, 1.0, n.math("ADD", n.math("MULTIPLY", small, 0.7), n.math("MULTIPLY", fine, 0.3)), 0.35, 0.012, **{"Sheen Weight": 0.25})
    finally:
        Style.dust, Style.grey = dust_, grey


# Lying on the right side with the back to us and the knees drawn up. Along the body: how far, how high, how far to the
# side the ridge lies, and how wide it is.
LYING = [
    (-0.74, 0.0, 0.05, 0.1),
    (-0.6, 0.12, 0.05, 0.12),
    (-0.5, 0.165, 0.05, 0.13),
    (-0.38, 0.15, 0.03, 0.14),
    (-0.24, 0.235, 0.0, 0.2),
    (-0.1, 0.238, -0.01, 0.21),
    (0.08, 0.2, -0.01, 0.2),
    (0.24, 0.222, 0.0, 0.22),
    (0.38, 0.2, 0.05, 0.25),
    (0.52, 0.14, 0.07, 0.27),
    (0.66, 0.085, 0.02, 0.2),
    (0.78, 0.0, 0.0, 0.14),
]


def along(t, k):
    """A smooth line through the numbers of the list above."""
    rows = LYING
    if t <= rows[0][0] or t >= rows[-1][0]:
        return 0.0 if k == 1 else rows[0 if t <= rows[0][0] else -1][k]
    i = max(j for j in range(len(rows) - 1) if rows[j][0] <= t)
    p = [rows[min(max(i + d, 0), len(rows) - 1)][k] for d in (-1, 0, 1, 2)]
    f = (t - rows[i][0]) / (rows[i + 1][0] - rows[i][0])
    return p[1] + 0.5 * f * (p[2] - p[0] + f * (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3] + f * (3 * (p[1] - p[2]) + p[3] - p[0])))


def body(x, y):
    """A long low swelling. What covers it has been tucked in all the way round."""
    a, b, _ = place("mound")
    dx, dy = x - sum(a) / 2, y - sum(b) / 2 + 0.06
    if abs(dx) > 1 or abs(dy) > 0.7:
        return 0.0
    high, side, wide = max(along(dx, 1), 0.0), along(dx, 2), along(dx, 3)
    shape = high * math.exp(-(abs((dy - side) / wide) ** 2.6))
    # The folds of a coat, from the shoulder down, and the edge that somebody has pushed under.
    fold = (0.004 * math.sin(dx * 26 + 14 * dy + 2 * math.sin(dx * 5)) + rough((dx * 6, dy * 6, 9), 0.012)) * smooth(shape, 0.05, 0.16)
    edge = 0.01 * math.exp(-(((shape - 0.04) / 0.02) ** 2)) * (0.6 + 0.4 * math.sin(dx * 31 + dy * 17))
    return shape + fold + edge


def depth(x, y, age):
    """How high the dust lies."""
    flat, drift, wave = {2: (-0.03, 0.06, 0.02), 3: (-0.022, 0.13, 0.045), 4: (0.1, 0.16, 0.05), 5: (0.34, 0.14, 0.055)}[age]
    h = flat + rough((x * 0.9, y * 0.9, 4), wave) + rough((x * 3.1, y * 3.1, 7), wave * 0.3) + rough((x * 11, y * 11, 2), 0.006)
    for frame, long in ((BACK, 0.34), (RIGHT, 0.4), (LEFT, 0.36)):
        p = frame.matrix.inverted() @ Vector((x, y, 0))
        h = max(h, h + drift * math.exp(-max(-p.y, 0) / long) * (0.75 + rough((p.x * 1.7, 0, 3), 0.7)))
    if age >= 4:
        h += body(x, y) * (1.0 if age == 5 else 1.05)
        # What was a shelf, and what was a dog.
        u, d, _ = place("ruinedShelf")
        q = BACK.matrix.inverted() @ Vector((x, y, 0))
        h += (0.2 if age == 4 else 0.1) * math.exp(-(((q.x - sum(u) / 2) / 0.4) ** 2) - ((-q.y - 0.28) / 0.32) ** 2)
    if age >= 3:
        a, b, _ = place("ashes")
        h += (0.07 if age < 5 else 0.05) * math.exp(-(((x - sum(a) / 2) / 0.24) ** 2) - ((y - sum(b) / 2) / 0.16) ** 2)
    return h


def drifts(age, step=0.026):
    xs = [-4.7 + step * i for i in range(int(9.4 / step))]
    ys = [0.3 + step * i for i in range(int(5.55 / step))]
    FLOOR.sheet("drift", [[(x, y, depth(x, y, age)) for x in xs] for y in ys], dust())


def ashes():
    """Argus. It is about as high as a loaf."""
    a, b, _ = place("ashes")
    cx, cy = sum(a) / 2, sum(b) / 2
    grid = []
    for j in range(61):
        row = []
        for i in range(81):
            x, y = cx - 0.5 + i / 80, cy - 0.32 + 0.64 * j / 60
            # He was lying curled along x, so the heap still has his length.
            r = ((x - cx) / 0.34) ** 2 + ((y - cy) / 0.19) ** 2
            h = 0.105 * math.exp(-r * 1.1) + 0.02 * math.exp(-(((x - cx - 0.28) / 0.1) ** 2) - ((y - cy + 0.05) / 0.08) ** 2)
            row.append((x, y, 0.016 + h * (1 + rough((x * 14, y * 14, 5), 0.5)) + rough((x * 40, y * 40, 1), 0.004) - 0.03 * smooth(r, 1.6, 2.8)))
        grid.append(row)
    FLOOR.sheet("ashes", grid, dust())
    bone = plain("bone", (0.42, 0.39, 0.32), 0.8, 0, 0.3)
    rng = random.Random(6)
    for _ in range(9):
        x, y, t, l = cx + rng.uniform(-0.3, 0.28), cy + rng.uniform(-0.14, 0.1), rng.uniform(-0.6, 0.6), rng.uniform(0.03, 0.08)
        z = 0.05 + 0.09 * math.exp(-(((x - cx) / 0.3) ** 2) * 1.2)
        FLOOR.rod("bone", (x, y, z), (x + l * math.cos(t), y + l * math.sin(t), z - 0.012), 0.005, bone, 8)


def webs():
    """Between the clock and the shelf, in the corners, and under the mantel."""
    n = Nodes("web")
    p = n.geo.outputs["Position"]
    there = n.value(n.noise(p, 22, 6, 0.75), 0.42, 0.68, 0.0, 0.5)
    body_ = n.node("ShaderNodeBsdfDiffuse", {"Color": (0.42, 0.4, 0.36, 1)}).outputs[0]
    clear = n.node("ShaderNodeBsdfTransparent").outputs[0]
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeMixShader", {0: there, 1: clear, 2: body_}).outputs[0], out.inputs[0])

    def web(frame, a, b, c, sag=0.06):
        grid = []
        for j in range(13):
            t = j / 12
            row = []
            for i in range(13):
                s = i / 12
                q = [(a[k] * (1 - s) + b[k] * s) * (1 - t) + c[k] * t for k in range(3)]
                q[2] -= sag * math.sin(math.pi * s) * (1 - t)
                row.append(tuple(q))
            grid.append(row)
        frame.sheet("web", grid, n.mat)

    web(BACK, (0.69, 0.28, 2.2), (0.86, 0.26, 2.16), (0.78, 0.05, 1.7))
    web(BACK, (1.36, 0.25, 2.15), (1.36, 0.02, 1.7), (1.5, 0.02, 2.5), 0.03)
    web(LEFT, (3.24, 0.28, 2.5), (3.24, 0.02, 2.9), (3.5, 0.02, 2.96), 0.03)
    web(BACK, (3.05, 0.02, 2.85), (3.4, 0.02, 3.0), (3.1, 0.4, 3.0), 0.05)
    web(LEFT, (2.08, 0.47, 1.09), (2.4, 0.47, 1.09), (2.12, 0.34, 0.95), 0.02)


def wiped(half=0.3):
    """As much of the mirror as a sleeve has been over."""
    u, d, z = place("mirror")
    dusty, grey = Style.dust, Style.grey
    Style.dust = Style.grey = 0
    # Not as clear as glass that somebody looks after: a grey light, and in it the shapes of a room.
    clean = plain("wiped-silver", (0.42, 0.43, 0.42), 0.2, 0.92, 0.12)
    Style.dust, Style.grey = dusty, grey
    cu, cz = sum(u) / 2 + 0.03, sum(z) / 2 + 0.02
    ring = []
    for i in range(72):
        a = i / 72 * math.tau
        r = 1 + rough((math.cos(a) * 1.6, math.sin(a) * 1.6, 3), 0.3) + 0.012 * math.sin(a * 9)
        ring.append(LEFT.local(cu + half * r * math.cos(a), d[0] + 0.0215, cz + 0.34 * r * math.sin(a)))
    pivot = LEFT.local(0, 0.31, z[0])
    lean = Matrix.Translation(pivot) @ Matrix.Rotation(math.radians(3), 4, "X") @ Matrix.Translation(-pivot)
    mesh("wiped", [LEFT.local(cu, d[0] + 0.0215, cz), *ring], [(0, i + 1, (i + 1) % 72 + 1) for i in range(72)], clean, LEFT.matrix @ lean)


# The clock


def clock(age, cones="both", line="none", swings=False):
    """It is the last thing in the room that is as it was. Only the iron has gone out of it."""
    dusty, grey = Style.dust, Style.grey
    Style.dust, Style.grey = min(dusty, 0.24), min(grey, 0.18)
    hour = {"end": 180}.get(age, "gone")
    things.clock("now", hour, not swings)
    if swings:
        too_fast()
    remove("chain", "weight")
    u, _, _ = place("clock")
    mid = (u[0] + u[1]) / 2
    metal = brass()
    sides = (mid - 0.075, mid + 0.075)
    if age in (1, 2):
        lows = {1: (1.22, 1.12), 2: (1.36, 1.33)}[age]
        link = plain("iron", (0.055, 0.052, 0.05), 0.5, 0.85, 0.25) if age == 1 else rusty(0.2)
        for x, low in zip(sides, lows):
            for k in range(int((1.6 - low) / 0.016)):
                BACK.rod("chain", (x, 0.13, low + k * 0.016), (x + (0.003 if k % 2 else -0.003), 0.13, low + k * 0.016 + 0.013), 0.0034, link, 5)
            weight(x, 0.13, low - 0.2, metal)
            BACK.rod("eye", (x, 0.13, low - 0.005), (x, 0.13, low + 0.012), 0.005, link, 8)
    else:
        red = rusty(0.0)
        old = plain("green-weight", (0.13, 0.25, 0.18), 0.85, 0.0, 0.4)
        floor = place("cones")[2][0] + 0.02
        for i, x in enumerate(sides):
            # A red stain is what there is of the chains.
            shards(BACK, "rust-crumb", (x - 0.05, x + 0.05), (0.06, 0.2), floor, 26, 0.008, red, 5 + i)
            if cones == "both" or (cones == "one" and i == 1):
                lying_weight(x - 0.01, 0.215 - 0.05 * i, floor + 0.029, old, (-62, 48)[i])
    if line != "none":
        hung(mid, line)
    Style.dust, Style.grey = dusty, grey


def weight(x, d, z, metal):
    return BACK.lathe("weight", (x, d, z), [(0.004, 0), (0.026, 0.008), (0.028, 0.02), (0.028, 0.17), (0.02, 0.185), (0.006, 0.2)], metal, 18)


def too_fast():
    """The pendulum goes from side to side so quickly that it is in all those places at once."""

    def ghost(name, much):
        n = Nodes(name)
        brassy = n.node("ShaderNodeBsdfPrincipled", {"Base Color": (0.5, 0.33, 0.11, 1), "Metallic": 0.9, "Roughness": 0.34}).outputs[0]
        out = n.node("ShaderNodeOutputMaterial")
        n.tree.links.new(n.node("ShaderNodeMixShader", {0: much, 1: n.node("ShaderNodeBsdfTransparent").outputs[0], 2: brassy}).outputs[0], out.inputs[0])
        return n.mat

    u, _, _ = place("clock")
    mid, top, long = (u[0] + u[1]) / 2, 1.63, 0.655
    at = lambda a, r, d=0.2: (mid + r * math.sin(a), d, top - r * math.cos(a))
    film, edge = ghost("swing-film", 0.1), ghost("swing-edge", 0.3)
    wide = 0.082
    grid = [[at(wide * (i / 12 * 2 - 1), r) for i in range(13)] for r in (0.02, long * 0.5, long - 0.05)]
    BACK.sheet("pendulum-film", grid, film)
    for a in (-wide, wide):
        BACK.rod("pendulum-edge", at(a, 0), at(a, long - 0.05), 0.0035, edge, 8)
    # The bob is one long streak of brass, rounded at both ends.
    for k, (half, much) in enumerate(((1.0, 0.24), (0.86, 0.2), (0.6, 0.16))):
        smear = ghost(f"swing-bob-{k}", much)
        rows = []
        for j in range(9):
            s = j / 8 * 2 - 1
            reach = wide * half + 0.088 * math.sqrt(max(1 - s * s, 0.0))
            rows.append([at(reach * (i / 20 * 2 - 1), long + 0.056 * s, 0.203 + 0.002 * k + 0.008 * (1 - s * s)) for i in range(21)])
        BACK.sheet("pendulum-bob", rows, smear)


def lying_weight(x, d, z, metal, turn):
    """Fallen over, with the eye of it towards the room."""
    o = weight(0, 0, 0, metal)
    ways = Matrix.Translation(BACK.local(x, d, z)) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Rotation(math.radians(90), 4, "X") @ Matrix.Translation(-Vector(BACK.local(0, 0, 0.1)))
    o.matrix_world = BACK.matrix @ ways


def copper():
    """A hundred years green, and as good as new under it."""
    return plain("bell-wire", (0.12, 0.46, 0.32), 0.5, 0.0, 0.2)


def hung(mid, line):
    """A bell wire over the wheel, and what hangs on it."""
    from carried import tube

    x, wire = mid - 0.074, copper()
    end = 1.3
    line_ = [(x + 0.003 * math.sin(i * 1.1), 0.135, 1.62 - (1.62 - end) * i / 14) for i in range(15)]
    if line == "wire":
        # It remembers how it lay in the wall.
        tube(BACK, "line", [*line_, (x + 0.004, 0.137, end - 0.03), (x + 0.016, 0.14, end - 0.05), (x + 0.034, 0.142, end - 0.052), (x + 0.046, 0.142, end - 0.038)], 0.0046, wire)
        return
    tube(BACK, "line", line_, 0.0046, wire)
    # Twisted round itself above the ring.
    tube(BACK, "twist", [(x + 0.0085 * math.cos(i * 0.7), 0.135 + 0.0085 * math.sin(i * 0.7), end + 0.0011 * i) for i in range(46)], 0.0032, wire)
    gold = plain("ring-brass", (0.56, 0.38, 0.13), 0.3, 0.95, 0.15)
    tube(BACK, "dog-ring", [(x + 0.026 * math.sin(t), 0.135, end - 0.024 + 0.026 * math.cos(t)) for t in [i / 36 * math.tau for i in range(36)]], 0.0046, gold, True)
    if line == "weight":
        loop = [(x + 0.012 * math.sin(t), 0.135 + 0.004 * math.cos(t), end - 0.06 + 0.019 * math.cos(t)) for t in [i / 24 * math.tau for i in range(24)]]
        tube(BACK, "line", loop, 0.003, wire, True)
        weight(x, 0.135, end - 0.275, plain("green-weight", (0.13, 0.25, 0.18), 0.85, 0.0, 0.4))


# The chair, and who is supposed to sit in it


def tweed():
    return cloth("his-coat", (0.1, 0.062, 0.03), 150)


def over_the_chair(age):
    """His coat, over the back of the chair and over the arm. Nobody goes round to the other side."""
    x, y, _ = place("armchair")
    cx, cy = sum(x) / 2, sum(y) / 2
    before = set(bpy.data.objects)
    dusty, grey = Style.dust, Style.grey
    Style.dust, Style.grey = {1: (0.0, 0.0), 2: (0.3, 0.1), 3: (0.6, 0.3)}[age]
    wool = tweed()
    sunk = age == 3
    top, lean, back = (1.04, 0.14, -0.395) if not sunk else (0.88, 0.3, -0.41)
    surface = lambda z: back - lean * (z - 0.4)
    grid = []
    for j in range(52):
        t = j / 51
        row = []
        for i in range(61):
            s = i / 30 - 1
            # Over the front edge a hand's breadth, over the top, and down behind nearly to the floor.
            way = -0.2 + 1.0 * t
            long = 0.66 + 0.05 * math.sin(s * 4 + 1)
            fold = math.sin(s * 17 + 1.4 * math.sin(3 * t)) * 0.016 * smooth(way, 0.0, 0.5) + rough((s * 3, t * 4, 2), 0.02)
            high = top - 0.05 * s * s + (0.03 * math.exp(-((abs(s) - 0.66) / 0.18) ** 2))
            if way < 0:
                d, z = surface(high) + 0.2 - 0.02 * way, high + way * 0.8
            else:
                z = high - min(way, long)
                d = surface(z) - 0.022 - fold - 0.03 * math.exp(-way / 0.05)
            arch = math.exp(-((way - 0.02) / 0.07) ** 2)
            z += 0.025 * arch
            wide = 0.375 + 0.03 * smooth(way, 0.1, 0.6)
            d += 0.1 * abs(s) ** 5
            row.append((cx + s * wide, cy + d, z))
        grid.append(row)
    FLOOR.sheet("his-coat", grid, wool, 0.012)
    # The collar lies on the top of the chair, and the sleeve along the arm of it. It does not lie quite flat.
    c = flesh("collar", [[((-0.15, back + 0.06, top + 0.0), 0.016), ((-0.09, back + 0.0, top + 0.022), 0.022), ((0.0, back - 0.015, top + 0.026), 0.022), ((0.09, back + 0.0, top + 0.022), 0.022), ((0.15, back + 0.06, top + 0.0), 0.016)]], 0.008)
    arm = 0.66 if not sunk else 0.57
    sleeve = flesh("sleeve", [[((-0.33, back + 0.1, top - 0.07), 0.07), ((-0.345, back + 0.26, arm + 0.14), 0.068), ((-0.33, 0.02, arm + 0.06), 0.062), ((-0.315, 0.26, arm + 0.045), 0.055), ((-0.31, 0.36, arm + 0.01), 0.052)]], 0.012)
    for name, data in (("collar", c), ("sleeve", sleeve)):
        o = bpy.data.objects.new(name, data)
        data.materials.clear()
        data.materials.append(wool)
        for f in data.polygons:
            f.use_smooth = True
        o.matrix_world = Matrix.Translation((cx, cy, 0))
        bpy.context.scene.collection.objects.link(o)
    FLOOR.cushion("cuff", (cx - 0.375, cx - 0.25), (cy + 0.31, cy + 0.37), (arm - 0.05, arm + 0.07), wool, puff=0.3)
    # Hester had no brown wool.
    FLOOR.cushion("elbow", (cx - 0.392, cx - 0.37), (cy - 0.16, cy - 0.06), (arm + 0.06, arm + 0.15), cloth("grey-wool", (0.34, 0.34, 0.36), 90), puff=0.4)
    Style.dust, Style.grey = dusty, grey
    turn = Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(math.radians(24 if not sunk else 31), 4, "Z") @ Matrix.Translation((-cx, -cy, 0))
    bpy.context.view_layer.update()
    for obj in set(bpy.data.objects) - before:
        obj.matrix_world = turn @ obj.matrix_world


def what_is_left_of_the_chair():
    """Two springs and a foot, and the long low heap beside them."""
    red, old = rusty(), wood("rotten", "z")
    rng = random.Random(9)
    for i in range(7):
        x, y = rng.uniform(1.25, 2.0), rng.uniform(1.9, 2.2)
        z = depth(x, y, 4)
        last = None
        for k in range(22):
            t = k / 21
            p = (x + 0.022 * math.cos(t * 17) + 0.05 * t * (i % 3 - 1), y + 0.022 * math.sin(t * 17), z - 0.03 + 0.13 * t)
            if last:
                FLOOR.rod("spring", last, p, 0.0034, red, 5)
            last = p
    FLOOR.beam("rail", (0.98, 2.12, depth(0.98, 2.12, 4) + 0.0), (1.52, 2.2, depth(1.52, 2.2, 4) + 0.05), 0.05, 0.03, old)
    FLOOR.beam("rail", (1.9, 2.16, depth(1.9, 2.16, 4) - 0.02), (2.22, 1.95, depth(2.22, 1.95, 4) + 0.09), 0.045, 0.035, old)


# The table and what is on it


def on_table(age, top):
    things.on_table("now")
    remove("candle", "wick")
    if age >= 2:
        remove("pen", "nib", "pipe-stem")
    if age >= 3:
        remove("inkwell", "saucer", "pipe-bowl")


def clean_page(at, turn, z):
    """The diary. There is not a grain of dust on it, whatever it lies on."""
    dusty, grey = Style.dust, Style.grey
    Style.dust = Style.grey = 0
    before = set(bpy.data.objects)
    things.diary(0.0)
    x, y, _ = place("diary")
    move = Matrix.Translation((*at, z)) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Translation((-sum(x) / 2, -sum(y) / 2, 0))
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - before:
        o.matrix_world = move @ o.matrix_world
    Style.dust, Style.grey = dusty, grey


def table_gives():
    """Two of its legs are still standing. It has gone down on the other two."""
    before = set(bpy.data.objects)
    things.table("later")
    x, _, z = place("table")
    bpy.context.view_layer.update()
    for o in list(set(bpy.data.objects) - before):
        if o.name.startswith("leg") and (o.matrix_world.translation.x > 0 or o.bound_box and (o.matrix_world @ Vector(o.bound_box[0])).x > 0):
            bpy.data.objects.remove(o)
    lean = Matrix.Translation((x[0] + 0.15, 0, z[1] - 0.05)) @ Matrix.Rotation(math.radians(24), 4, "Y") @ Matrix.Translation((-x[0] - 0.15, 0, -z[1] + 0.05))
    for o in set(bpy.data.objects) - before:
        if o.name.startswith(("top", "apron")):
            o.matrix_world = lean @ o.matrix_world


def shelf_on_its_knees():
    """Everything that he has read, in one heap."""
    rng = random.Random(33)
    u, _, _ = place("shelf")
    v, h = wood("rotten", "z"), wood("rotten", "x")
    mid = sum(u) / 2
    rise = lambda a, d: 0.46 * math.exp(-(((a - mid) / 0.36) ** 2) - ((d - 0.12) / 0.34) ** 2)
    for i in range(150):
        a, d = rng.gauss(mid, 0.25), abs(rng.gauss(0.05, 0.34)) + 0.04
        z = depth(*BACK.world(a, d, 0)[:2], 4) * 0.6 + rise(a, d) * rng.uniform(0.35, 1.0)
        w, t, l = rng.uniform(0.018, 0.05), rng.uniform(0.13, 0.19), rng.uniform(0.18, 0.27)
        colour = rng.choice(things.LEATHERS)
        mat = plain(f"leather{things.LEATHERS.index(colour)}", colour, 0.5, 0, 0.3)
        axis = Matrix.Rotation(rng.uniform(0, 6), 4, "Z") @ Matrix.Rotation(rng.uniform(-0.6, 0.6), 4, "X") @ Matrix.Rotation(rng.uniform(-0.7, 0.7), 4, "Y")
        o = BACK.box("book", (-l / 2, l / 2), (-t / 2, t / 2), (-w / 2, w / 2), mat, 0.005, seed=i)
        o.matrix_world = BACK.matrix @ Matrix.Translation(BACK.local(a, d, z + w)) @ axis
    for i, (a, b, lean) in enumerate(((0.84, 1.5, 0.2), (0.9, 1.1, -0.35), (1.25, 1.3, 0.5), (1.05, 0.9, 0.05), (1.3, 1.0, -0.1))):
        BACK.beam("shelf-board", (a, 0.06 + 0.05 * i, 0.1), (a + b * math.sin(lean) * 0.8, 0.02 + 0.08 * i, 0.1 + b * math.cos(lean) * 0.72), 0.26 if i % 2 else 0.028, 0.022 if i % 2 else 0.24, v if i < 3 else h, 0.004)


# The walls


def without_plaster(u, z, grown):
    """The place over the old door where it has come down in one piece."""
    a, b = place("wire")[0], place("wire")[2]
    x, y = (u - sum(a) / 2) / ((a[1] - a[0]) / 2), (z - sum(b) / 2) / ((b[1] - b[0]) / 2)
    return max(abs(x), abs(y)) + 0.32 * rough((u * 2.2, z * 2.2, 5), 1.0) + 0.16 * rough((u * 9, z * 9, 5), 1.0) < grown


def over_the_old_door(age):
    """Takes away what hides the wire. `hall.walls` has built the wall already."""
    remove("left")
    inner = place("innerDoor")
    hole = (*inner[0], 0.0, 2.0)
    mat = plaster("now" if age == 3 else "later")
    more = lambda u, z: age == 4 and rough((u * 0.9, z * 0.9, 14), 1.0) + 0.35 * rough((u * 4, z * 4, 14), 1.0) > 0.2
    shell.wall(LEFT, "left", [hole, (2.1, 3.0, 0, 1.3)], mat, (-0.1, 4.7), gone=lambda u, z: without_plaster(u, z, 1.02) or more(u, z))
    if age == 3:
        shell.courses(LEFT, "old", (3.2, 4.7), (1.9, HEIGHT), stone("wall"), (-0.25, -0.022), seed=7)
        # What came down lies where it fell.
        white = plaster("now")
        rng = random.Random(3)
        for i in range(60):
            a, d, s = rng.uniform(3.3, 4.5), rng.uniform(0.08, 1.0) ** 1.3, rng.uniform(0.02, 0.1)
            o = LEFT.box("plaster-lump", (-s, s), (-s * 0.7, s * 0.7), (-0.009, 0.009), white, 0.003, rough=s * 0.35, seed=i)
            z = max(depth(*LEFT.world(a, d, 0)[:2], 3), 0) + 0.015
            o.matrix_world = LEFT.matrix @ Matrix.Translation(LEFT.local(a, d, z)) @ Matrix.Rotation(rng.uniform(0, 6), 4, "Z") @ Matrix.Rotation(rng.uniform(-0.5, 0.5), 4, "X")


def the_wire(there, bare=False):
    """From the empty bedroom down to the kitchen. It was in the wall all the time."""
    way = [(4.44, 3.12), (4.43, 2.95), (4.38, 2.82), (4.25, 2.7), (4.0, 2.6), (3.75, 2.5), (3.55, 2.4), (3.44, 2.28), (3.38, 2.16), (3.3, 2.06)]
    points = []
    for (a, b), (c, d) in zip(way, way[1:]):
        for k in range(5):
            t = k / 5
            points.append((a + (c - a) * t, 0.012 + 0.006 * math.sin(a * 40 + k), b + (d - b) * t - 0.02 * math.sin(math.pi * t)))
    points.append((way[-1][0], 0.012, way[-1][1]))
    red, run = rusty(0.0), plain("stain", (0.1, 0.26, 0.2), 1.0, 0, 0.5)
    for a, b in way[1:-1]:
        for s in (-0.013, 0.013):
            LEFT.rod("staple", (a + s, -0.02, b), (a + s, 0.012, b - 0.004), 0.005, red, 6)
    rng = random.Random(2)
    for a, _, b in points[::2]:
        # It has wept down the stones, and the green is still there when the wire is not.
        long = rng.uniform(0.03, 0.13)
        LEFT.box("weeping", (a - 0.006, a + 0.007), (-0.016, -0.006), (b - long, b), run, 0.002, rough=0.003, seed=a)
    if there:
        for a, b in zip(points, points[1:]):
            LEFT.rod("wire", a, b, 0.0105, copper(), 8)


def bare_hearth():
    """The chimney without its plaster, and nothing in the grate."""
    remove("breast", "breast-side", "grate", "grate-rail", "grate-leg", "grate-floor", "knob", "fender", "fender-rail", "mantel")
    from kit import Frame as Any

    class Out(Any):
        def local(self, x, d, y):
            return super().local(x, d + 0.3, y)

    shell.courses(Out("left"), "breast-stone", (1.5, 3.25), (0, HEIGHT), stone("wall"), (-0.2, 0.0), holes=[(1.96, 3.14, 0.0, 1.1)], seed=11)
    shell.courses(LEFT, "side-stone", (3.2, 3.255), (0, HEIGHT), stone("wall"), (0.0, 0.3), seed=12)


# What is outside


@material
def shining(name, colour, strength):
    """Light that is added to what is behind it. When it is out, there is only the sky."""
    n = Nodes(name)
    light = n.node("ShaderNodeEmission", {"Color": (*colour, 1), "Strength": strength}).outputs[0]
    clear = n.node("ShaderNodeBsdfTransparent").outputs[0]
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeAddShader", {0: light, 1: clear}).outputs[0], out.inputs[0])
    return n.mat


def direction(azimuth, elevation):
    """From the camera through the end window: to the right, and up."""
    a, e = math.radians(azimuth), math.radians(elevation)
    return Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))


def sky(group, low, high, strength, to=40):
    n = Nodes(f"sky-{group}")
    p = n.geo.outputs["Position"]
    way = n.node("ShaderNodeVectorMath", {0: p}, operation="NORMALIZE").outputs[0]
    z = n.node("ShaderNodeSeparateXYZ", {0: way}).outputs[2]
    drawn = n.node("ShaderNodeVectorMath", {0: way, 1: (3, 3, 16)}, operation="MULTIPLY").outputs[0]
    cloud = n.noise(drawn, 2.2, 7, 0.6, 0.8)
    colour = n.mix(n.value(z, -0.02, math.sin(math.radians(to))), low, high)
    colour = n.mix(n.math("MULTIPLY", n.value(cloud, 0.45, 0.7), 0.35), colour, tuple(min(1.0, c * 1.25 + 0.04) for c in low))
    e = n.node("ShaderNodeEmission", {"Color": colour, "Strength": strength})
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(e.outputs[0], out.inputs[0])
    verts, faces = [], []
    for j in range(17):
        b = math.radians(-4 + 94 * j / 16)
        for i in range(48):
            a = i / 48 * math.tau
            verts.append((900 * math.cos(b) * math.cos(a), 900 * math.cos(b) * math.sin(a), 900 * math.sin(b)))
    for j in range(16):
        for i in range(48):
            k = (i + 1) % 48
            faces.append((j * 48 + i, j * 48 + k, (j + 1) * 48 + k, (j + 1) * 48 + i))
    o = mesh("sky", verts, faces, n.mat, smooth=True)
    o.lightgroup, o.visible_shadow = group, False
    return o


def disc(group, azimuth, elevation, size, colour, strength):
    """The sun itself. `size` is half of its width in degrees."""
    at = CAMERA + direction(azimuth, elevation) * 700
    r = 700 * math.tan(math.radians(size))
    # A flat one: a ball would be lit twice, in front and behind.
    way = (CAMERA - at).normalized()
    side = way.cross(Vector((0, 0, 1))).normalized()
    up = side.cross(way)
    verts = [at] + [at + side * r * math.cos(i / 48 * math.tau) + up * r * math.sin(i / 48 * math.tau) for i in range(48)]
    o = mesh("sun-disc", [tuple(v) for v in verts], [(0, i + 1, (i + 1) % 48 + 1) for i in range(48)], shining(f"sun-{group}", colour, strength))
    o.lightgroup, o.visible_shadow = group, False
    o.visible_diffuse = o.visible_glossy = False


def stream(group, elevation, slope, wide, strength):
    """Where the sun goes by too often to be seen, there is a river of fire."""
    grid = []
    for side in (-1, -0.4, 0.4, 1):
        row = []
        for i in range(81):
            a = -40 + i
            e = elevation + slope * a + 0.012 * a * a + side * wide * (1 + 0.15 * math.sin(a * 0.9))
            row.append(tuple(CAMERA + direction(a, e) * 800))
        grid.append(row)
    for k, hot in ((0, False), (1, True), (2, False)):
        o = FLOOR.sheet("stream", grid[k : k + 2], shining(f"stream-{group}-{hot}", (1.0, 0.5, 0.14) if not hot else (1.0, 0.74, 0.34), strength * (1 if hot else 0.3)))
        o.lightgroup, o.visible_shadow = group, False
        o.visible_diffuse = o.visible_glossy = False


def sun(group, azimuth, elevation, power, colour=(1.0, 0.87, 0.66), wide=0.9):
    way = direction(azimuth, elevation)
    data = lamp(f"sun-{group}", "SUN", (0, 0, 5), power, colour, group, turn=(-way).to_track_quat("-Z", "Y").to_euler())
    data.data.angle = math.radians(wide)


def country(age):
    """What he has seen from the end window for eleven years, and what comes after it."""
    kinds = {1: (0.014, 0.022, 0.007), 2: (0.016, 0.021, 0.008), 3: (0.03, 0.032, 0.02), 4: (0.05, 0.05, 0.043), 5: (0.085, 0.086, 0.085), "end": (0.34, 0.33, 0.34)}
    dusty, grey = Style.dust, Style.grey
    Style.dust = Style.grey = 0
    ground = plain("country", kinds[age], 1.0, 0, 0.35)
    grid = []
    for j in range(60):
        y = 7.2 + 1.09**j * 1.4 if j else 7.0
        row = []
        for i in range(81):
            x = (i / 40 - 1) * (14 + y * 0.9)
            far = smooth(y, 12, 90)
            row.append((x, y, -0.25 + rough((x * 0.06, y * 0.06, 2), 1.2) * far + rough((x * 0.5, y * 0.5, 1), 0.12)))
        grid.append(row)
    FLOOR.sheet("country", grid, ground)
    rng = random.Random(14)
    if age in (1, 2):
        leaf, bark = plain("crown", (0.032, 0.038, 0.016), 1.0, 0, 0.6), plain("bark", (0.03, 0.022, 0.015), 1.0)
        for i in range(13 if age == 1 else 20):
            x, y = -13 + i * (2.1 if age == 1 else 1.35) + rng.uniform(-0.6, 0.6), rng.uniform(26, 36)
            tall = rng.uniform(1.6, 3.2) * (1 if age == 1 else 1.35)
            FLOOR.rod("trunk", (x, y, -0.3), (x + rng.uniform(-0.2, 0.2), y, tall * 0.7), 0.1, bark, 7)
            for _ in range(7):
                r = rng.uniform(0.4, 0.9)
                a, b, c = x + rng.uniform(-0.8, 0.8), y + rng.uniform(-0.5, 0.5), tall * rng.uniform(0.5, 1.0)
                FLOOR.cushion("crown", (a - r, a + r), (b - r, b + r), (c - r * 0.7, c + r * 0.7), leaf, puff=0.45, levels=2, lumps=0.9)
    Style.dust, Style.grey = dusty, grey


def winter(twigs=(0.03, 0.022, 0.015)):
    """The trees of `country` without their leaves. All the twigs are one thing, or there would be thousands."""
    trunks = [o for o in bpy.data.objects if o.name.split(".")[0] == "trunk"]
    remove("crown")
    rng = random.Random(29)
    verts, faces = [], []

    def twig(a, b, thick, thin):
        way = (b - a).normalized()
        side = way.orthogonal().normalized()
        up = way.cross(side)
        n = len(verts)
        for p, r in ((a, thick), (b, thin)):
            verts.extend(p + (side * math.cos(t) + up * math.sin(t)) * r for t in (0, math.tau / 3, 2 * math.tau / 3))
        faces.extend((n + k, n + (k + 1) % 3, n + 3 + (k + 1) % 3, n + 3 + k) for k in range(3))

    def grow(a, way, long, thick, left):
        b = a + way * long
        twig(a, b, thick, thick * 0.66)
        if not left:
            return
        for _ in range(3 if left > 1 else 4):
            off = Vector([rng.gauss(0, 1) for _ in range(3)]).normalized()
            grow(a.lerp(b, rng.uniform(0.55, 1.0)), (way + off * rng.uniform(0.45, 0.85) + Vector((0, 0, 0.12))).normalized(), long * rng.uniform(0.6, 0.8), thick * 0.58, left - 1)

    for o in trunks:
        top = o.matrix_world @ Vector(o.data.vertices[-1].co)
        foot = o.matrix_world @ Vector(o.data.vertices[0].co)
        tall = (top - foot).length
        for _ in range(3):
            start = foot.lerp(top, rng.uniform(0.55, 1.0))
            grow(start, (Vector((rng.uniform(-0.7, 0.7), rng.uniform(-0.3, 0.3), 1))).normalized(), tall * rng.uniform(0.3, 0.42), 0.055, 5)
    mesh("twigs", verts, faces, plain("bare-twigs", twigs, 1.0, 0, 0.5))


def stars(age):
    """In the first years they are points. Then they are hairs of fire."""
    rng = random.Random(40)
    light = glow("star", (0.75, 0.84, 1.0), 2.2)
    for _ in range(46):
        a, e, r = rng.uniform(-8, 8), rng.uniform(1.5, 9), rng.uniform(0.022, 0.05)
        long = {1: 0.0, 2: rng.uniform(0.5, 1.4)}[age]
        p, q = CAMERA + direction(a - long, e - 0.05 * long) * 750, CAMERA + direction(a + long + 0.01, e + 0.05 * long) * 750
        size = 750 * math.tan(math.radians(r)) * (1 if age == 1 else 0.6)
        o = FLOOR.rod("star", tuple(p), tuple(q + Vector((size * (1.6 if age == 1 else 0.1), 0, 0))), size, light, 6)
        o.lightgroup, o.visible_shadow = "still", False
        o.visible_diffuse = o.visible_glossy = False
