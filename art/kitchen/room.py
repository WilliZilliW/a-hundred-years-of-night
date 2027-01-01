"""Puts the kitchen together for one set of facts. The facts are the same as `Sight` in the game.

`inside` builds the buttery alone, because it is only ever seen by itself.
"""

import math

import borrow
import tools  # First of all: it sets the layout that every wall is measured by.

import buttery
import creatures
import fixtures
import furniture
import shell
from kit import HEIGHT, Style, glow, lamp, place, plain, plaster, reset, rough, stone, wood
from tools import BACK, BEHIND, FLOOR, LARDER, LEFT, RIGHT, limewash

study = borrow.study("room")
camera, facing, world, solid = study.camera, study.facing, study.world, study.solid


def build(time, **facts):
    reset()
    inside = facts.pop("inside", False)
    see = {**borrow.LAYOUT["pictured"][time], **facts}
    if time == "later":
        Style.dust, Style.grey = 0.85, 0.72
    if inside:
        buttery.buttery(time, see, LARDER)
        (larder_noon if time == "before" else larder_grey)()
        return
    walls(time)
    shell.floor()
    shell.ceiling(time)
    fixtures.hearth(time)
    fixtures.white_wall(time, see["wall"])
    fixtures.pencils(time, see.get("pencil", True))
    fixtures.studded(time, drawn(see))
    if see.get("back") == "open":
        fixtures.standing_open()
    fixtures.over_the_door(time, see["bell"])
    fixtures.cellar_door(time)
    fixtures.steps(time)
    fixtures.high_window(time)
    fixtures.dresser(time, see.get("plate"))
    furniture.table(time, see.get("table") == "two")
    if see.get("point"):
        furniture.point_and_mallet()
    if see.get("basin", "none") != "none":
        furniture.basin(see["basin"])
    furniture.hanging(time)
    furniture.litter(time)
    if time == "now":
        now(see)
        night(creatures.her_candle(see.get("back")))
    elif time == "before":
        fixtures.buttery_door(time, None)
        buttery.buttery(time, see, BEHIND, 1.8)
        furniture.brazier()
        fixtures.old_window(see["window"] == "leaded")
        noon()
    else:
        fixtures.buttery_door(time, see["door"])
        buttery.buttery(time, see, BEHIND, 1.8)
        furniture.her_chair(time, 2 if see["chair"] == "two" else 1)
        if see["back"] == "guarded":
            furniture.where_she_sat()
        grey()


def drawn(see):
    """Which bolts of the back door are drawn. The middle one sticks, and has been home since the autumn."""
    back = see.get("back")
    if back in ("ajar", "in"):
        return fixtures.BOLTS
    return fixtures.MIDDLE if back == "outer" else fixtures.OUTER if see.get("bolts") == "drawn" or back == "open" else ()


def now(see):
    door = see["door"]
    fixtures.buttery_door("now", door)
    if see.get("back") == "ajar":
        fixtures.ajar()
        furniture.bag((1.02, 1.46), 0.17)
    else:
        furniture.bag()
    furniture.coats()
    furniture.second_chair()
    if see["chair"] != "guard":
        furniture.her_chair("now")
    if see["chair"] == "guard":
        creatures.on_guard()
    elif see["chair"] == "hester":
        creatures.hester()
        creatures.dog((-0.42, 4.78), (-1.48, 4.98), False)
    elif see["chair"] != "bare":
        furniture.on_her_chair()
    if "back" in see:
        creatures.by_the_back_door(see["back"])
    if door in ("shut", "seated"):
        x, y, _ = place("dog")
        creatures.dog((x[0] + 0.02, y[1] + 0.02), (x[1] - 0.06, y[0] + 0.2))


