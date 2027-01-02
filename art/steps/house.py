"""The rooms of the 20th of December: the study and the kitchen on a grey day, and the study at night, seen from his chair.

Each is made by the scripts of the room that it is. `get` gives back a module like any other `room`.
"""

import importlib.util
import json
import math
import pathlib
import random
import sys
import types

HERE = pathlib.Path(__file__).resolve().parent
ART = HERE.parent
MORE = json.loads((ART.parent / "src/game/steps/layout.json").read_text())


def get(name):
    build, camera = {"grey": grey, "bound": bound, "kitchen": kitchen}[name]()
    made = types.ModuleType("room")
    made.build, made.camera = build, camera
    return made


def first(*folders):
    """These folders are looked through before all others, the last one first."""
    for place in map(str, folders):
        if place in sys.path:
            sys.path.remove(place)
        sys.path.insert(0, place)


def with_mine(layout, room):
    for part in ("cameras", "onWall", "onFloor"):
        layout[part].update(MORE[room].get(part, {}))
    return layout


def made_by(make):
    import bpy

    before = set(bpy.data.objects)
    make()
    return set(bpy.data.objects) - before


def unseen(*names, among=None):
    """It throws its shadow, and nothing else can be seen of it."""
    import bpy

    for o in among if among is not None else bpy.data.objects:
        if not names or o.name.split(".")[0] in names:
            o.visible_camera = False


# The study

TURN = math.radians(24)


def chair_matrix():
    """From the chair as it is built, with its seat towards +y, to where it stands."""
    from kit import place
    from mathutils import Matrix

    x, y, _ = place("armchair")
    return Matrix.Translation((sum(x) / 2, sum(y) / 2, 0)) @ Matrix.Rotation(TURN, 4, "Z")


def sorted_round(points, middle=(0.0, 0.6)):
    """In the order in which one comes past them on the way round."""
    return sorted(points, key=lambda q: math.atan2(q[1] - middle[1], q[0] - middle[0]))


def loops(over=None):
    """A loop round each arm, and one piece of line that goes from the one to the other behind the chair.

    `over`: on each side how high up his wrist is, and how thick, when there is an arm of his in them too.
    """
    import rope

    m = chair_matrix()
    for side in (-1, 1):
        for k, y in enumerate(LOOPS):
            ring = []
            # Over the arm and down both sides of it. Inside it goes down between the arm and the seat.
            for i in range(29):
                t = i / 28 * math.tau
                c, s = math.cos(t), math.sin(t)
                square = (abs(c) ** 4 + abs(s) ** 4) ** -0.25
                ring.append((0.079 * square * c, 0.5 + 0.157 * square * s))
            if over:
                # Round his wrist it is as tight as he could pull it with his teeth.
                high, wide = over[side]
                wrist = [(wide * math.cos(t), high + wide * 0.96 * math.sin(t)) for t in [math.radians(-24 + 228 * i / 16) for i in range(17)]]
                ring = [*wrist, *[q for q in ring if q[1] < 0.61 and q[0] < 0][::1], *[q for q in ring if q[1] < 0.61 and q[0] >= 0]]
                ring = [*sorted_round(ring), sorted_round(ring)[0]]
            ring = [(side * 0.305 + x, y + 0.01 * math.sin(i * 0.45 + k), z) for i, (x, z) in enumerate(ring)]
            rope.line("loop", rope.moved(m, ring))
        rope.knot(rope.moved(m, [(side * 0.395, -0.03, 0.58)])[0], 1.15, side)
    # Behind him it lies against the back of the chair.
    round_it = [(0.4, -0.04, 0.565), (0.408, -0.12, 0.54), (0.4, -0.25, 0.525), (0.35, -0.37, 0.545), (0.2, -0.415, 0.55), (0.0, -0.425, 0.535), (-0.2, -0.415, 0.55), (-0.35, -0.37, 0.54), (-0.4, -0.25, 0.52), (-0.408, -0.12, 0.535), (-0.4, -0.04, 0.565)]
    rope.line("behind", rope.moved(m, round_it))


def the_end_on_the_floor():
    """Twenty feet of it, and nobody has hold of them."""
    import rope

    m = chair_matrix()
    start = rope.moved(m, [(-0.4, -0.02, 0.57), (-0.44, -0.04, 0.42), (-0.46, -0.07, 0.2), (-0.48, -0.14, 0.05)])
    x, y, _ = start[-1]
    way = [*start, (x - 0.1, y - 0.06, 0.018), (x - 0.26, y - 0.02, 0.017), (x - 0.38, y - 0.13, 0.017), (x - 0.5, y - 0.11, 0.018)]
    ring = rope.coil((x - 0.62, y - 0.2, 0.012), 0.12, 7, 2)
    rope.line("end", [*way, *ring])


