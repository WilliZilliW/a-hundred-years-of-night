"""The rooms of the other house, and the morning after. Each is made by the scripts of the room that it is a copy of."""

import math
import pathlib
import types

import green

ART = green.ART


def get(name):
    """A module like any other `room`: it can be built, and looked at."""
    build, camera = {"front": front, "study": study, "kitchen": kitchen, "upstairs": upstairs, "household": household, "dawn": dawn}[name]()
    made = types.ModuleType("room")
    made.build, made.camera = build, camera
    return made


def eye(layout, name, like):
    """The same place to look from, under another name."""
    layout["cameras"][name] = layout["cameras"][like]


def made_by(make):
    """The things that are made by this."""
    import bpy

    before = set(bpy.data.objects)
    make()
    return set(bpy.data.objects) - before


RED_ROCK = (1.0, 0.16, 0.08)


# The study


def study():
    room = green.use("study")
    import kit
    import man
    import shell
    import things
    from kit import LAYOUT, place, plain
    from shell import BACK, LEFT, RIGHT

    eye(LAYOUT, "gstudy", "room")
    doors = things.inner_door

    def build(time, door="shut"):
        def inner_door(t):
            made = made_by(lambda: doors(t))
            u, _, z = place("innerDoor")
            leaf = [o for o in made if o.name.split(".")[0] in ("plank0", "plank1", "plank2", "plank3", "plank4", "ledge", "strap", "nail", "handle-plate", "handle")]
            if door == "open":
                hinge = LEFT.world(u[1], 0.0, 0.0)
                green.turn_about(leaf, hinge, math.radians(58))
            # The passage, as far as one can see down it.
            dark = plain("passage", (0.16, 0.14, 0.11), 0.9)
            LEFT.box("passage-floor", (u[0] - 0.7, u[1] + 0.7), (-2.2, -0.12), (-0.12, 0.0), dark, 0)
            LEFT.box("passage-end", (u[0] - 0.7, u[1] + 0.7), (-2.3, -2.2), (-0.1, 2.5), dark, 0)
            LEFT.box("passage-top", (u[0] - 0.7, u[1] + 0.7), (-2.3, -0.37), (2.4, 2.5), dark, 0)
            for a in (u[0] - 0.75, u[1] + 0.65):
                LEFT.box("passage-side", (a, a + 0.1), (-2.3, -0.37), (-0.1, 2.5), dark, 0)

        things.inner_door = inner_door
        room.build("now", door="boards2", floor="stop", wall="crack", cabinet="empty", sideWindow="dark", blind=0, dial="mark", dog="rug")
        x, y, _ = place("armchair")
        man.seated((sum(x) / 2, sum(y) / 2), math.radians(24))

        def lamps():
            green.overhead(17)
            u, _, z = place("sideWindow")
            green.red_pane(RIGHT, (u[0] + 0.02, u[1] - 0.02), -0.29, (z[0] + 0.02, z[1] - 0.02), 0.34)
            green.through(room, RIGHT, 2.27, 1.5, -0.22, 46, (0.4, 0.55), (1.9, 2.0, 0.9))
            u, _, z = place("endWindow")
            # Behind the blind, so that only its edges know of it.
            green.red_pane(BACK, (u[0] + 0.02, u[1] - 0.02), -0.44, (z[0] + 0.02, z[1] - 0.02), 0.7)
            green.through(room, BACK, 2.2, 1.65, -0.3, 26, (1.4, 1.4), (2.2, 1.0, 1.5))
            green.candle(tuple(LEFT.world(3.95, -1.05, 1.25)), 90)

        green.relight(lamps)

    return build, room.camera


# The kitchen