def walls(time):
    mat = limewash("old") if time == "now" else plaster(time)
    door, hearth, back, high, steps, cellar = [fixtures.O[n] for n in ("butteryDoor", "hearth", "backDoor", "highWindow", "steps", "cellarDoor")]
    fire = (hearth[0], hearth[1], 0.0, hearth[3] + 0.21)
    floor = lambda o: (o[0], o[1], 0.0, o[3])
    gone = lambda seed: None
    if time == "later":

        def gone(seed):
            return lambda u, z: rough((u * 0.9, z * 0.9, seed), 1.0) + 0.35 * rough((u * 4, z * 4, seed), 1.0) - bare(seed, u, z) > 0.34

        def bare(seed, u, z):
            # Not where she wrote.
            return 2.0 if (seed == 3 and 3.3 < u and 0.5 < z < 2.2) or (seed == 8 and u < 0.2) else 0.0

    spans = ((BACK, "back", [floor(door), fire], 5.1, 3), (RIGHT, "right", [floor(back), high], 4.7, 8), (LEFT, "left", [floor(steps), floor(cellar)], 4.7, 14))
    joints = plain("joints", (0.3, 0.27, 0.22) if time == "before" else (0.055, 0.052, 0.046), 1.0)
    wide = lambda o, s: (o[0] - s, o[1] + s, o[2] - s if o[2] > 0 else -0.2, o[3] + s)
    for frame, name, holes, long, seed in spans:
        shell.wall(frame, name, holes, mat, (-0.1, long), gone=gone(seed))
        if time == "later":
            shell.courses(frame, "old", (-0.1, long), (0, HEIGHT), stone("wall"), (-0.25, -0.022), holes=[wide(o, 0.03) for o in holes], seed=seed)
        solid(frame, joints, [wide(o, 0.05) for o in holes])
    if time != "before":
        timber = wood("dark" if time == "now" else "rotten", "x")
        for frame, pieces in ((BACK, ((0.0, 0.18), (3.41, 5.0))), (RIGHT, ((0.0, 0.12), (1.33, 1.88), (3.22, 4.6))), (LEFT, ((0.0, 1.98), (3.1, 3.3), (4.42, 4.6)))):
            for a, b in pieces:
                frame.box("skirting", (a, b), (-0.01, 0.02), (0, 0.13), timber, 0.007)
    for x in (-5.4, 5.4):
        FLOOR.box("near-wall", (x - 0.1, x + 0.1), (-2.7, 2.2), (0, HEIGHT), mat, 0)
    FLOOR.box("behind", (-5.5, 5.5), (-2.8, -2.6), (0, HEIGHT), mat, 0)


# Light


def night(hers=None):
    """`hers`: where Hester holds a candle of her own. Then the second one on the table is out."""
    world((0.02, 0.03, 0.05), 0.0)
    for name, group, power in (("candleA", "a", 105), ("candleB", "b", 95)):
        x, y, z = place(name)
        flame = (sum(x) / 2, sum(y) / 2, z[1])
        if hers and group == "b":
            flame, power = hers, 60
        for lean, suffix in ((-0.028, ""), (0.028, "2")):
            at = (flame[0] + lean, flame[1], flame[2] + 0.034)
            lamp(f"{name}-{group}{suffix}", "POINT", at, power, (1.0, 0.5, 0.17), group + suffix, 0.012)
    # The fire: low and wide in the hearth, with a little of it higher up. That one hangs before the kettle, or half of
    # the kettle would be lit and half of it not.
    for u, d, z, power, size in ((2.4, -0.16, 0.36, 210, (0.62, 0.3)), (2.4, 0.02, 0.62, 120, (0.4, 0.4))):
        at = BACK.world(u, d, z)
        lamp("fire", "AREA", at, power, (1.0, 0.34, 0.085), "fire", turn=facing(at, BACK.world(u, 2.2, 0.55)), shape="RECTANGLE", size=size[0], size_y=size[1])
    at = BACK.world(2.4, -0.3, 0.52)
    lamp("fire-round", "POINT", at, 34, (1.0, 0.32, 0.075), "fire", 0.12)
    lamp("night", "AREA", (0, 0.4, 2.7), 24, (0.42, 0.55, 0.8), "still", turn=(0, 0, 0), shape="RECTANGLE", size=4, size_y=3)