def to_the_clock():
    """Up over the top of the case, down in front of it, and in at the window, to the weight that is in no hurry."""
    import rope
    from kit import place
    from shell import BACK

    m = chair_matrix()
    u, _, _ = place("clock")
    mid = (u[0] + u[1]) / 2
    at = lambda x, d, z: tuple(BACK.world(x, d, z))
    side = mid + 0.075
    first_ = rope.moved(m, [(-0.4, -0.03, 0.57), (-0.405, 0.04, 0.63)])
    sagging = rope.hanging(first_[-1], at(side + 0.05, 0.36, 2.315), 0.17)
    # It lies over the cornice, and then it hangs.
    down = [at(side + 0.045, 0.372, 2.29), at(side + 0.035, 0.378, 2.2), at(side + 0.022, 0.366, 1.98), at(side + 0.01, 0.35, 1.72), at(side + 0.004, 0.318, 1.6), at(side, 0.24, 1.47), at(side, 0.16, 1.3), at(side, 0.135, 1.16), at(side, 0.13, 0.99)]
    rope.line("line", [first_[0], *sagging, *down])
    for k in range(3):
        ring = [at(side + 0.033 * math.cos(t), 0.13 + 0.033 * math.sin(t), 0.965 - 0.013 * k) for t in [i / 16 * math.tau for i in range(17)]]
        rope.line("round-the-weight", ring)
    rope.knot(at(side, 0.168, 0.985), 0.9)


def the_study():
    """The study with the measures of the eighth chapter, in which there is a place for the heap of dust."""
    first(ART / "study", ART / "run")
    # These two are only asked for what the others do not have.
    sys.path += [str(HERE), str(ART / "other")]
    importlib.import_module("borrow")
    room = importlib.import_module("room")
    import kit

    with_mine(kit.LAYOUT, "study")
    return room


def grey():
    room = the_study()
    import kit
    import shell
    import things
    import years
    from kit import lamp, place, plain, reset, stone
    from shell import LEFT, RIGHT

    def build(time, line="none", pendulum=True):
        reset()
        room.hall.walls("now", {"wall": "crack", "sideWindow": "dark"})
        shell.floor()
        shell.ceiling("now")
        room.windows(1)
        shell.cabinet("now", "empty")
        shell.garden_door("now", "boards2", "stop")
        shell.key_wall("now", "crack")
        things.inner_door("now")
        for name, frame in (("stop", RIGHT), ("innerStop", LEFT)):
            shell.stop(name, frame, stone("stop"))
        things.clock("now", "mark", pendulum)
        things.hearth("now")
        room.cold()
        things.shelf("now")
        things.mirror("now")
        things.mantel_things("now")
        things.table("now")
        new_candles()
        things.armchair("now")
        things.carpet("now", "flat", False)
        years.ashes()
        if line != "none":
            loops()
            (to_the_clock if line == "clock" else the_end_on_the_floor)()
        years.country(1)
        frost()
        light()

    def new_candles():
        """Two new ones, and nobody has lit them yet."""
        whole = things.candlestick
        things.candlestick = lambda at, base, top, group=None: whole(at, base, top, None)
        try:
            things.on_table("now")
        finally:
            things.candlestick = whole

    def frost():
        """White, and with the dark ground looking through where the grass is short."""
        import bpy
        from kit import Nodes

        n = Nodes("frost")
        p = n.geo.outputs["Position"]
        patch, fine = n.noise(p, 0.7, 6, 0.65), n.noise(p, 9, 6, 0.7)
        tone = n.math("ADD", n.math("MULTIPLY", patch, 0.6), n.math("MULTIPLY", fine, 0.4))
        white = n.ramp(tone, (0.38, (0.16, 0.17, 0.15)), (0.5, (0.42, 0.45, 0.46)), (0.62, (0.66, 0.7, 0.74)))
        mat = n.finish(white, 1.0, fine, 0.4, 0.02)
        for o in bpy.data.objects:
            if o.name.split(".")[0] == "country":
                o.data.materials.clear()
                o.data.materials.append(mat)
        years.winter((0.2, 0.195, 0.19))

    def light():
        """There is a sun, somewhere, and it is as high as it is going to be. It is about as warm as a plate."""
        room.world((0, 0, 0), 0.0)
        years.sky("still", (0.66, 0.67, 0.68), (0.36, 0.41, 0.49), 1.0)
        room.portals("still", (0.84, 0.9, 1.0), 2.7)
        years.sun("a", 9, 12, 2.6, (1.0, 0.86, 0.68), 7)
        at = (-0.4, -1.7, 2.2)
        lamp("bounce-a", "AREA", at, 14, (1.0, 0.9, 0.76), "a", turn=room.facing(at, (0.4, 4.5, 0.9)), shape="RECTANGLE", size=4.5, size_y=2).visible_glossy = False

    return build, room.camera


# The same room from his chair

# Where the line goes round an arm of the chair, and round his with it.
LOOPS = (-0.046, -0.031, -0.014)


