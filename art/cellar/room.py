"""Puts the great cellar together for one set of facts. The facts are the same as `Sight` in the game.

There is one cellar for all three times. `candle` is where the light comes from: `step`, `lid` or `hand`.
"""

import math

import borrow
import rock  # First of all: it sets the layout that everything is measured by.
import stones
from kit import Style, lamp, place, reset
from mathutils import Vector

study = borrow.study("room")
facing, world = study.facing, study.world


def camera(view):
    # The same place at another moment, with the candle on the floor.
    study.camera("cellar" if view == "cellarlow" else view)


def build(time, candle="step", **facts):
    assert time == "now", "There is only one cellar."
    reset()
    Style.dust = 0.62
    see = {**borrow.LAYOUT["pictured"]["now"], **facts}
    x, y, _ = place("trapdoor")
    covered = see["lid"] == "dust"
    rock.floor(None if covered else (x[0] - 0.13, x[1] + 0.13, y[0] - 0.13, y[1] + 0.13))
    rock.walls()
    rock.carved_arch()
    rock.steps()
    rock.pillars()
    rock.vaults()
    rock.roof()
    if not covered:
        stones.curb()
        stones.lid(104 if see["lid"] == "open" else 0)
        if see["lid"] == "open":
            stones.shaft()
    if see["lid"] == "one":
        stones.on_lid(see["pair"], see["cut"])
    stones.by_wall(see["row"])
    light(candle)


# How far the flame moves to each side. It moves only when somebody breathes on it.
LEAN = 0.055


def light(where):
    world((0.02, 0.03, 0.05), 0.0)
    if where == "hand":
        # He holds it low and to the left, so that it rakes over what is cut in the stones.
        at, power = rock.RIGHT.world(0.0, 0.95, 0.62), 60
    else:
        name, base = {"step": ("stepCandle", rock.STEP["high"]), "lid": ("lidCandle", 0.0)}[where]
        at, power = stones.candle(name, base), {"step": 210, "lid": 46}[where]
        at.z += 0.034
        # A flame so near the floor would leave all the rest dark. A second light above it spreads it further.
        above = at + Vector((0.35, -0.2, 0.75) if where == "step" else (0, 0, 0.6))
        for side, group in ((-LEAN, "a"), (LEAN, "a2")):
            lamp(f"spread-{group}", "POINT", (above.x + 2 * side, above.y, above.z), {"step": 90, "lid": 62}[where], (1.0, 0.5, 0.17), group, 0.1)
    for side, group in ((-LEAN, "a"), (LEAN, "a2")):
        lamp(f"candle-{group}", "POINT", (at.x + side, at.y, at.z), power, (1.0, 0.5, 0.17), group, 0.012)
    # Just enough cold light to see that there is no end to it.
    at = (0.0, -1.0, 2.75)
    lamp("cold", "AREA", at, 40, (0.42, 0.55, 0.8), "still", turn=facing(at, (0.2, 5.5, 0.2)), shape="RECTANGLE", size=4.5, size_y=0.8)
    # A breath of it over the stones, which stand in the shadow of a pillar when the candle is on the step.
    at = rock.RIGHT.world(1.2, 1.5, 2.3)
    lamp("cold-wall", "AREA", at, 30, (0.42, 0.55, 0.8), "still", turn=facing(at, rock.RIGHT.world(1.2, 0.1, 0.1)), shape="RECTANGLE", size=1.8, size_y=0.5)
    # One under the crown of each vault, where it can not touch a rib.
    for i, j, power in ((0, 0, 22), (1, 0, 22), (0, 1, 34), (1, 1, 34), (2, 1, 34), (0, 2, 50), (1, 2, 50), (2, 2, 50)):
        p = rock.at(i + 0.5, j + 0.35)
        lamp("cold-far", "AREA", (p.x, p.y, 2.86), power, (0.42, 0.55, 0.8), "still", turn=(math.radians(-20), 0, 0), shape="RECTANGLE", size=1.5, size_y=0.8)
