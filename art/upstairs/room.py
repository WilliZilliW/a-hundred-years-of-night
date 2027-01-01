"""Puts the rooms upstairs together for one set of facts. The facts are the same as `Sight` in the game.

`where` is the only place that is built: the bedroom, the wall outside its window, or the roof.
"""

import math
import random

import borrow
import bedroom  # First of all: it sets the layout that everything is measured by.
import ledge
import roof
import things
from bedroom import BACK, FLOOR, LEFT, RIGHT
from kit import Style, glow, lamp, place, plain, reset
from mathutils import Vector
from plants import crowns

study = borrow.study("room")
facing, world = study.facing, study.world


def camera(view):
    study.camera(view)
    import bpy

    spec = borrow.LAYOUT["cameras"][view]
    obj = bpy.context.scene.camera
    # The same as in `src/game/layout.ts`: it looks down by so many degrees.
    obj.rotation_euler[0] = math.radians(90 - spec.get("tilt", 0))


def build(time, where="bedroom", **facts):
    reset()
    see = {**borrow.LAYOUT["pictured"][time], **facts}
    if time == "later":
        Style.dust, Style.grey = 0.85, 0.72
    {"bedroom": bedroom.room, "ledge": ledge.outside, "roof": roof.roof}[where](time, see)
    LIGHT[where][time](see)


# How far the flame moves to each side.
LEAN = 0.028
FLAME = (1.0, 0.5, 0.17)
MOON = (0.5, 0.63, 0.95)


def bedroom_night(see):
    world((0.02, 0.03, 0.05), 0.0)
    u, d, z = place("candle")
    at = LEFT.world(sum(u) / 2, sum(d) / 2, 0)
    things.candlestick((at.x, at.y), 1.0, z[1], "a")
    for side, group in ((-LEAN, "a"), (LEAN, "a2")):
        lamp(f"candle-{group}", "POINT", (at.x + side, at.y, z[1] + 0.034), 170, FLAME, group, 0.012)
    lamp("night", "AREA", (0, 0.6, 2.3), 30, (0.42, 0.55, 0.8), "still", turn=(0, 0, 0), shape="RECTANGLE", size=4, size_y=3)
    if see["window"] in ("glass", "torn"):
        # What little there is out there, on the floor under the window.
        p = BACK.world(1.9, -0.36, 1.9)
        lamp("moon", "AREA", p, 9, MOON, "still", turn=facing(p, BACK.world(1.75, 1.7, 0)), shape="RECTANGLE", size=0.9, size_y=0.4)


SUN = (-0.74, -0.42, -0.5)


def noon_sun(power):
    sun = lamp("sun", "SUN", (0, 0, 5), power, (1.0, 0.9, 0.72), "a", turn=facing((0, 0, 0), SUN))
    sun.data.angle = 0.012


def bedroom_noon(see):
    world((0.55, 0.72, 1.0), 2.0)
    out_there()
    noon_sun(13)
    p = BACK.world(1.9, -0.42, 1.45)
    lamp("window", "AREA", p, 120, (0.75, 0.86, 1.0), "still", turn=facing(p, BACK.world(1.9, 2, 1.0)), shape="RECTANGLE", size=1.0, size_y=1.1)
    x0, x1, y0, y1 = bedroom.HOLE
    e = FLOOR.box("sky-above", (x0 - 1, x1 + 1), (y0 - 0.5, y1 + 2), (2.95, 2.96), glow("summer-sky", (0.55, 0.74, 1.0), 2.6), 0)
    e.lightgroup, e.visible_shadow = "still", False
    p = Vector(((x0 + x1) / 2, (y0 + y1) / 2, 2.84))
    lamp("hatch", "AREA", p, 75, (0.75, 0.86, 1.0), "still", turn=(0, 0, 0), shape="RECTANGLE", size=x1 - x0 - 0.05, size_y=y1 - y0 - 0.05)
    p = (-0.3, -1.7, 2.1)
    lamp("bounce", "AREA", p, 190, (1.0, 0.94, 0.84), "still", turn=facing(p, (0.2, 4.5, 0.9)), shape="RECTANGLE", size=5, size_y=1.8)
    p = RIGHT.world(0.8, -1.4, 1.9)
    lamp("stairs", "AREA", p, 12, (1.0, 0.95, 0.85), "still", turn=facing(p, RIGHT.world(0.8, -0.3, 0)), shape="RECTANGLE", size=0.6, size_y=0.6)


def out_there():
    """Gardens that are not gardens yet, as far as they can be seen through a window."""
    FLOOR.box("lawn", (-80, 80), (8, 130), (-4.6, -4.2), plain("grass", (0.11, 0.17, 0.045), 1.0, 0, 0.5), 0)
    hedge = plain("hedge", (0.05, 0.09, 0.028), 1.0, 0, 0.6)
    rng = random.Random(4)
    lumps = []
    for i in range(11):
        x = -26 + i * 5.1
        for _ in range(5):
            high = rng.uniform(1.2, 3.1)
            lumps.append(((x + rng.uniform(-3, 3), 66 + rng.uniform(-4, 4), -4.2 + high * 0.8), rng.uniform(1.6, 3.2), high))
    crowns("trees", lumps, hedge)
    e = FLOOR.box("day-sky", (-120, 120), (140, 140.2), (-10, 90), glow("summer-sky", (0.55, 0.74, 1.0), 2.6), 0)
    e.lightgroup, e.visible_shadow = "still", False