# In through the high window, and over the table where the men have left their dinner.
SUN = (-3.7, -1.7, -1.44)


def noon():
    world((0.55, 0.72, 1.0), 2.0)
    outside()
    sun = lamp("sun", "SUN", (0, 0, 5), 15, (1.0, 0.9, 0.72), "a", turn=facing((0, 0, 0), SUN))
    sun.data.angle = 0.012
    at = RIGHT.world(2.35, -0.3, 2.24)
    lamp("high", "AREA", at, 150, (0.75, 0.86, 1.0), "still", turn=facing(at, RIGHT.world(2.35, 2, 1.0)), shape="RECTANGLE", size=0.65, size_y=0.42)
    at = BEHIND.world(1.2, -0.05, 1.68)
    lamp("larder", "AREA", at, 34, (0.8, 0.9, 1.0), "still", turn=facing(at, BEHIND.world(1.0, 1.5, 0.9)), shape="RECTANGLE", size=0.85, size_y=0.5)
    # What comes down the steps, and what the walls give back.
    at = LEFT.world(3.85, -0.5, 2.3)
    lamp("stairs", "AREA", at, 60, (1.0, 0.95, 0.85), "still", turn=facing(at, LEFT.world(3.85, 1.5, 0.3)), shape="RECTANGLE", size=0.7, size_y=0.6)
    at = (-0.4, -1.9, 2.4)
    lamp("bounce", "AREA", at, 260, (1.0, 0.94, 0.84), "still", turn=facing(at, (0.4, 5.0, 0.9)), shape="RECTANGLE", size=5.5, size_y=2)


def outside():
    grass = plain("grass", (0.09, 0.14, 0.035), 1.0, 0, 0.5)
    FLOOR.box("lawn", (-30, 130), (12.0, 70), (-0.35, -0.12), grass, 0)
    e = FLOOR.box("day-sky", (-40, 140), (60, 60.2), (-1, 50), glow("summer-sky", (0.55, 0.74, 1.0), 2.6), 0)
    e.lightgroup, e.visible_shadow = "still", False


def grey():
    world((0.8, 0.82, 0.82), 0.5)
    void = glow("void", (0.8, 0.83, 0.83), 0.62)
    RIGHT.box("void", (1.6, 3.1), (-0.52, -0.5), (1.7, 2.8), void, 0).lightgroup = "still"
    BEHIND.box("void", (0.3, 2.1), (-0.6, -0.58), (1.0, 2.4), void, 0).lightgroup = "still"
    lamp("above", "AREA", (0, 2.6, 2.5), 190, (0.93, 0.97, 1.0), "still", shape="RECTANGLE", size=6.5, size_y=5)
    lamp("front", "AREA", (0, -2.2, 1.7), 50, (0.95, 0.97, 1.0), "still", turn=(math.radians(90), 0, 0), shape="RECTANGLE", size=6, size_y=2.4)
    at = RIGHT.world(2.35, -0.3, 2.24)
    lamp("high", "AREA", at, 70, (0.93, 0.97, 1.0), "still", turn=facing(at, RIGHT.world(2.35, 2, 1.0)), shape="RECTANGLE", size=0.65, size_y=0.42)
    at = BEHIND.world(1.2, -0.05, 1.68)
    lamp("larder", "AREA", at, 30, (0.93, 0.97, 1.0), "still", turn=facing(at, BEHIND.world(1.0, 1.5, 0.9)), shape="RECTANGLE", size=0.85, size_y=0.5)