def kitchen():
    room = green.use("kitchen")
    import borrow
    import fixtures
    import furniture
    from kit import place, plain
    from shapes import HAND, pen
    from tools import BACK, FLOOR, LEFT, RIGHT

    borrow.LAYOUT["onFloor"]["gcup"] = {"x": [0.02, 0.18], "y": [1.6, 1.76], "z": [0.76, 0.84]}
    eye(borrow.LAYOUT, "gkitchen", "kitchen")

    # She has never had to write these two so large before.
    letters = {**HAND, "E": ["3.2,6.3 0.2,6.4 0.1,0 3.4,0.1", "0.1,3.3 2.6,3.4"], "R": ["0.1,0 0.1,6.4 2.5,6.2 3,4.8 2.3,3.4 0.1,3.2", "1.4,3.2 3.3,0"]}

    def build(time, cup="up", asks="nothing"):
        room.build("now", wall="framed", door="barred", bolts="home", chair="empty", table="one", bell="hung")
        # Her cup is the only one on the table, and it is the one that they have agreed on.
        import bpy

        for o in list(bpy.data.objects):
            if o.name.split(".")[0] in ("cup", "cup-handle", "saucer", "tea"):
                bpy.data.objects.remove(o)
        x, y, z = borrow.LAYOUT["onFloor"]["gcup"]["x"], borrow.LAYOUT["onFloor"]["gcup"]["y"], 0.76
        her_cup(FLOOR, (sum(x) / 2, sum(y) / 2, z), cup == "over", plain("her-china", (0.64, 0.62, 0.56), 0.18, 0, 0.04))
        if asks != "nothing":
            left, _, _ = place("writing")
            pen(BACK, "WHERE", (left[0] + 0.02, 0.016, 1.45), 0.026, scratched(), letters, wide=0.42, seed=5)
            pen(BACK, "IS HE?", (left[0] + 0.02, 0.016, 1.2), 0.026, scratched(), letters, wide=0.42, seed=6)

        def lamps():
            green.overhead(15)
            u, _, z = place("highWindow")
            green.red_pane(RIGHT, (u[0] + 0.02, u[1] - 0.02), -0.26, (z[0] + 0.02, z[1] - 0.02), 0.34)
            green.through(room, RIGHT, sum(u) / 2, sum(z) / 2, -0.2, 42, (0.6, 0.4), (sum(u) / 2, 2.0, 0.6))
            green.candle((1.0, 2.0, 1.16), 60)

        green.relight(lamps)

    def scratched():
        """What she has written at home comes out here as light."""
        import green as g
        import kit

        return kit.lit("her-words", (0.55, 1.0, 0.72), 1.5)

    return build, room.camera


def her_cup(frame, at, over, white):
    x, y, z = at
    frame.lathe("saucer", at, [(0.032, 0), (0.05, 0.004), (0.074, 0.016), (0.072, 0.018), (0.048, 0.008), (0.001, 0.007)], white, 44)
    cup = [(0.022, 0.0), (0.024, 0.006), (0.021, 0.01), (0.033, 0.022), (0.043, 0.045), (0.047, 0.07), (0.0445, 0.07), (0.04, 0.045), (0.03, 0.024), (0.001, 0.014)]
    if over:
        cup = [(r, 0.07 - h) for r, h in cup]
    frame.lathe("her-cup", (x, y, z + 0.0085), cup, white, 44)
    ring = [(x + 0.043 + 0.021 * math.sin(t), y + 0.006, z + 0.0085 + (0.042 if not over else 0.028) + 0.02 * math.cos(t)) for t in [math.pi * k / 12 for k in range(13)]]
    for a, b in zip(ring, ring[1:]):
        frame.rod("her-cup-ear", a, b, 0.0042, white, 8)


# The empty bedroom


def upstairs():
    room = green.use("upstairs")
    import bedroom
    import borrow
    import kit
    from bedroom import BACK, LEFT, RIGHT
    from kit import place

    eye(borrow.LAYOUT, "gguest", "bedroom")

    whole = bedroom.sash

    def sash(u, z, d, mat, glass, frame=BACK, gone=()):
        """There is no glass left in it, and what is left of the bars has been pushed out."""
        before = made_by(lambda: whole(u, z, d, mat, None, frame, gone))
        for o in before:
            if o.name.split(".")[0] != "sash-bar":
                continue
            # They lean outwards from the frame, and no two of them alike.
            wide = o.dimensions.z < 0.1
            mid = frame.world(sum(u) / 2, d, z[0])
            green.turn_about([o], mid, math.radians(-9 if wide else -6 - 9 * (o.matrix_world.translation.x > mid.x)), "X")

    bedroom.sash = sash

    def outside(u, z):
        """The mountains, and one of those who sit among them. From here one sees only that he looks this way."""
        import bpy
        from hound import flesh
        from mathutils import Matrix

        def far(o):
            o.lightgroup, o.visible_shadow, o.visible_diffuse = "fire", False, False

        def ridge(d, level, high, seed, strength):
            line = []
            for i in range(121):
                x = u[0] - 0.4 + (u[1] - u[0] + 0.8) * i / 120
                h = sum(abs(kit.rough((x * f, seed, f), 1.0)) / f**0.9 for f in (2.3, 5.1, 11, 24))
                line.append((x, z[0] + level + high * h))
            grid = [[(a, d, z[0] - 0.5) for a, _ in line], [(a, d, h) for a, h in line]]
            far(BACK.sheet("far-mountains", grid, green.red_haze(strength), smooth=False))

        ridge(-0.575, 0.18, 0.34, 3.0, 0.15)
        data = flesh("far-one", green.BEAST, 0.03)
        data.materials.clear()
        data.materials.append(green.red_haze(0.105))
        o = bpy.data.objects.new("far-one", data)
        bpy.context.scene.collection.objects.link(o)
        at = BACK.world(u[0] + 0.45 * (u[1] - u[0]), -0.55, z[0] - 0.52)
        o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(math.radians(-14), 4, "Z") @ Matrix.Diagonal((0.92, 0.03, 0.92, 1.0))
        far(o)
        ridge(-0.52, -0.1, 0.24, 8.0, 0.06)

    def build(time):
        room.build("now", where="bedroom", window="torn", sack=False, ends=True, pipe="gone", coping="gap")

        def lamps():
            green.overhead(13, (0, 0.6, 2.3), (4, 3))
            u, _, z = place("window")
            green.red_pane(BACK, (u[0] - 0.3, u[1] + 0.3), -0.6, (z[0] - 0.3, z[1] + 0.3), 0.3)
            outside(u, z)
            green.through(room, BACK, 1.9, 1.35, -0.3, 30, (1.1, 0.9), (1.7, 2.2, 0.3))
            # She stands in the door, and holds it up.
            green.candle(tuple(RIGHT.world(0.8, 0.5, 1.45)), 60)

        green.relight(lamps)

    return build, room.camera


