"""Those who live down here: Hester, whose face is never seen, and the old dog, who is made by `art/study/hound.py`."""

import math

import bpy
import furniture
import hester as her
import things
from hester import seated
from hound import dog
from kit import iron, place
from mathutils import Matrix, Vector
from shapes import poker
from tools import FLOOR, LEFT, RIGHT


def on_guard():
    """She has carried her chair to the back door. For once she sits with her face to the room, and nobody sees it."""
    x, y, _ = place("herChair")
    u, _, _ = place("backDoor")
    at = RIGHT.world(sum(u) / 2, 0.36, 0)
    turn = math.atan2(0.8, -0.6)
    before = set(bpy.data.objects)
    hester(-25)
    cx, cy = sum(x) / 2, sum(y) / 2
    gown, skin = bpy.data.materials["gown"], bpy.data.materials["skin"]
    for s in (-1, 1):
        FLOOR.rod("sleeve", (cx + s * 0.215, cy - 0.01, 0.84), (cx + s * 0.19, cy + 0.16, 0.66), 0.045, gown, 16)
        FLOOR.rod("sleeve", (cx + s * 0.19, cy + 0.15, 0.665), (cx + s * 0.13, cy + 0.28, 0.63), 0.036, gown, 16)
        FLOOR.cushion("hand", (cx + s * 0.105 - 0.034, cx + s * 0.105 + 0.034), (cy + 0.25, cy + 0.35), (0.6, 0.66), skin, puff=0.5)
    poker(FLOOR, (cx - 0.5, cy + 0.25, 0.6), (cx + 0.4, cy + 0.335, 0.655), iron())
    bpy.context.view_layer.update()
    move = Matrix.Translation((at[0], at[1], 0)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Translation((-cx, -cy, 0))
    for o in set(bpy.data.objects) - before:
        o.matrix_world = move @ o.matrix_world
    furniture.chair((at[0], at[1]), turn, "dark")
    dog((2.42, 4.42), (2.98, 3.53), False)


def hester(nod=-11):
    """She sits with her back to the room, as always."""
    x, y, _ = place("herChair")
    seated((sum(x) / 2 + 0.005, sum(y) / 2 - 0.02), nod)


# The second night. She has woken, and has come down with a candle and the poker.

# Where she stands, which way she looks, and where she holds the candle, seen from herself.
STAIRS = (LEFT.world(3.84, -0.16, 0.185), math.radians(-112), (-0.2, 0.33, 1.28))
BOLT = (RIGHT.world(0.74, 0.47, 0.0), math.atan2(-0.8, 0.6), (-0.24, 0.24, 1.2))


def her_candle(back):
    """The flame of it, for the lamps."""
    if back not in ("watched", "felt"):
        return None
    at, turn, (x, y, z) = STAIRS if back == "watched" else BOLT
    c, s = math.cos(turn), math.sin(turn)
    return (at[0] + x * c - y * s, at[1] + x * s + y * c, at[2] + z + 0.1)


def by_the_back_door(back):
    """He lies across the feet of whoever is standing there."""
    dog((3.02, 3.34), (2.62, 4.22), False)
    if back not in ("watched", "felt"):
        return
    at, turn, (x, y, z) = STAIRS if back == "watched" else BOLT
    before = set(bpy.data.objects)
    her.standing((0, 0), -24 if back == "watched" else -16)
    # A saucer with a stump of candle on it.
    FLOOR.lathe("saucer", (x, y, z - 0.012), [(0.03, 0), (0.046, 0.003), (0.064, 0.014), (0.062, 0.016), (0.044, 0.006), (0.001, 0.005)], her.plain("saucer", (0.5, 0.48, 0.43), 0.25, 0, 0.05), 36)
    wax = things.tallow("b", z + 0.1)
    FLOOR.lathe("stump", (x, y, z - 0.006), [(0.015, 0), (0.0145, 0.05), (0.0125, 0.1), (0.008, 0.106), (0.001, 0.102)], wax, 24)
    her.arm([(-0.19, 0.01, 1.3), (-0.26, 0.06, 1.07), (x - 0.01, y - 0.05, z - 0.045)])
    if back == "watched":
        her.arm([(0.19, 0.01, 1.3), (0.28, -0.05, 1.08), (0.27, 0.2, 1.02)])
        poker(FLOOR, (0.3, 0.52, 1.56), (0.262, 0.14, 0.92), iron())
    else:
        # She feels the bolts, one after the other, as far as they go.
        her.arm([(0.19, 0.01, 1.3), (0.27, 0.16, 1.16), (0.235, 0.36, 1.23)])
    her.turned(before, (0, 0, 0), turn, at)
    if back == "felt":
        poker(RIGHT, (0.2, 0.3, 0.012), (0.13, 0.02, 0.68), iron())