def bound():
    room = the_study()
    import bpy
    import kit
    import man
    import rope
    import shell
    import things  # noqa: F401
    import years
    from kit import Nodes, cloth, lamp, plain, rough
    from mathutils import Vector
    from shell import FLOOR

    def build(time, hand="rests", rows=0, pendulum=True):
        room.hall.build("now", door="boards2", floor="stop", wall="crack", cabinet="empty", sideWindow="dark", blind=0, dial="mark", rug="flat", pendulum=pendulum)
        years.ashes()
        # One does not see the chair that one sits in, or not much of it.
        unseen("back", "wing", "stud", among=[o for o in bpy.data.objects if o.type == "MESH" and o.data.materials and o.data.materials[0].name.startswith(("hide", "brass"))])
        for o in bpy.data.objects:
            if not o.visible_camera:
                # If it threw its shadow he would sit in the dark up to his elbows.
                o.visible_shadow = False
        if hand != "rests":
            dust(rows)
        himself(hand)
        loops({-1: (0.696, 0.052), 1: (0.688, 0.0395) if hand == "done" else (0.696, 0.052)})
        unseen("behind")
        to_the_clock()
        # His eyes have got used to it, since there is nothing else for them to do.
        at = (0.4, 0.3, 2.3)
        lamp("used-to-it", "AREA", at, 9, (0.5, 0.62, 0.85), "still", turn=room.facing(at, (1.6, 3.4, 0.5)), shape="RECTANGLE", size=2.2, size_y=1.6).visible_glossy = False

    def himself(hand):
        """What one sees of oneself: two sleeves, two hands, and a rug over the knees. `hand`: what the right one does."""
        before = set(bpy.data.objects)
        s = 0.52
        for side in (-1, 1):
            # How far forward the wrist is. The line lets him move it as far as the cuff is long.
            y = {"rests": 0.0, "begins": 0.07, "goes-on": 0.012, "done": -0.056}[hand if side == 1 else "rests"]
            sleeve(side * 0.303, side, y, s)
            one_hand(side * 0.303, side, y, s, hand != "rests" and side == 1)
        knees(s)
        m = chair_matrix()
        bpy.context.view_layer.update()
        for o in set(bpy.data.objects) - before:
            o.matrix_world = m @ o.matrix_world

    def sleeve(x, side, y, s):
        """It is too wide for him, and lies in folds."""
        coat = worn("his-coat", (0.05, 0.033, 0.02), 150)
        parts = [
            [((x + side * 0.02, -0.5 + y * 0.5, s + 0.3), 0.07), ((x + side * 0.012, -0.3 + y * 0.8, s + 0.215), 0.06)],
            [((x + side * 0.012, -0.3 + y * 0.8, s + 0.212), 0.059), ((x, -0.14 + y, s + 0.186), 0.05), ((x - side * 0.002, -0.014 + y, s + 0.176), 0.0435)],
        ]
        rng = random.Random(5 + side)
        for k in range(7):
            # Folds go round an arm, and never all the way.
            at, mid = -0.27 + 0.034 * k + y, rng.uniform(0.9, 2.2)
            r = 0.055 - 0.0017 * k
            arc = [((x + (r + 0.002) * math.cos(t), at + 0.014 * math.sin(t * 1.3 + k), s + 0.197 - 0.003 * k + (r - 0.004) * math.sin(t)), 0.0085) for t in [mid - 0.75 + 0.3 * i for i in range(6)]]
            parts.append(arc)
        man.put("his-coat", parts, coat, 0.0045)
        shirt = worn("his-cuff", (0.3, 0.28, 0.235), 260)
        ring = lambda r, d, z: [(x + r * math.cos(t) * 1.06, d + y, s + z + r * 0.84 * math.sin(t)) for t in [k / 40 * math.tau for k in range(41)]]
        FLOOR.sheet("his-cuff", [ring(0.0385, -0.03, 0.175), ring(0.0395, -0.012, 0.174), ring(0.039, 0.006, 0.1735), ring(0.0375, 0.0075, 0.1735), ring(0.036, 0.0, 0.1735)], shirt, 0.0014)

    def one_hand(x, side, y, s, points):
        """Seen from behind and above. Counted from the thumb, which lies on the inner side."""
        skin = old_skin()
        top = 0.1235
        palm = [
            [((x, -0.02 + y, s + 0.168), 0.0265), ((x - side * 0.002, 0.03 + y, s + 0.168), 0.0285)],
            [((x - side * 0.018, 0.035 + y, s + 0.166), 0.0215), ((x - side * 0.027, 0.088 + y, s + 0.163), 0.0165)],
            [((x + side * 0.02, 0.035 + y, s + 0.163), 0.02), ((x + side * 0.027, 0.08 + y, s + 0.159), 0.0158)],
            [((x, 0.03 + y, s + 0.168), 0.024), ((x + side * 0.001, 0.092 + y, s + 0.164), 0.0175)],
        ]
        nails = []
        for k in range(4):
            f = x - side * (0.0325 - 0.0213 * k)
            out = side * (k - 1.3) * 0.0042
            r = (0.0091, 0.0094, 0.009, 0.0078)[k]
            long = (0.088, 0.098, 0.091, 0.071)[k]
            a = (f, 0.094 + y - 0.0035 * abs(k - 1), s + 0.1655 - 0.0012 * k)
            if points and k > 0:
                # These three are bent in under the hand.
                b = (f + out * 0.4, a[1] + 0.033 - 0.002 * k, s + 0.1565)
                c = (f + out * 0.2, a[1] + 0.02 - 0.002 * k, s + top + r + 0.0035)
                palm.append([(a, r * 1.2), (b, r * 1.03), (c, r * 0.95)])
                continue
            raised = 0.012 if points else 0.0
            b = (f + out * 0.5 - (side * 0.003 if points else 0), a[1] + long * 0.5, s + 0.158 + raised * 0.5)
            c = (f + out - (side * 0.005 if points else 0), a[1] + long * 0.82, s + top + r + 0.006 + raised * 0.25)
            d = (f + out * 1.15 - (side * 0.006 if points else 0), a[1] + long * 1.06, s + top + r - 0.001)
            palm.append([(a, r * 1.22), ((a[0] + (b[0] - a[0]) * 0.5, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + 0.001), r * 0.98), (b, r * 1.08), ((b[0] + (c[0] - b[0]) * 0.6, b[1] + (c[1] - b[1]) * 0.6, b[2] + (c[2] - b[2]) * 0.6), r * 0.94), (c, r * 0.98), (d, r * 0.8)])
            nails.append((c, d, r))
        thumb = [(x - side * 0.022, 0.01 + y, s + 0.162), (x - side * 0.047, 0.048 + y, s + 0.154), (x - side * 0.0575, 0.088 + y, s + 0.145), (x - side * 0.0585, 0.118 + y, s + 0.138)]
        palm.append([(p, r) for p, r in zip(thumb, (0.016, 0.0124, 0.0106, 0.0086))])
        nails.append((thumb[2], thumb[3], 0.011))
        for k in range(4):
            # The sinews stand out on an old hand, and more so when it pulls. The knuckles do so always.
            f = x - side * (0.0325 - 0.0213 * k)
            near = (x - side * (0.012 - 0.008 * k), 0.022 + y, s + 0.1815)
            palm.append([(near, 0.0062), ((f, 0.09 + y, s + 0.1695), 0.0068)])
            palm.append([((f, 0.0885 + y, s + 0.1685 - 0.0012 * k), 0.0095), ((f, 0.0965 + y, s + 0.1675 - 0.0012 * k), 0.0092)])
        man.put("his-hand", palm, skin, 0.0026)
        horn = plain("his-nail", (0.3, 0.2, 0.15), 0.3, 0, 0.05)
        for a, b, r in nails:
            a, b = Vector(a), Vector(b)
            way = (b - a).normalized()
            wide = way.cross(Vector((0, 0, 1))).normalized()
            up = wide.cross(way).normalized()
            grid = []
            for j in range(9):
                t = j / 8
                w = 0.68 * r * (1 - 0.35 * max(0, 0.25 - t) / 0.25 - 0.25 * max(0, t - 0.75) / 0.25)
                grid.append([tuple(a + way * (0.25 * r + 1.35 * r * t) + wide * (w * e) + up * (r * (1.1 - 0.3 * e * e - 0.16 * max(0, t - 0.2)))) for e in [i / 4 - 1 for i in range(9)]])
            FLOOR.sheet("his-nail", grid, horn, 0.0007)

    def worn(name, colour, weave):
        """Cloth without the bloom of a new one. The candles are near, and would make it white."""
        n = Nodes(name)
        p = n.coord.outputs["Object"]
        big, threads = n.noise(p, 6, 6, 0.6), n.noise(p, weave, 2, 0.5)
        c = n.mix(n.value(big, 0.35, 0.75, 0, 0.6), colour, tuple(v * 0.5 for v in colour))
        c = n.mix(n.value(threads, 0.35, 0.65, 0, 0.35), c, tuple(v * 0.4 for v in colour))
        return n.finish(c, 1.0, n.math("ADD", big, n.math("MULTIPLY", threads, 0.3)), 0.4, 0.005, **{"Specular IOR Level": 0.1})

    def old_skin():
        n = Nodes("his-skin")
        p = n.coord.outputs["Object"]
        large, spots, fine = n.noise(p, 22, 5, 0.6), n.noise(p, 75, 3, 0.5), n.noise(p, 420, 3, 0.6)
        c = n.ramp(large, (0.3, (0.13, 0.07, 0.046)), (0.55, (0.19, 0.112, 0.075)), (0.75, (0.235, 0.15, 0.105)))
        c = n.mix(n.value(spots, 0.62, 0.7, 0, 0.55), c, (0.085, 0.04, 0.022))
        # It lies in fine creases across.
        split = n.node("ShaderNodeSeparateXYZ", {0: p})
        across = n.math("SINE", n.math("ADD", n.math("MULTIPLY", split.outputs[1], 1500), n.math("MULTIPLY", large, 40)))
        height = n.math("ADD", n.math("MULTIPLY", fine, 0.7), n.math("MULTIPLY", across, 0.06))
        return n.finish(c, 0.58, height, 0.25, 0.0012)

    def knees(s):
        """A rug, and under it he can not see his knees either."""
        plaid = plaid_()
        grid = []
        for j in range(90):
            y = -0.3 + 0.98 * j / 89
            row = []
            for i in range(81):
                x = -0.24 + 0.48 * i / 80
                thigh = max(math.exp(-(((x - side * 0.115) / 0.085) ** 2)) for side in (-1, 1))
                over = max(0.0, y - 0.42)
                z = s + 0.06 + 0.095 * thigh + 0.02 * math.sin(x * 21 + y * 5) * min(1, abs(y - 0.1) * 3) + rough((x * 9, y * 9, 2), 0.011) + rough((x * 30, y * 22, 6), 0.004)
                edge = max(0.0, abs(x) - 0.195) / 0.045
                row.append((x * (1 + 0.1 * over), y - over * 0.82, z - 0.06 * edge**2 - over * 1.35))
            grid.append(row)
        FLOOR.sheet("knees", grid, plaid, 0.008)

    def plaid_():
        n = Nodes("knees")
        split = n.node("ShaderNodeSeparateXYZ", {0: n.coord.outputs["Object"]})
        bands = lambda axis, wide, at, much: n.value(n.math("ABSOLUTE", n.math("SUBTRACT", n.math("FRACT", n.math("ADD", n.math("MULTIPLY", split.outputs[axis], 1 / wide), at)), 0.5)), much, much + 0.03, 1.0, 0.0)
        threads = n.noise(n.coord.outputs["Object"], 240, 2, 0.5)
        colour = (0.018, 0.024, 0.019)
        for axis in (0, 1):
            colour = n.mix(n.math("MULTIPLY", bands(axis, 0.13, 0.2, 0.17), 0.55), colour, (0.075, 0.018, 0.012))
            colour = n.mix(n.math("MULTIPLY", bands(axis, 0.13, 0.55, 0.02), 0.6), colour, (0.17, 0.14, 0.075))
        colour = n.mix(n.value(threads, 0.35, 0.65, 0, 0.4), colour, (0.008, 0.008, 0.007))
        return n.finish(colour, 1.0, threads, 0.4, 0.004, **{"Specular IOR Level": 0.1})

    def dust(rows):
        """On the leather, where nobody has laid his arm for months. Where a finger has been there is none."""
        import numpy as np
        from shapes import HAND

        m = chair_matrix()
        bpy.context.view_layer.update()
        scene, deps = bpy.context.scene, bpy.context.evaluated_depsgraph_get()

        def on_the_arm(x, y):
            _, at, normal, *_ = scene.ray_cast(deps, m @ Vector((x, y, 0.9)), Vector((0, 0, -1)))
            return at, normal

        def film():
            n = Nodes("stain")
            p = n.geo.outputs["Position"]
            up = n.node("ShaderNodeSeparateXYZ", {0: n.geo.outputs["Normal"]}).outputs[2]
            cloud, fine = n.noise(p, 26, 6, 0.65), n.noise(p, 300, 4, 0.7)
            lies = n.value(n.math("ADD", up, n.math("MULTIPLY", n.math("SUBTRACT", cloud, 0.5), 0.5)), 0.62, 0.92, 0, 0.94)
            there = n.node("ShaderNodeAttribute", attribute_name="there").outputs["Fac"]
            colour = n.ramp(fine, (0.35, (0.1, 0.09, 0.072)), (0.65, (0.19, 0.175, 0.145)))
            return n.finish(colour, 1.0, fine, 0.3, 0.001, **{"Alpha": n.math("MULTIPLY", lies, there), "Specular IOR Level": 0.05})

        letters = {**HAND, "E": ["3,6.3 0.3,6.4 0.2,0 3.2,0.1", "0.2,3.3 2.5,3.4"], "I": ["1,6.3 1.1,0"], "K": ["0.2,6.4 0.3,0", "3,6.3 0.3,3 3.3,-0.2"], "V": ["0,6.4 1.6,0 3.2,6.5"], "Y": ["0,6.4 1.6,3.3 3.2,6.4", "1.6,3.3 1.5,0"], "H": ["0.2,6.4 0.2,0", "3,6.5 3.1,0", "0.2,3.3 3,3.4"], "A": ["0,0 1.6,6.4 3.2,0", "0.7,2.3 2.6,2.2"]}
        rng = random.Random(12)
        drawn = []
        for text, y, left in (("I HAVE", 0.218, 0.2655), ("A KEY", 0.168, 0.268))[:rows]:
            x, unit = left, 0.0046
            for c in text:
                if c == " ":
                    x += unit * 2.0
                    continue
                lift = rng.uniform(-0.002, 0.002)
                for stroke in letters[c]:
                    points = [tuple(map(float, q.split(","))) for q in stroke.split()]
                    points = [(x + px * unit, y + lift + py * unit * 1.2) for px, py in points]
                    drawn += zip(points, points[1:])
                x += unit * (1.9 if c == "I" else 4.05)

        def off(px, py):
            """How far it is to the nearest place where the finger has been."""
            if not drawn:
                return 1.0
            (ax, ay), (dx, dy) = strokes[:, 0].T, (strokes[:, 1] - strokes[:, 0]).T
            t = np.clip(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy), 0, 1)
            return float(np.min(np.hypot(px - ax - dx * t, py - ay - dy * t)))

        strokes = np.array(drawn)
        across, along, far = 190, 560, 5
        # To ask for every point where the leather is would take minutes, and it is smooth.
        known = [[on_the_arm(0.236 + 0.138 * i * far / across, -0.1 + 0.425 * j * far / along) for i in range(across // far + 1)] for j in range(along // far + 1)]

        def between(i, j):
            a, b = min(i // far, across // far - 1), min(j // far, along // far - 1)
            s, t = i / far - a, j / far - b
            return [known[b][a][k] * ((1 - s) * (1 - t)) + known[b][a + 1][k] * (s * (1 - t)) + known[b + 1][a][k] * ((1 - s) * t) + known[b + 1][a + 1][k] * (s * t) for k in (0, 1)]

        grid, there = [], []
        for j in range(along + 1):
            row, y = [], -0.1 + 0.425 * j / along
            for i in range(across + 1):
                x = 0.236 + 0.138 * i / across
                at, normal = between(i, j)
                edge = off(x, y) - 0.0026 - rough((x * 300, y * 300, 1), 0.0009) if 0.15 < y < 0.27 else 1.0
                there.append(min(1, max(0, edge / 0.0007)))
                # What was there has been pushed to both sides.
                row.append(tuple(at + normal * (0.0011 + 0.0011 * math.exp(-(((edge - 0.0009) / 0.0011) ** 2)))))
            grid.append(row)
        sheet = FLOOR.sheet("arm-dust", grid, film())
        sheet.modifiers.clear()
        sheet.data.attributes.new("there", "FLOAT", "POINT").data.foreach_set("value", there)

    def camera(view):
        room.camera(view)
        bpy.context.scene.camera.rotation_euler.x -= math.radians(MORE["study"]["cameras"][view].get("tilt", 0))

    return build, camera


# The kitchen


def kitchen():
    run = ART / "run"

    def script(name, file):
        spec = importlib.util.spec_from_file_location(name, file)
        module = importlib.util.module_from_spec(spec)
        sys.modules[name] = module
        spec.loader.exec_module(module)
        return module

    more = script("run_borrow", run / "borrow.py")
    borrow = script("borrow", ART / "kitchen" / "borrow.py")
    more.with_more(borrow.LAYOUT, more.MORE["kitchen"])
    with_mine(borrow.LAYOUT, "kitchen")
    days = script("run_kitchen", run / "kitchen.py")
    sys.path += [str(HERE), str(ART / "other")]
    import bpy
    import creatures
    import fixtures
    import furniture
    import goods
    import rope
    import shell
    import things
    import years
    from houses import her_cup
    from kit import cloth, lamp, place, plain, reset, rough, wood
    from mathutils import Matrix, Vector
    from shapes import HAND, coat, pen, wicker
    from tools import BACK, FLOOR, LEFT, RIGHT

    def build(time, parcel="tied", cup="up", basket="line", bag="none"):
        reset()
        days.rooms().walls("now")
        shell.floor()
        shell.ceiling("now")
        fixtures.hearth("now")
        fixtures.white_wall("now", "framed")
        rubbed_out()
        fixtures.pencils("now", True)
        fixtures.studded("now", ())
        fixtures.over_the_door("now", "hung")
        fixtures.cellar_door("now")
        fixtures.steps("now")
        fixtures.high_window("now")
        daylight_in_it()
        fixtures.dresser("now", None)
        fixtures.buttery_door("now", "barred")
        furniture.hanging("now")
        furniture.litter("now")
        furniture.coats()
        furniture.second_chair()
        furniture.her_chair("now")
        creatures.hester(-14)
        if bag == "packed":
            furniture.bag()
        washing(basket == "line")
        things.table("now")
        top = place("table")[2][1]
        on_the_table(top, parcel, cup)
        light()

    def daylight_in_it():
        """White nettles, and behind them what there is of a day. Behind the doors there is none."""
        years.remove("high-glass")
        u, _, z = place("highWindow")
        rime = plain("rime", (0.5, 0.52, 0.53), 1.0, 0, 0.3)
        rng = random.Random(17)
        for _ in range(26):
            x, d, high = rng.uniform(u[0] - 0.05, u[1] + 0.05), -rng.uniform(0.5, 0.9), rng.uniform(0.12, 0.34)
            foot, tip = (x, d, z[0] - 0.12), (x + rng.uniform(-0.05, 0.05), d, z[0] - 0.02 + high * 0.62)
            RIGHT.rod("nettle", foot, tip, 0.0035, rime, 5)
            for k in range(5):
                q = [a + (b - a) * (0.35 + 0.15 * k) for a, b in zip(foot, tip)]
                for way in (-1, 1):
                    RIGHT.beam("nettle-leaf", tuple(q), (q[0] + way * 0.03, q[1], q[2] - 0.012), 0.002, 0.014, rime, 0)
        dark = plain("dark", (0.01, 0.01, 0.01), 1.0)
        for frame, name in ((BACK, "butteryDoor"), (LEFT, "cellarDoor"), (RIGHT, "backDoor")):
            a, _, b = place(name)
            frame.box("dark", (a[0] - 0.2, a[1] + 0.2), (-0.6, -0.4), (-0.2, b[1] + 0.25), dark, 0)

    def rubbed_out():
        """A wet cloth makes it grey, and not clean."""
        w = place("writing")
        left = w[0][0]
        smear = plain("smeared", (0.3, 0.285, 0.245), 0.95, 0, 0.3)
        where = lambda x, y: 0.05 * (1 - abs((x - left - 0.38) / 0.46) ** 2.6 - abs((y - 1.37) / 0.24) ** 2.6 - rough((x * 5, y * 7, 3), 0.55) - rough((x * 34, y * 5, 8), 0.3))
        coat(BACK, "smear", (left - 0.1, left + 0.9), (1.06, 1.66), smear, where, 0.0052, 0.007)
        ghost = plain("pencil", (0.13, 0.12, 0.11), 0.9, 0, 0.3)
        letters = {**HAND, "E": ["3.2,6.3 0.2,6.4 0.1,0 3.4,0.1", "0.1,3.3 2.6,3.4"], "H": ["0.1,6.4 0.1,0", "3,6.4 3,0", "0.1,3.3 3,3.3"]}
        pen(BACK, "HE", (left + 0.33, 0.0062, 1.28), 0.0215, ghost, letters, wide=0.34, seed=6)

    def on_the_table(top, parcel, cup):
        for name in ("candleA", "candleB"):
            x, y, z = place(name)
            things.candlestick((sum(x) / 2, sum(y) / 2), top, z[1], None)
        x, y, _ = place("cup")
        her_cup(FLOOR, (sum(x) / 2, sum(y) / 2, top), cup == "over", plain("her-china", (0.64, 0.62, 0.56), 0.18, 0, 0.04))
        brown = plain("teapot", (0.09, 0.035, 0.018), 0.18, 0, 0.1)
        # The teapot, further back, and the bowl with the last apples.
        px, py = 0.24, 2.12
        FLOOR.lathe("teapot", (px, py, top), [(0.05, 0), (0.055, 0.006), (0.09, 0.04), (0.096, 0.075), (0.075, 0.115), (0.045, 0.13), (0.045, 0.136), (0.03, 0.148), (0.008, 0.152), (0.012, 0.166), (0.002, 0.174)], brown, 36)
        spout = [(px - 0.08, py - 0.01, top + 0.05), (px - 0.12, py - 0.015, top + 0.07), (px - 0.14, py - 0.017, top + 0.115), (px - 0.155, py - 0.018, top + 0.128)]
        for (a, b), r in zip(zip(spout, spout[1:]), (0.018, 0.013, 0.01)):
            FLOOR.rod("teapot-spout", a, b, r, brown, 14)
        arc = [(px + 0.085 + 0.05 * math.sin(t), py, top + 0.075 + 0.042 * math.cos(t)) for t in [k / 12 * math.pi for k in range(13)]]
        for a, b in zip(arc, arc[1:]):
            FLOOR.rod("teapot-handle", a, b, 0.008, brown, 10)
        FLOOR.lathe("wooden-bowl", (1.34, 1.96, top), [(0.05, 0), (0.06, 0.006), (0.11, 0.05), (0.12, 0.07), (0.112, 0.07), (0.1, 0.045), (0.002, 0.014)], wood("oak", "x"), 34)
        rng = random.Random(8)
        for i in range(3):
            a = i / 3 * math.tau
            furniture.apple((1.34 + 0.05 * math.cos(a), 1.96 + 0.05 * math.sin(a), top + 0.05), rng)
        the_parcel(top, parcel)

    def the_parcel(top, state):
        """Brown paper, a good piece of string, and eight pounds of iron."""
        x, y, _ = place("parcel")
        cx, cy = sum(x) / 2, sum(y) / 2
        before = set(bpy.data.objects)
        paper = wrapping()
        if state == "tied":
            w, d, h = 0.2, 0.125, 0.105
            FLOOR.cushion("paper", (-w, w), (-d, d), (0, h), paper, puff=0.16, lumps=0.045)
            for a, b in (((-w - 0.004, 0.012, 0), (w + 0.004, 0.02, 0)), ((-0.035, -d - 0.004, 0), (-0.045, d + 0.004, 0))):
                over = [(a[0], a[1], 0.006), (a[0] * 0.99, a[1] * 0.99 + 0.0001, h * 0.55), (a[0] * 0.88, a[1] * 0.88 + b[1] * 0.0, h * 0.97), (a[0] * 0.45 + b[0] * 0.1, a[1] * 0.45 + b[1] * 0.1, h + 0.0062), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, h + 0.009), (b[0] * 0.45 + a[0] * 0.1, b[1] * 0.45 + a[1] * 0.1, h + 0.0062), (b[0] * 0.88, b[1] * 0.88, h * 0.97), (b[0] * 0.99, b[1] * 0.99, h * 0.55), (b[0], b[1], 0.006)]
                rope.line("string", over, 0.0036, twist=300)
            k = (-0.04, 0.016, h + 0.011)
            rope.knot(k, 1.0, 1)
            # Of the two ends the short one is the one that matters.
            rope.line("string", [k, (-0.075, -0.012, h + 0.02), (-0.1, -0.03, h + 0.013)], 0.0036, twist=300)
            rope.line("string", [k, (0.0, 0.055, h + 0.016), (0.05, 0.075, h + 0.007), (0.1, 0.07, h + 0.008), (0.16, 0.1, h * 0.96), (0.215, 0.13, 0.03), (0.26, 0.12, 0.006)], 0.0036, twist=300)
        else:
            opened(paper)
            pts = [(-0.3 + 0.05 * k + 0.012 * math.sin(k * 2.1), -0.155 + 0.02 * math.sin(k * 1.4), 0.006) for k in range(8)]
            rope.line("string", pts, 0.0036, twist=300)
            if state == "open":
                made = made_by(lambda: goods.hammer(FLOOR))
                shift(made, (-0.055, 0.045, 0.012), 24)
                made = made_by(lambda: goods.nails_in_a_bag(FLOOR))
                shift(made, (0.12, -0.01, 0.012), -14)
        shift(set(bpy.data.objects) - before, (cx, cy, top), -8)

    def shift(made, at, turn):
        bpy.context.view_layer.update()
        move = Matrix.Translation(at) @ Matrix.Rotation(math.radians(turn), 4, "Z")
        for o in made:
            o.matrix_world = move @ o.matrix_world

    def wrapping():
        from kit import Nodes

        n = Nodes("brown-paper")
        p = n.coord.outputs["Object"]
        crease = n.noise(p, 9, 7, 0.72, 1.2)
        fibre = n.noise(p, 120, 3, 0.6)
        colour = n.ramp(crease, (0.3, (0.14, 0.085, 0.042)), (0.52, (0.27, 0.175, 0.092)), (0.72, (0.36, 0.25, 0.14)))
        return n.finish(n.mix(n.value(fibre, 0.5, 0.75, 0, 0.3), colour, (0.13, 0.08, 0.04)), 0.85, crease, 0.9, 0.01)

    def opened(paper):
        """It still has the folds of what was in it."""
        grid = []
        for j in range(49):
            t = j / 24 - 1
            row = []
            for i in range(65):
                s = i / 32 - 1
                fold = lambda v, at: math.exp(-(((abs(v) - at) / 0.05) ** 2))
                up = 0.05 * max(0, abs(s) - 0.58) ** 1.2 * 2.2 + 0.045 * max(0, abs(t) - 0.5) ** 1.1 * 2.2
                row.append((0.32 * s, 0.21 * t, 0.003 + 0.007 * fold(s, 0.55) + 0.007 * fold(t, 0.48) + up * (0.7 + 0.3 * math.sin(s * 9 + t * 4)) + 0.006 * abs(rough((s * 5, t * 5, 4), 1.0))))
            grid.append(row)
        FLOOR.sheet("paper", grid, paper, 0.0008)

    def washing(line):
        """An oval basket with two ears, some pegs in it, and what the pegs are for."""
        x, y, z = place("washBasket")
        at = (sum(x) / 2, sum(y) / 2)
        rx, ry, high = (x[1] - x[0]) / 2 - 0.035, (y[1] - y[0]) / 2 - 0.03, 0.29
        straw = plain("wicker", (0.36, 0.25, 0.12), 0.85, 0, 0.4)
        wicker(FLOOR, at, rx, ry, high, straw)
        for side in (-1, 1):
            ear = [(at[0] + side * (rx * 1.08 + 0.014 * math.sin(t)), at[1] + 0.085 * math.cos(t), high + 0.01 + 0.062 * math.sin(t)) for t in [k / 12 * math.pi for k in range(13)]]
            for a, b in zip(ear, ear[1:]):
                FLOOR.rod("ear", a, b, 0.0115, straw, 8)
        rng = random.Random(40)
        pale = wood("raw", "z")
        for _ in range(40):
            a, r = rng.uniform(0, math.tau), math.sqrt(rng.random()) * 0.86
            px, py, pz = at[0] + rx * r * math.cos(a), at[1] + ry * r * math.sin(a), 0.115 + 0.05 * (1 - r) + rng.uniform(0, 0.03)
            t, tilt = rng.uniform(0, math.tau), rng.uniform(-0.25, 0.25)
            way = Vector((math.cos(t) * math.cos(tilt), math.sin(t) * math.cos(tilt), math.sin(tilt))) * 0.052
            p = Vector((px, py, pz))
            # A peg of one piece of wood, with a slit in it.
            side = way.cross(Vector((0, 0, 1))).normalized() * 0.0052
            FLOOR.rod("peg", tuple(p - way), tuple(p - way * 0.1), 0.0092, pale, 8)
            for k in (-1, 1):
                FLOOR.rod("peg", tuple(p - way * 0.15 + side * k), tuple(p + way + side * k * 1.35), 0.0048, pale, 6)
        FLOOR.cushion("under-the-pegs", (at[0] - rx * 0.74, at[0] + rx * 0.74), (at[1] - ry * 0.7, at[1] + ry * 0.7), (0.03, 0.14), cloth("peg-bag", (0.33, 0.31, 0.27), 200), puff=0.5, lumps=0.06)
        if line:
            points = rope.coil((at[0] + 0.01, at[1] - 0.01, 0.175), 0.2, 13, 1, 0.86, 0.0085)
            x0, y0, z0 = points[-1]
            points += [(x0 + 0.05, y0 - 0.1, z0 + 0.035), (at[0] + 0.1, at[1] - ry * 1.02, high + 0.045), (at[0] + 0.07, at[1] - ry * 1.28, high - 0.07), (at[0] + 0.09, at[1] - ry * 1.27, 0.1), (at[0] + 0.05, at[1] - ry * 1.42, 0.02), (at[0] - 0.06, at[1] - ry * 1.52, 0.012)]
            rope.line("clothes-line", points, 0.0078)

    def light():
        """What comes down from the high window is grey. The fire does the rest."""
        days.world((0, 0, 0), 0.0)
        years.sky("still", (0.66, 0.67, 0.69), (0.36, 0.41, 0.49), 1.1)
        facing = days.facing
        at = RIGHT.world(2.35, -0.3, 2.24)
        lamp("high", "AREA", at, 300, (0.82, 0.89, 1.0), "still", turn=facing(at, RIGHT.world(2.35, 2, 1.0)), shape="RECTANGLE", size=0.65, size_y=0.42).visible_glossy = False
        at = LEFT.world(3.85, -0.5, 2.3)
        lamp("stairs", "AREA", at, 64, (0.9, 0.94, 1.0), "still", turn=facing(at, LEFT.world(3.85, 1.5, 0.3)), shape="RECTANGLE", size=0.7, size_y=0.6).visible_glossy = False
        at = (-0.4, -1.9, 2.4)
        lamp("bounce", "AREA", at, 205, (0.94, 0.96, 1.0), "still", turn=facing(at, (0.4, 5.0, 0.9)), shape="RECTANGLE", size=5.5, size_y=2).visible_glossy = False
        for u, d, z, power, size in ((2.4, -0.16, 0.36, 62, (0.62, 0.3)), (2.4, 0.02, 0.62, 36, (0.4, 0.4))):
            at = BACK.world(u, d, z)
            lamp("fire", "AREA", at, power, (1.0, 0.34, 0.085), "fire", turn=facing(at, BACK.world(u, 2.2, 0.55)), shape="RECTANGLE", size=size[0], size_y=size[1])
        at = BACK.world(2.4, -0.3, 0.52)
        lamp("fire-round", "POINT", at, 13, (1.0, 0.32, 0.075), "fire", 0.12)
        for o in bpy.data.objects:
            if o.lightgroup not in ("still", "fire"):
                o.lightgroup = ""

    return build, days.camera
