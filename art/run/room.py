"""Puts the study together as it is after so many years. `age` is 1 to 5, and "end" for the evening that does not end.

The lights are not those of the other chapters: `still` is the night, `fire` the light of the sky by day, and the four others
are the sun on its way over the house, or the river of fire on its way from side to side.
"""

import math

import borrow  # First: it puts this folder before all others.
import kit

borrow.with_more(kit.LAYOUT)

import bpy
import shell
import things
import years
from hound import dog
from kit import HEIGHT, Frame, Style, glow, lamp, place, plain, reset, stone, wood
from mathutils import Vector
from shell import BACK, FLOOR, LEFT, RIGHT

hall = borrow.study("room")
camera, facing, world = hall.camera, hall.facing, hall.world

DUST = {1: 0.22, 2: 0.6, 3: 0.82, 4: 0.9, 5: 0.9, "end": 0.85}
GREY = {1: 0.04, 2: 0.2, 3: 0.4, 4: 0.5, 5: 0.5, "end": 0.35}


def build(time, age=1, **facts):
    reset()
    Style.dust, Style.grey = DUST[age], GREY[age]
    bare = age in (5, "end")
    evening_ = age == "end"
    see = {"wall": "crack" if age != 4 else "hollow", "sideWindow": "dark"}
    hall.walls("later" if age == 4 or bare else "now", see)
    shell.floor()
    shell.ceiling("now" if age in (1, 2) else "later")
    windows(age)
    doors(age)
    years.clock(age, facts.get("cones", "both"), facts.get("line", "none"), not evening_)
    things.hearth("now" if age in (1, 2) else "later")
    cold()
    if age in (1, 2, 3):
        things.shelf("now" if age < 3 else "later")
        things.mirror("now" if age < 3 else "later")
        things.table("now" if age < 3 else "later")
        top = place("table")[2][1]
        years.on_table(age, top)
        if age > 1:
            years.remove("cover", "leaf", "block", "word")
            x, y, _ = place("diary")
            years.clean_page((sum(x) / 2, sum(y) / 2), 0, top + 0.002)
        things.armchair("now" if age < 3 else "later")
        years.over_the_chair(age)
        things.carpet("now" if age < 3 else "later", "flat", False)
    if facts.get("mirror") == "wiped":
        years.wiped()
    if age in (1, 2):
        things.mantel_things("now")
        if age == 1 or facts.get("dog") != "dust":
            dog((-1.66, 3.2), (-2.6, 3.46), False)
        else:
            years.ashes()
    if age == 2:
        years.webs()
        years.drifts(2)
    if age == 3:
        years.over_the_old_door(3)
        years.drifts(3)
        years.ashes()
    if age == 4:
        years.over_the_old_door(4)
        things.mirror("later")
        years.shelf_on_its_knees()
        years.table_gives()
        years.what_is_left_of_the_chair()
        years.drifts(4)
        years.clean_page((0.06, 1.98), -14, years.depth(0.06, 1.98, 4) + 0.012)
        for name, (x, y), turn in (("a", (-0.9, 2.25), 0.4), ("b", (0.98, 2.35), 2.0)):
            lying_stick(x, y, turn)
    if age in (3, 4) or bare:
        years.the_wire(facts.get("wire") != "gone")
    if bare:
        years.remove("back", "right", "left")
        years.bare_hearth()
        years.drifts(5)
        x, y, _ = place("page")
        at = (sum(x) / 2, sum(y) / 2)
        years.clean_page(at, 9, years.depth(*at, 5) + 0.012)
    years.country(age)
    (evening if evening_ else days)(age)
    if facts.get("close"):
        # In front of the clock one's eyes get used to it.
        at = (-0.3, 2.5, 1.9)
        aim = BACK.world(0.6, 0.1, 1.3)
        if evening_:
            lamp("near", "AREA", at, 26, (1.0, 0.34, 0.16), "still", turn=facing(at, aim), shape="RECTANGLE", size=0.9, size_y=0.9)
        else:
            lamp("near", "AREA", at, 40, (0.94, 0.95, 1.0), "fire", turn=facing(at, aim), shape="RECTANGLE", size=0.9, size_y=0.9)
            lamp("near", "AREA", at, 5, (0.5, 0.64, 0.95), "still", turn=facing(at, aim), shape="RECTANGLE", size=0.9, size_y=0.9)