def larder_noon():
    world((0.55, 0.72, 1.0), 1.6)
    garden = plain("grass", (0.09, 0.14, 0.035), 1.0, 0, 0.5)
    FLOOR.box("lawn", (60, 140), (3.6, 60), (0.55, 0.7), garden, 0)
    hedge = plain("hedge", (0.05, 0.085, 0.028), 1.0, 0, 0.6)
    for i in range(9):
        FLOOR.cushion("bush", (88 + i * 2.6, 91.4 + i * 2.6), (18 + 1.5 * math.sin(i * 2.1), 21), (0.5, 2.6 + 0.8 * abs(math.sin(i * 1.7))), hedge, puff=0.4, lumps=1.2)
    thorn()
    e = FLOOR.box("day-sky", (20, 180), (60, 60.2), (-1, 50), glow("summer-sky", (0.55, 0.74, 1.0), 2.6), 0)
    e.lightgroup, e.visible_shadow = "still", False
    sun = lamp("sun", "SUN", (100, 0, 5), 17, (1.0, 0.9, 0.72), "a", turn=facing((0, 0, 0), (-0.3, -1.0, -1.22)))
    sun.data.angle = 0.01
    at = LARDER.world(1.2, -0.02, 1.68)
    lamp("sky", "AREA", at, 34, (0.78, 0.88, 1.0), "still", turn=facing(at, LARDER.world(1.2, 1.4, 1.0)), shape="RECTANGLE", size=0.86, size_y=0.52)
    at = LARDER.world(1.2, 1.7, 1.9)
    lamp("bounce", "AREA", at, 9, (1.0, 0.94, 0.84), "still", turn=facing(at, LARDER.world(1.2, 0, 1.1)), shape="RECTANGLE", size=2.0, size_y=1.2)


def thorn():
    """A thorn no higher than his knee."""
    import random

    rng = random.Random(77)
    bark, leaf = plain("bark", (0.09, 0.06, 0.035), 1.0), plain("young-leaf", (0.12, 0.2, 0.05), 0.8, 0, 0.4)
    x, y, z = 100.62, 5.6, 0.7
    for _ in range(26):
        a, r, h = rng.uniform(0, math.tau), rng.uniform(0.05, 0.28), rng.uniform(0.35, 1.0)
        b = (x + r * math.cos(a), y + r * math.sin(a), z + h)
        FLOOR.rod("thorn", (x, y, z + rng.uniform(0, 0.3)), b, 0.007, bark, 6)
        for _ in range(14):
            q = [b[i] + rng.uniform(-0.09, 0.09) for i in range(3)]
            FLOOR.box("thorn-leaf", (q[0] - 0.02, q[0] + 0.02), (q[1] - 0.015, q[1] + 0.015), (q[2], q[2] + 0.004), leaf, 0, turn=(rng.uniform(-1, 1), "X", tuple(q)), seed=rng.random())


def larder_grey():
    world((0.8, 0.82, 0.82), 0.5)
    LARDER.box("void", (-0.4, 2.8), (-0.62, -0.6), (0.8, 2.6), glow("void", (0.8, 0.83, 0.83), 0.75), 0).lightgroup = "still"
    at = LARDER.world(1.2, -0.02, 1.68)
    lamp("sky", "AREA", at, 34, (0.93, 0.97, 1.0), "still", turn=facing(at, LARDER.world(1.2, 1.4, 1.0)), shape="RECTANGLE", size=0.86, size_y=0.52)
    lamp("above", "AREA", (100.2, 1.6, 2.6), 34, (0.93, 0.97, 1.0), "still", shape="RECTANGLE", size=2.0, size_y=1.6)
    at = LARDER.world(1.2, 1.7, 1.8)
    lamp("front", "AREA", at, 11, (0.95, 0.97, 1.0), "still", turn=facing(at, LARDER.world(1.2, 0, 1.2)), shape="RECTANGLE", size=2.0, size_y=1.2)


assert math.dist(BACK.matrix.translation[:2], borrow.LAYOUT["walls"]["back"]["origin"]) < 1e-4, "measured by the wrong layout"
