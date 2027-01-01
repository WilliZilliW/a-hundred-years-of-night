"""Puts Hester's room together for one set of facts. The facts are the same as `Sight` in the game."""

import math

import borrow
import chamber  # First of the makers: it sets the layout that every wall is measured by.

import bpy
import hester
import things
from furniture import chair
from kit import lamp, place, reset
from mathutils import Matrix
from shapes import poker

study = borrow.study("room")
facing, world = study.facing, study.world
BACK, RIGHT, LEFT, FLOOR = chamber.BACK, chamber.RIGHT, chamber.LEFT, chamber.FLOOR
LAYOUT = borrow.LAYOUT

# Which way she looks: 0 is away from the bed.
BY_THE_BED, BY_THE_DOOR, AT_THE_TABLE = math.radians(-118), math.radians(118), math.radians(180)


def camera(view):
    study.camera(view)
    spec = LAYOUT["cameras"][view]
    # The same as in `src/game/layout.ts`: it looks down by so many degrees.
    bpy.context.scene.camera.rotation_euler[0] = math.radians(90 - spec.get("tilt", 0))


def build(time, two=False, **facts):
    """`two`: seen from above her table, where both candles are lit and the one on the mantelpiece is out of sight."""
    reset()
    see = {**LAYOUT["pictured"][time], **facts}
    scene = see["scene"]
    chamber.walls()
    chamber.window(scene == "window")
    chamber.wardrobe()
    chamber.washstand(see["ewer"] is True and scene in ("sewing", "window", "asleep"))
    chamber.sampler()
    chamber.door()
    chamber.fireplace(scene != "alone")
    chamber.her_basket(scene != "asleep")
    chamber.rug()
    chamber.bed()
    table(scene, see["cup"])
    mantel()
    {"sewing": sewing, "window": at_window, "alone": alone, "asleep": asleep, "asking": asking}[scene]()
    night(scene, two)


def centre(name):
    x, y, z = place(name)
    return sum(x) / 2, sum(y) / 2, z


def her_book(x, y, top, turn=0.0):
    """The same hand all the way through, and a red thread to keep the place."""
    before = set(bpy.data.objects)
    LAYOUT["onFloor"]["diary"] = {"x": [-0.17, 0.17], "y": [-0.12, 0.12], "z": [0, 0.03]}
    things.diary(0.0)
    thread = chamber.plain("red-ribbon", (0.3, 0.02, 0.02), 0.6)
    for a, b in (((0.004, 0.125, 0.012), (0.01, -0.13, 0.014)), ((0.01, -0.13, 0.014), (0.03, -0.17, 0.003))):
        FLOOR.beam("ribbon", a, b, 0.005, 0.0012, thread, 0)
    hester.turned(before, (0, 0, 0), turn, (x, y, top))


def table(scene, cup):
    things.table("now")
    top = place("table")[2][1]
    for name, group in (("candleLeft", "a"), ("candleRight", None)):
        if name == "candleRight" and scene != "asking":
            continue
        x, y, z = centre(name)
        things.candlestick((x, y), z[0], z[1], group)
    chamber.glass()
    x, y, _ = centre("book")
    if scene in ("asleep", "asking"):
        her_book(x, y, top)
    if scene == "asking":
        chamber.cup(cup == "over")
        chamber.waistcoat()


def mantel():
    u, d, z = place("mantelCandle")
    x, y, _ = LEFT.world(sum(u) / 2, sum(d) / 2, 0)
    things.candlestick((x, y), z[0], z[1], "b")


def seat(name, turn, kind="dark", high=1.02):
    x, y, _ = centre(name)
    chair((x, y), turn, kind, high=high)
    return x, y


def sit(before, name, turn):
    """She is made in the middle of the floor, and put where she belongs. Her chair is made there."""
    x, y, _ = centre(name)
    hester.turned(before, (0, 0, 0), turn, (x, y, 0))
    seat(name, turn)


def sewing():
    """She sits by the bed, as she has every night since the Tuesday."""
    before = set(bpy.data.objects)
    hester.seated((0, 0), -27)
    chamber.sewing()
    for s in (-1, 1):
        hester.arm([(s * 0.212, -0.01, 0.86), (s * 0.205, 0.12, 0.67), (s * 0.085, 0.3, 0.7)])
    # The needle, and the thread that has come to the end of itself.
    FLOOR.rod("thread", (0.06, 0.3, 0.73), (0.02, 0.36, 0.665), 0.0012, chamber.plain("white-thread", (0.7, 0.68, 0.6), 0.6), 6)
    sit(before, "chair", BY_THE_BED)
    chamber.peg()
    the_bag()


def the_bag():
    from furniture import bag

    bag()