# Hester's room


def household():
    room = green.use("household")
    import chamber
    import borrow
    from chamber import BACK, FLOOR, LEFT
    from furniture import chair
    from kit import cloth, place

    eye(borrow.LAYOUT, "ghers", "hers")

    def build(time, blind="down", ewer="stand", bed="asleep"):
        from kit import reset

        reset()
        chamber.walls()
        # There is no garden outside this one.
        chamber.yard = lambda: None
        chamber.window(blind == "up")
        import bpy

        chamber.wardrobe()
        chamber.washstand(ewer == "stand")
        chamber.sampler()
        chamber.door()
        chamber.fireplace(True)
        chamber.her_basket(False)
        chamber.rug()
        if bed == "asleep":
            chamber.bed()
        else:
            thrown_back()
        x, y, _ = place("chair")
        chair((sum(x) / 2, sum(y) / 2), room.BY_THE_BED, "dark", high=1.02)
        chamber.peg()
        room.the_bag()
        room.things.table("now")
        x, y, z = room.centre("candleLeft")
        room.things.candlestick((x, y), z[0], z[1], None)
        room.mantel()
        if ewer == "poured":
            # It has been set down where it was emptied.
            u = (chamber.GRATE[0] + chamber.GRATE[1]) / 2 - 0.44
            at = LEFT.world(u, 0.56, 0)
            chamber.the_ewer(FLOOR, (at.x, at.y, 0.0))

        def lamps():
            green.overhead(12, (0, 0.6, 2.3), (4, 3))
            u, _, z = place("window")
            if blind == "up":
                green.red_pane(BACK, (u[0] - 0.2, u[1] + 0.2), -0.45, (z[0] - 0.2, z[1] + 0.2), 0.3)
                green.through(room, BACK, 2.0, 1.45, -0.2, 44, (0.9, 1.0), (1.6, 2.5, 0.3))
            # Her fire, at home. It is the only thing here that is warm.
            from kit import lamp

            mid = (chamber.GRATE[0] + chamber.GRATE[1]) / 2
            for group, d, h, power, size in (("b", -0.03, 0.27, 26, (0.34, 0.16)), ("b2", 0.03, 0.42, 15, (0.26, 0.24))):
                at = LEFT.world(mid, d, h)
                lamp("her-fire", "AREA", at, power, (1.0, 0.36, 0.1), group, turn=room.facing(at, LEFT.world(mid, 2.0, 0.5)), shape="RECTANGLE", size=size[0], size_y=size[1])
            lamp("her-fire-round", "POINT", LEFT.world(mid, -0.06, 0.4), 3, (1.0, 0.34, 0.09), "b", 0.08)

        green.relight(lamps)

    def thrown_back():
        """She has got up, and the quilt lies as she threw it."""
        from kit import rough

        real = chamber.math.exp
        x, y, z = place("bed")
        grid = []
        for j in range(64):
            t = j / 63
            py = y[0] + (y[1] - 0.05 - y[0]) * t
            row = []
            for i in range(60):
                s = i / 59
                px = x[0] - 0.05 + (x[1] - x[0] + 0.1) * s
                edge = min(s, 1 - s) * (x[1] - x[0])
                fall = 0.34 * max(0, 1 - edge / 0.07) ** 2
                # A ridge from corner to corner, where it has been turned over.
                over = py - (0.05 + 0.62 * s)
                ridge = 0.13 * real(-((over / 0.1) ** 2)) + 0.05 * real(-(((over - 0.25) / 0.09) ** 2)) + 0.022 * max(0.0, math.sin(over * 30)) * (over > 0)
                row.append((px, py, 0.585 + ridge * min(1, edge / 0.15) - fall - 0.1 * max(0, t - 0.93) / 0.07 + 0.016 * rough((px * 4, py * 4, 1), 1.0)))
            grid.append(row)
        made = made_by(chamber.bed)
        import bpy

        for o in made:
            if o.name.split(".")[0] == "quilt":
                bpy.data.objects.remove(o)
        FLOOR.sheet("quilt", grid, chamber.patchwork(), 0.02)

    return build, room.camera


