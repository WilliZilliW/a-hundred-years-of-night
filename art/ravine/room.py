"""Puts one place of the ravine together for one set of facts. The facts are the same as `Sight` in the game.

`where` is the only place that is built, and it has the name of the view.
"""

import math

import stuff  # First of all: it sets the layout that everything is measured by.
import borrow
import hill
import outside
from hill import MIDDLE, NICHES, WALL, polar
from kit import lamp, place, reset
from stuff import hand_at

study = borrow.study("room")
facing, world = study.facing, study.world


def camera(view):
    study.camera(view)
    import bpy

    spec = borrow.LAYOUT["cameras"][view]
    obj = bpy.context.scene.camera
    # The same as in `src/game/layout.ts`: it looks down by so many degrees.
    obj.rotation_euler[0] = math.radians(90 - spec.get("tilt", 0))


def build(time, where, **facts):
    reset()
    see = {**borrow.LAYOUT["pictured"][time], **facts}
    {"edge": outside.edge, "mouth": outside.mouth, "passage": hill.passage, "behind": hill.behind, "pit": hill.pit, "narrow": hill.narrow, "above": hill.above}[where](see)
    LIGHT[where](see)


# How far the flame moves to each side.
LEAN = 0.028
FLAME = (1.0, 0.5, 0.17)
CLOUD = (0.72, 0.8, 0.9)


def in_his_hand(view, power=64, both=True, to=(-0.55, 4.0, 0.35), more=3.4):
    wick = hand_at(view)
    at = wick + __import__("mathutils").Vector((0, 0, 0.016))
    for side, group in ((-LEAN, "a"), (LEAN, "a2")) if both else ((0, "a"),):
        p = (at.x + side, at.y, at.z)
        lamp(f"hand-{group}", "POINT", p, power, FLAME, group, 0.013)
        # He holds it so that it shines ahead of him. The wall beside him would take all of it.
        ahead = lamp(f"ahead-{group}", "SPOT", (p[0], p[1] + 0.06, p[2]), power * more, FLAME, group, 0.05, turn=facing(p, (p[0] + to[0], p[1] + to[1], to[2])))
        ahead.data.spot_size, ahead.data.spot_blend = math.radians(78), 1.0


def edge_light(see):
    world((0.52, 0.6, 0.7), 1.25)
    # It is brighter low in the west, behind the house.
    sun = lamp("west", "SUN", (0, 0, 9), 1.9, (1.0, 0.92, 0.8), "still", turn=facing((0, 0, 0), (0.45, -0.72, -0.42)))
    sun.data.angle = 0.9
    top = lamp("cloud", "SUN", (0, 0, 9), 1.1, CLOUD, "still", turn=facing((0, 0, 0), (0.25, 0.5, -0.9)))
    top.data.angle = 1.4


def mouth_light(see):
    world((0.52, 0.6, 0.7), 0.34)
    p = (100.4, -3.4, 6.2)
    lamp("gap", "AREA", p, 330, CLOUD, "still", turn=facing(p, (100.0, -0.4, 0.8)), shape="RECTANGLE", size=3.2, size_y=2.2)
    in_his_hand("mouth")


def under_light(view, grey, niche=None, **hand):
    world((0.0, 0.0, 0.0), 0.0)
    x = borrow.LAYOUT["cameras"][view]["position"][0]
    p = (x, -1.9, 1.5)
    # What is left of the day, in here.
    lamp("day", "AREA", p, grey, (0.55, 0.68, 0.85), "still", turn=facing(p, (x, 4.5, 1.1)), shape="RECTANGLE", size=1.6, size_y=1.8)
    in_his_hand(view, **hand)
    if niche:
        n = place(niche)
        at = (sum(n[0]) / 2 + NICHE_OUT[niche], sum(n[1]) / 2, n[2][0] + 0.155 + 0.03)
        lamp("niche", "POINT", at, 30, FLAME, "b", 0.012)


# Where the candle stands in its niche, a little behind the face of the wall.
NICHE_OUT = {"niche": 0.09, "ledgeNiche": -0.03}


def round_light(cx, near=True):
    world((0.0, 0.0, 0.0), 0.0)
    (lx, _, lz), (rx, _, _) = place("nearLeft"), place("nearRight")
    if near:
        for spots, group in ((lx, "a2"), (rx, "fire")):
            lamp(f"near-{group}", "POINT", (sum(spots) / 2, 3.47, lz[0] + 0.14), 34, FLAME, group, 0.014)
    for side, group in ((1, "b"), (-1, "b2")):
        for a in NICHES:
            x, y = polar(cx, math.radians(side * a), WALL + 0.04)
            lamp(f"far-{group}", "POINT", (x, y, 1.43), 46, FLAME, group, 0.014)
    # All of them together, once the eyes have had time.
    dusk = lamp("dusk", "AREA", (cx, MIDDLE, 0.4), 420, (1.0, 0.72, 0.45), "still", turn=(math.pi, 0, 0), shape="DISK", size=12)
    low = lamp("dusk-low", "POINT", (cx, MIDDLE, 3.2), 190, (1.0, 0.72, 0.45), "still", 1.2)
    # They are fifteen small lights, and not one large one that could be seen in the wet rock.
    dusk.visible_glossy = low.visible_glossy = False


def pit_light(see):
    round_light(400.0)
    in_his_hand("pit", 64, False)


def above_light(see):
    round_light(600.0, False)
    x = 600.0
    for side, group in ((-1, "a2"), (1, "fire")):
        # Those beside him stand lower than he looks.
        lamp(f"near-{group}", "POINT", (x + side * 3, 3.6, 1.45), 34, FLAME, group, 0.014)
    in_his_hand("above", 64, False)


LIGHT = {
    "edge": edge_light,
    "mouth": mouth_light,
    "passage": lambda see: under_light("passage", 1.4, "niche"),
    "behind": lambda see: under_light("behind", 1.0),
    "pit": pit_light,
    "narrow": lambda see: under_light("narrow", 1.0, "ledgeNiche", to=(0.5, 4.2, 0.0), more=9),
    "above": above_light,
}