def cold():
    """The fire went out between two breaths."""
    dead = plain("coal", (0.02, 0.019, 0.018), 0.8)
    for o in bpy.data.objects:
        if o.name.split(".")[0] == "coal":
            o.lightgroup = ""
            o.data.materials.clear()
            o.data.materials.append(dead)


def lying_stick(x, y, turn):
    from mathutils import Matrix

    before = set(bpy.data.objects)
    things.candlestick((0, 0), 0, None)
    bpy.context.view_layer.update()
    move = Matrix.Translation((x, y, years.depth(x, y, 4) + 0.03)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(math.radians(96), 4, "Y")
    for o in set(bpy.data.objects) - before:
        o.matrix_world = move @ o.matrix_world


def windows(age):
    if age in (5, "end"):
        # The openings, and nothing in them.
        for frame, name, deep in ((BACK, "endWindow", 0.55), (RIGHT, "sideWindow", 0.38)):
            u, _, z = place(name)
            shell.reveal(frame, name, (*u, *z), stone("wall"), deep)
        u, _, z = place("endWindow")
        shell.courses(BACK, "under", (u[0] - 0.02, u[1] + 0.02), (0, z[0]), stone("wall"), (-0.3, -0.03), seed=21)
        return
    shell.end_window("now", 8.4, True)
    shell.side_window("now", "dark", True)
    if age >= 2:
        # The blind hung for a hundred years, and then it did not.
        years.remove("blind", "blind-rail", "cord", "acorn")


def doors(age):
    if age in (5, "end"):
        for name in ("gardenDoor", "innerDoor"):
            frame = RIGHT if name == "gardenDoor" else LEFT
            u, _, z = place(name)
            shell.reveal(frame, name, (*u, *z), stone("wall"), 0.36, sill=False)
        # There was a passage behind this one. Now there is what fell into it.
        u, _, _ = place("innerDoor")
        LEFT.box("fallen-in", (u[0] - 0.3, u[1] + 0.3), (-1.0, -0.5), (-0.1, 2.3), plain("dark", (0.01, 0.01, 0.01), 1.0), 0)
        shell.courses(LEFT, "choke", (u[0], u[1]), (0, 1.5), stone("wall"), (-0.7, -0.3), size=(0.4, 0.26), seed=31, jitter=0.05, joint=0.03)
        u, _, z = place("cabinet")
        shell.reveal(BACK, "niche", (*u, *z), stone("wall"), 0.4)
        shell.courses(BACK, "niche-back", u, z, stone("wall"), (-0.5, -0.4), seed=23)
        # Behind the joints it must be dark.
        BACK.box("niche-dark", (u[0] - 0.03, u[1] + 0.03), (-0.62, -0.51), (-0.1, z[1] + 0.3), plain("dark", (0.01, 0.01, 0.01), 1.0), 0)
        shell.key_wall("later", "hollow")
        return
    timed = "now" if age < 4 else "later"
    shell.cabinet(timed, "empty" if age < 4 else "bare")
    shell.garden_door(timed, "boards2" if age < 4 else "standing", "stop")
    shell.key_wall(timed, "crack" if age < 4 else "hollow")
    things.inner_door("now" if age < 4 else "later")
    for name, frame in (("stop", RIGHT), ("innerStop", LEFT)):
        shell.stop(name, frame, stone("stop"))


# Where the sun is in each of its four lights: to the right of the window, and above the ground, in degrees.
SUNS = {"a": (-4.4, 2.9), "a2": (-17, 27), "b": (17, 27), "b2": (4.2, 2.7)}
# And where the river of fire is, and how it leans.
RIVERS = {"a": (2.6, 0.06), "a2": (3.9, 0.02), "b": (5.3, -0.03), "b2": (6.6, -0.07)}
BEAMS = {"a": (-13, 15), "a2": (-4, 21), "b": (5, 28), "b2": (13, 35)}


def days(age):
    world((0, 0, 0), 0.0)
    years.sky("fire", *{1: ((0.66, 0.76, 0.9), (0.2, 0.36, 0.66), 1.3), 2: ((0.62, 0.7, 0.8), (0.18, 0.3, 0.52), 1.2), 3: ((0.5, 0.55, 0.6), (0.1, 0.17, 0.32), 1.1), 4: ((0.42, 0.42, 0.42), (0.05, 0.08, 0.17), 1.0), 5: ((0.4, 0.37, 0.34), (0.03, 0.04, 0.09), 1.0)}[age])
    portals("fire", (0.8, 0.88, 1.0) if age < 4 else (0.92, 0.92, 0.95), 1.0 if age < 5 else 0.85)
    for group in ("a", "a2", "b", "b2"):
        if age < 3:
            at = SUNS[group]
            low = at[1] < 10
            years.sun(group, *at, 9 if low else 11, (1.0, 0.74, 0.44) if low else (1.0, 0.9, 0.72))
            if low:
                years.disc(group, *at, 0.95, (1.0, 0.8, 0.5), 60)
        else:
            years.stream(group, *RIVERS[group], 0.42, 26)
            years.sun(group, *BEAMS[group], 8, (1.0, 0.8, 0.52), 7)
    # The night, and no more of it than one needs to see where the walls are.
    lamp("night", "AREA", (0, 0.4, 2.85), 20, (0.42, 0.55, 0.8), "still", turn=(0, 0, 0), shape="RECTANGLE", size=4, size_y=3)
    at = BACK.world(2.2, -0.45, 1.7)
    lamp("moon", "AREA", at, 9, (0.6, 0.72, 1.0), "still", turn=facing(at, BACK.world(2.2, 2.5, 0.6)), shape="RECTANGLE", size=1.4, size_y=1.3).visible_glossy = False
    if age < 3:
        years.stars(age)
    e = FLOOR.box("night-sky", (-500, 500), (880, 881), (-60, 420), years.shining("night-sky", (0.05, 0.075, 0.13), 0.5), 0)
    e.lightgroup, e.visible_shadow = "still", False


def portals(group, colour, strength):
    """What comes in from the sky at each window, and what the walls give back."""
    for name, frame, u, z, s, w in (("bay", BACK, 2.2, 1.65, (1.5, 1.5), 120), ("slit", RIGHT, 2.27, 1.5, (0.4, 0.55), 26)):
        at = frame.world(u, -0.42 if name == "bay" else -0.3, z)
        # None of these may be mirrored in the boards of the ceiling.
        lamp(name, "AREA", at, w * strength, colour, group, turn=facing(at, frame.world(u, 1, z - 0.15)), shape="RECTANGLE", size=s[0], size_y=s[1]).visible_glossy = False
    at = (-0.4, -1.7, 2.2)
    lamp("bounce", "AREA", at, 46 * strength, (1.0, 0.96, 0.9), group, turn=facing(at, (0.4, 4.5, 0.9)), shape="RECTANGLE", size=4.5, size_y=2)


def evening(age):
    """It stands on the edge of the world, and one can look straight at it."""
    world((0, 0, 0), 0.0)
    years.sky("still", (0.15, 0.024, 0.016), (0.006, 0.005, 0.011), 1.0, 22)
    years.disc("still", 0.9, 1.7, 3.3, (1.0, 0.1, 0.03), 0.85)
    years.sun("still", 0.9, 4.6, 3.2, (1.0, 0.13, 0.035), 7)
    at = BACK.world(2.2, -0.42, 1.65)
    lamp("bay", "AREA", at, 56, (1.0, 0.17, 0.055), "still", turn=facing(at, BACK.world(2.3, 2.5, 0.5)), shape="RECTANGLE", size=1.5, size_y=1.5)
    for name, frame, u, z, s, w in (("door", RIGHT, 0.8, 1.1, (0.95, 1.7), 34), ("slit", RIGHT, 2.27, 1.5, (0.4, 0.55), 12)):
        at = frame.world(u, -0.3, z)
        lamp(name, "AREA", at, w, (0.85, 0.24, 0.13), "still", turn=facing(at, frame.world(u, 1.5, z - 0.4)), shape="RECTANGLE", size=s[0], size_y=s[1])
    at = (-0.4, -1.7, 2.3)
    lamp("dark", "AREA", at, 30, (0.42, 0.3, 0.5), "still", turn=facing(at, (0.4, 4.5, 0.9)), shape="RECTANGLE", size=4.5, size_y=2)