def at_window():
    """Her back. She has the cord in her hand, and has just seen something out of the corner of her eye."""
    seat("chair", BY_THE_BED)
    before = set(bpy.data.objects)
    chamber.dropped_sewing()
    x, y, _ = centre("chair")
    hester.turned(before, (0, 0, 0), BY_THE_BED, (x, y, 0))
    before = set(bpy.data.objects)
    hester.standing((0, 0), -6)
    hester.arm([(0.19, 0.01, 1.3), (0.28, 0.12, 1.16), (0.24, 0.3, 1.42)])
    hester.arm([(-0.19, 0.01, 1.3), (-0.25, 0.05, 1.05), (-0.2, 0.2, 0.96)])
    x, y, _ = centre("atWindow")
    hester.turned(before, (0, 0, 0), 0, (x, y, 0))
    chamber.peg()
    the_bag()


def alone():
    """She has gone down for wood. What she was writing in lies on the seat, and it is still warm."""
    x, y = seat("chair", BY_THE_BED)
    wool = hester.shawl_wool()
    FLOOR.cushion("her-shawl", (x - 0.2, x + 0.2), (y - 0.1, y + 0.17), (0.49, 0.63), wool, puff=0.4, lumps=0.12)
    before = set(bpy.data.objects)
    her_book(0, 0, 0)
    # It leans on her shawl, turned to the bed, as if somebody were meant to read it.
    bpy.context.view_layer.update()
    lean = Matrix.Translation((x + 0.02, y - 0.05, 0.615)) @ Matrix.Rotation(math.radians(4), 4, "Z") @ Matrix.Rotation(math.radians(48), 4, "X")
    for o in set(bpy.data.objects) - before:
        o.matrix_world = lean @ o.matrix_world
    chamber.peg()
    the_bag()


def asleep():
    """The second night: in front of the door, with her coat over her knees. Only for a moment, to rest her eyes."""
    before = set(bpy.data.objects)
    hester.seated((0, 0), -36)
    chamber.coat_over_knees()
    for s in (-1, 1):
        hester.arm([(s * 0.212, -0.01, 0.86), (s * 0.215, 0.1, 0.68), (s * 0.1, 0.25, 0.64)])
    sit(before, "farChair", BY_THE_DOOR)
    poker(RIGHT, (1.62, 0.06, 0.02), (1.58, 0.012, 0.72), chamber.iron())


def asking():
    """The third night. She has put on her good collar, and sits across from it."""
    before = set(bpy.data.objects)
    hester.seated((0, 0), -33)
    hands()
    sit(before, "acrossTable", AT_THE_TABLE)
    chamber.peg()
    the_bag()


def hands():
    """Folded, on the edge of the table. They have scrubbed every floor in this house."""
    _, y, z = centre("hands")
    reach = centre("acrossTable")[1] - y
    low = z[0] + 0.022
    for s in (-1, 1):
        hester.arm([(s * 0.212, -0.01, 0.9), (s * 0.235, 0.15, 0.735), (s * 0.055, reach - 0.045, low + 0.012)], hand=(0.001, 0.001, 0.001), r=0.046)
    chamber.folded_hands((0, reach, low))


# Light. He lies in the dark, and she has the candle.

WARM, LEAN = (1.0, 0.5, 0.17), 0.028


def candle(name, at, group, power):
    for lean, suffix in ((-LEAN, ""), (LEAN, "2")):
        lamp(f"{name}-{group}{suffix}", "POINT", (at[0] + lean, at[1], at[2] + 0.034), power, WARM, group + suffix, 0.012)


def night(scene, two):
    world((0.02, 0.03, 0.05), 0.0)
    x, y, z = centre("candleLeft")
    candle("table", (x, y, z[1]), "a", 21 if two else 62)
    if two:
        x, y, z = centre("candleRight")
        candle("table", (x, y, z[1]), "b", 21)
    else:
        u, d, z = place("mantelCandle")
        x, y, _ = LEFT.world(sum(u) / 2, sum(d) / 2, 0)
        candle("mantel", (x, y, z[1]), "b", 52)
    mid = (chamber.GRATE[0] + chamber.GRATE[1]) / 2
    for d, h, power, size in ((-0.03, 0.27, 62, (0.34, 0.16)), (0.03, 0.42, 30, (0.26, 0.24))):
        at = LEFT.world(mid, d, h)
        lamp("fire", "AREA", at, power, (1.0, 0.34, 0.085), "fire", turn=facing(at, LEFT.world(mid, 2.0, 0.5)), shape="RECTANGLE", size=size[0], size_y=size[1])
    at = LEFT.world(mid, -0.06, 0.4)
    lamp("fire-round", "POINT", at, 9, (1.0, 0.32, 0.075), "fire", 0.08)
    lamp("night", "AREA", (0, 0.6, 2.3), 15, (0.42, 0.55, 0.8), "still", turn=(0, 0, 0), shape="RECTANGLE", size=4, size_y=3)
    if scene == "window":
        # What is out there comes in, a little.
        at = BACK.world(2.0, -0.45, 1.5)
        lamp("yard", "AREA", at, 7, (1.0, 0.55, 0.2), "still", turn=facing(at, BACK.world(2.0, 2.0, 0.6)), shape="RECTANGLE", size=0.9, size_y=1.0)