def bedroom_grey(see):
    world((0.8, 0.82, 0.82), 0.5)
    void = glow("void", (0.8, 0.83, 0.83), 0.66)
    BACK.box("void", (0.6, 3.2), (-1.3, -1.28), (0.0, 3.0), void, 0).lightgroup = "still"
    x0, x1, y0, y1 = bedroom.HOLE
    FLOOR.box("void-above", (x0 - 1, x1 + 1), (y0 - 0.5, y1 + 2), (2.95, 2.96), void, 0).lightgroup = "still"
    shut = see["window"] == "stems"
    p = BACK.world(1.9, -0.36, 1.45)
    if not shut:
        lamp("window", "AREA", p, 62, (0.93, 0.97, 1.0), "still", turn=facing(p, BACK.world(1.9, 2, 0.9)), shape="RECTANGLE", size=1.0, size_y=1.1)
    p = Vector(((x0 + x1) / 2, (y0 + y1) / 2, 2.84))
    lamp("hatch", "AREA", p, 70, (0.93, 0.97, 1.0), "still", turn=(0, 0, 0), shape="RECTANGLE", size=x1 - x0 - 0.05, size_y=y1 - y0 - 0.05)
    lamp("above", "AREA", (0, 1.9, 2.3), 78, (0.93, 0.97, 1.0), "still", shape="RECTANGLE", size=6, size_y=3.4)
    lamp("front", "AREA", (0, -2.2, 1.6), 46, (0.95, 0.97, 1.0), "still", turn=(math.radians(90), 0, 0), shape="RECTANGLE", size=5.5, size_y=2.0)
    p = RIGHT.world(0.8, -1.4, 1.9)
    lamp("stairs", "AREA", p, 9, (0.93, 0.97, 1.0), "still", turn=facing(p, RIGHT.world(0.8, -0.3, -0.6)), shape="RECTANGLE", size=0.6, size_y=0.6)


# Out of the window


def ledge_night(see):
    world((0.25, 0.34, 0.55), 0.16)
    moon = lamp("moon", "SUN", (0, 0, 9), 2.6, MOON, "still", turn=facing((0, 0, 0), (-0.52, -0.5, -0.62)))
    moon.data.angle = 0.05
    for side, group in ((-0.05, "a"), (0.05, "a2")):
        # The candle is behind him, and its light falls out past him.
        p = ledge.OUT.world(5.05 + side, 0.02, 1.45)
        lamp(f"room-{group}", "AREA", p, 75, FLAME, group, turn=facing(p, ledge.OUT.world(6.3, 2.6, -2.4)), shape="RECTANGLE", size=0.7, size_y=0.9)
        p = ledge.OUT.world(5.3 + side, 0.34, 1.35)
        lamp(f"edge-{group}", "POINT", p, 0.8, FLAME, group, 0.05)
        # The shape of the window, far down on the grass.
        p = ledge.OUT.world(5.0 + side, 0.1, 1.5)
        pool = lamp(f"pool-{group}", "SPOT", p, 900, FLAME, group, 0.12, turn=facing(p, (-2.1, 7.6, -4.2)))
        pool.data.spot_size, pool.data.spot_blend = math.radians(46), 0.75


def ledge_noon(see):
    world((0.55, 0.72, 1.0), 1.1)
    noon_sun(6.5)


def ledge_grey(see):
    world((0.8, 0.83, 0.83), 0.95)
    p = (-2.0, 9.5, 4.0)
    lamp("open", "AREA", p, 900, (0.93, 0.97, 1.0), "still", turn=facing(p, (-2.5, 5, -2)), shape="RECTANGLE", size=8, size_y=5)
    # Further off than he can throw a stone there is nothing.
    for x, y in (((-60, 30), (30, 30.1)), ((-34, -33.9), (4.6, 31))):
        e = FLOOR.box("void", x, y, (-9, 20), glow("void", (0.8, 0.83, 0.83), 0.62), 0)
        e.lightgroup = "still"


# The roof


def roof_night(see):
    world((0.25, 0.34, 0.55), 0.05)
    moon = lamp("moon", "SUN", (100, 0, 9), 0.75, MOON, "still", turn=facing((0, 0, 0), (0.5, -0.62, -0.5)))
    moon.data.angle = 0.06
    p = (100.6, -1.5, 4.2)
    lamp("sky-light", "AREA", p, 70, MOON, "still", turn=facing(p, (100.2, 4.0, 0.2)), shape="RECTANGLE", size=6, size_y=3)
    x, y, _ = place("lantern")
    for side, group in ((-0.018, "a"), (0.018, "a2")):
        lamp(f"lantern-{group}", "POINT", (sum(x) / 2 + side, sum(y) / 2, 0.16), 60, FLAME, group, 0.012)


def roof_noon(see):
    world((0.55, 0.72, 1.0), 1.25)
    noon_sun(7.5)
    p = (99.5, -2.5, 3.0)
    lamp("bounce", "AREA", p, 320, (1.0, 0.95, 0.88), "still", turn=facing(p, (100, 4.2, 0.6)), shape="RECTANGLE", size=6, size_y=3)


def roof_grey(see):
    world((0.8, 0.83, 0.83), 0.8)
    p = (100, 1.5, 6.5)
    lamp("above", "AREA", p, 500, (0.93, 0.97, 1.0), "still", turn=facing(p, (100, 3.2, 0)), shape="RECTANGLE", size=9, size_y=5)


LIGHT = {
    "bedroom": {"now": bedroom_night, "before": bedroom_noon, "later": bedroom_grey},
    "ledge": {"now": ledge_night, "before": ledge_noon, "later": ledge_grey},
    "roof": {"now": roof_night, "before": roof_noon, "later": roof_grey},
}