# The morning. This one is at home, and nothing in it is green.


def dawn():
    import importlib
    import sys

    for place_ in (str(ART / "study"), str(ART / "run")):
        if place_ in sys.path:
            sys.path.remove(place_)
        sys.path.insert(0, place_)
    importlib.import_module("borrow")
    room = importlib.import_module("room")
    import kit
    import shell
    import things
    import years
    from kit import LAYOUT, lamp, place, reset, stone
    from shell import BACK, LEFT, RIGHT

    eye(LAYOUT, "dawn", "room")
    doors = things.inner_door

    def build(time, door="shut", dog="dust", pendulum=True):
        import bpy

        reset()
        room.hall.walls("now", {"wall": "crack", "sideWindow": "dark"})
        shell.floor()
        shell.ceiling("now")
        room.windows(1)
        shell.cabinet("now", "empty")
        shell.garden_door("now", "boards2", "stop")
        shell.key_wall("now", "crack")
        made = made_by(lambda: doors("now"))
        passage(stone("wall"))
        if door == "closing":
            u, _, _ = place("innerDoor")
            leaf = [o for o in made if o.name.split(".")[0] in ("plank0", "plank1", "plank2", "plank3", "plank4", "ledge", "strap", "nail", "handle-plate", "handle")]
            green.turn_about(leaf, LEFT.world(u[1], 0.0, 0.0), math.radians(36))
        for name, frame in (("stop", RIGHT), ("innerStop", LEFT)):
            shell.stop(name, frame, stone("stop"))
        things.clock("now", "mark", pendulum)
        things.hearth("now")
        room.cold()
        things.shelf("now")
        things.mirror("now")
        things.mantel_things("now")
        things.table("now")
        burnt_down()
        things.armchair("now")
        things.carpet("now", "flat", False)
        years.ashes()
        years.country(1)
        years.winter()
        light()

    def burnt_down():
        """Both candles have burnt to the socket. Nobody has put them out."""
        whole = things.candlestick

        def stub(at, base, top, group=None):
            whole(at, base, None)
            x, y = at
            wax = kit.plain("cold-wax", (0.72, 0.62, 0.43), 0.5, 0, 0.1)
            z = base + 0.172
            things.FLOOR.lathe("stub", (x, y, z), [(0.02, -0.002), (0.021, 0.003), (0.015, 0.009), (0.0125, 0.015), (0.008, 0.013), (0.001, 0.011)], wax, 24)
            for turn, long in ((0.4, 0.05), (2.3, 0.032), (4.4, 0.066)):
                a, b = math.cos(turn), math.sin(turn)
                things.FLOOR.rod("run", (x + 0.024 * a, y + 0.024 * b, z + 0.004), (x + 0.027 * a, y + 0.027 * b, z - long), 0.0032, wax, 8)
            things.FLOOR.rod("wick", (x, y, z + 0.01), (x + 0.005, y, z + 0.018), 0.0011, kit.plain("wick", (0.01, 0.008, 0.006), 1.0), 6)

        things.candlestick = stub
        try:
            things.on_table("now")
        finally:
            things.candlestick = whole

    def passage(wall):
        """It is dark out there, and it has no window."""
        u, _, _ = place("innerDoor")
        LEFT.box("passage-floor", (u[0] - 0.7, u[1] + 0.7), (-1.6, -0.12), (-0.12, 0.0), wall, 0)
        LEFT.box("passage-end", (u[0] - 0.7, u[1] + 0.7), (-1.7, -1.6), (-0.1, 2.5), wall, 0)
        LEFT.box("passage-top", (u[0] - 0.7, u[1] + 0.7), (-1.7, -0.37), (2.4, 2.5), wall, 0)
        for a in (u[0] - 0.75, u[1] + 0.65):
            LEFT.box("passage-side", (a, a + 0.1), (-1.7, -0.37), (-0.1, 2.5), wall, 0)

    def light():
        """The sun is just rising. It comes in flat through the end window, over the table, and as far as the chair."""
        from mathutils import Vector

        room.world((0, 0, 0), 0.0)
        years.sky("still", (0.95, 0.55, 0.34), (0.22, 0.34, 0.6), 1.1)
        room.portals("still", (0.72, 0.82, 1.0), 1.7)
        years.sun("a", -1.5, 5.5, 10, (1.0, 0.62, 0.34))
        years.disc("a", -1.5, 2.6, 0.95, (1.0, 0.62, 0.3), 30)

    return build, room.camera


def front():
    import face

    return face.build, face.camera
