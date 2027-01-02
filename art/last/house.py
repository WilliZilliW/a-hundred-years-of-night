"""The places of the last chapter: the old door and the lock of the cellar door from close by, the diary, and the ruin.

Each is made by the scripts of the room that it is in. `get` gives back a module like any other `room`.
"""

import importlib
import json
import math
import pathlib
import sys
import types

HERE = pathlib.Path(__file__).resolve().parent
ART = HERE.parent
MORE = json.loads((ART.parent / "src/game/last/layout.json").read_text())


def get(name):
    made = types.ModuleType("room")
    made.build, made.camera = {"olddoor": olddoor, "lock": lock, "book": book, "ruin": ruin}[name]()
    return made


def first(*folders):
    """These folders are looked through before all others, the last one first."""
    for place in map(str, folders):
        if place in sys.path:
            sys.path.remove(place)
        sys.path.insert(0, place)


def with_mine(layout, room):
    for part in ("cameras", "onWall", "onFloor"):
        layout.setdefault(part, {}).update(MORE[room][part])
    return layout


def camera_of(layout):
    def camera(view):
        import bpy

        spec = layout["cameras"][view]
        data = bpy.data.cameras.new(view)
        data.sensor_width, data.sensor_fit = 36, "HORIZONTAL"
        data.lens = spec["focal"] / 1920 * 36
        data.shift_y = (spec["horizon"] - 540) / 1920
        data.clip_start, data.clip_end = 0.03, 3000
        obj = bpy.data.objects.new(view, data)
        obj.location = spec["position"]
        x, y = spec["facing"]
        obj.rotation_euler = (math.radians(90 - spec.get("tilt", 0)), 0, math.atan2(-x, y))
        bpy.context.scene.collection.objects.link(obj)
        bpy.context.scene.camera = obj

    return camera


def made_by(make):
    import bpy

    before = set(bpy.data.objects)
    make()
    return set(bpy.data.objects) - before


def turn_about(things, pivot, angle):
    """Turns things round an upright line."""
    import bpy
    from mathutils import Matrix, Vector

    bpy.context.view_layer.update()
    p = Vector(pivot)
    move = Matrix.Translation(p) @ Matrix.Rotation(angle, 4, "Z") @ Matrix.Translation(-p)
    for o in things:
        o.matrix_world = move @ o.matrix_world


# The old door, from the middle of the study


def olddoor():
    first(ART / "study")
    sys.path.append(str(HERE))
    room = importlib.import_module("room")
    import guests
    import kit
    import things
    from kit import iron, lamp, place, plain
    from shell import LEFT

    with_mine(kit.LAYOUT, "study")
    doors = things.inner_door
    # How far it stands open, in degrees.
    WAYS = {"shut": 0, "ajar": 44, "open": 96}

    def build(time, props="two", door="shut", pendulum=True):
        def inner_door(t):
            u, _, _ = place("innerDoor")

            def whole():
                doors(t)
                # From here one sees that the iron goes all the way across, to hinges on the side of the clock.
                for y in (0.25, 1.73):
                    LEFT.box("strap", (u[0] + 0.6, u[1] + 0.03), (0.028, 0.0345), (y, y + 0.055), iron(), 0.002)
                    for k in (5, 6):
                        LEFT.lathe("nail", (u[0] + 0.06 + k * 0.125, 0.0345, y + 0.0275), [(0.012, 0), (0.011, 0.003), (0.004, 0.007)], iron(), 10, "y").scale.y = -1

            made = made_by(whole)
            leaf = [o for o in made if o.name.split(".")[0] in ("plank0", "plank1", "plank2", "plank3", "plank4", "ledge", "strap", "nail", "handle-plate", "handle")]
            if door != "shut":
                # It opens into the room.
                turn_about(leaf, LEFT.world(u[1], 0.02, 0.0), math.radians(WAYS[door]))
            # The passage. There is no light in it, and nothing that one could see by it.
            dark = plain("passage", (0.006, 0.006, 0.007), 1.0)
            LEFT.box("passage-floor", (u[0] - 0.7, u[1] + 0.7), (-2.6, -0.16), (-0.12, 0.0), dark, 0)
            LEFT.box("passage-end", (u[0] - 0.7, u[1] + 0.7), (-2.7, -2.6), (-0.1, 2.5), dark, 0)
            LEFT.box("passage-top", (u[0] - 0.7, u[1] + 0.7), (-2.7, -0.37), (2.4, 2.5), dark, 0)
            for a in (u[0] - 0.75, u[1] + 0.65):
                LEFT.box("passage-side", (a, a + 0.1), (-2.7, -0.37), (-0.1, 2.5), dark, 0)

        things.inner_door = inner_door
        room.build("now", door="taken0", floor="stop", wall="crack", cabinet="empty", sideWindow="dark", dog="dust", blind=0, dial="mark", pendulum=pendulum)
        import bpy

        # The mirror would show the lamp on the ceiling that is not there.
        bpy.data.objects["night"].visible_glossy = False
        standing, fallen = {"two": ((0, 1), ()), "one": ((1,), ()), "none": ((), ()), "slipped": ((1,), (0,)), "fallen": ((), (0, 1))}[props]
        for i in standing:
            guests.prop(guests.OLD[i])
        for i in fallen:
            guests.fallen(i)
        # The light of the two candles hardly gets here, and he has moved one of them for the sake of his hands.
        at = (-0.9, 1.5, 1.5)
        lamp("for-the-door", "AREA", at, 11, (1.0, 0.55, 0.22), "a", turn=room.facing(at, LEFT.world(3.8, 0.0, 0.8)), shape="DISK", size=0.3).visible_glossy = False

    return build, camera_of(kit.LAYOUT)


# The lock of the cellar door


def lock():
    first(ART / "study", ART / "kitchen")
    borrow = importlib.import_module("borrow")
    with_mine(borrow.LAYOUT, "kitchen")
    sys.path.append(str(HERE))
    room = importlib.import_module("room")
    import close

    def build(time, key="none"):
        room.build("now", wall="framed", door="barred", bolts="home", chair="empty", table="one", bell="hung")
        close.lock(key)

    return build, camera_of(borrow.LAYOUT)


# The diary, from straight above


def book():
    first(ART / "study")
    sys.path.append(str(HERE))
    # It is asked for by this name later, when `room` means something else.
    sys.modules["study_room"] = importlib.import_module("room")
    import kit

    with_mine(kit.LAYOUT, "book")
    import diary

    return diary.build, camera_of(kit.LAYOUT)


# Where there was a house


def ruin():
    first(ART / "study")
    sys.modules["study_room"] = importlib.import_module("room")
    import kit

    mine = with_mine(kit.LAYOUT, "ruin")
    # Rock and boulders are the ravine's, and that one brings its own measures with it.
    sys.path[1:1] = [str(ART / "ravine"), str(HERE)]
    import stuff  # noqa: F401

    kit.LAYOUT = mine
    import spur

    return spur.build, camera_of(mine)
