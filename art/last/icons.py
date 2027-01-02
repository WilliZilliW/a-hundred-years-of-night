"""The pictures of what is carried on the 21st: a knitting needle, a prop, a blank leaf, and a key in a twist of paper.

blender -b --factory-startup --python art/last/icons.py -- <folder> [name ...]
"""

import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import lend  # noqa: F401  The folders of the study and of this chapter.
from kit import Nodes, material, plain, wood
from mathutils import Vector
from shell import FLOOR, iron, shoes


def needle():
    """Steel, with a knob of black wood. There is still a thread of the sleeve on it."""
    # There is nothing here that it could mirror, so it is less of a metal than in the lock.
    steel, knob = plain("needle", (0.44, 0.43, 0.41), 0.3, 0.3, 0.1), plain("needle-knob", (0.025, 0.018, 0.012), 0.3, 0, 0.1)
    foot, head = Vector((-0.082, -0.07, 0.006)), Vector((0.07, 0.064, 0.012))
    way = (head - foot).normalized()
    FLOOR.rod("needle", tuple(foot), tuple(head), 0.0024, steel, 20)
    for k in range(8):
        FLOOR.rod("needle-point", tuple(foot - way * 0.0017 * (k - 0.2)), tuple(foot - way * 0.0017 * (k + 1)), 0.0024 - 0.00026 * (k + 1), steel, 20)
    at = head + way * 0.004
    FLOOR.lathe("needle-knob", (at.x, at.y, at.z - 0.007), [(0.0006, 0), (0.005, 0.0015), (0.0072, 0.007), (0.005, 0.0125), (0.0006, 0.014)], knob, 28)
    wool = plain("grey-wool", (0.21, 0.2, 0.185), 1.0, 0, 0.3)
    points = []
    for i in range(70):
        t = i / 69
        if t < 0.42:
            # Three times round the steel, and then it hangs down.
            a = t / 0.42 * math.tau * 3.2
            on = foot.lerp(head, 0.5 + 0.06 * t)
            side = Vector((way.y, -way.x, 0))
            points.append(tuple(on + side * math.cos(a) * 0.0042 + Vector((0, 0, 1)) * math.sin(a) * 0.0042))
        else:
            k = (t - 0.42) / 0.58
            x, y, _ = points[28] if len(points) > 28 else points[-1]
            points.append((x + 0.004 + 0.062 * k, y - 0.05 * k + 0.014 * math.sin(k * 7), 0.003))
    for a, b in zip(points, points[1:]):
        FLOOR.rod("thread", a, b, 0.0013, wool, 8)
    return Vector((-0.004, -0.004, 0.006)), 0.205


def prop():
    a, b = (-0.58, -0.5, 0.05), (0.56, 0.5, 0.05)
    FLOOR.beam("prop", a, b, 0.095, 0.085, wood("raw", "x"), 0.006)
    shoes(FLOOR, a, b, iron())
    return Vector((0.0, 0.0, 0.04)), 1.72


@material
def leaf():
    """Good white paper, ruled in a shop that does not know yet whom for."""
    n = Nodes("blank-leaf")
    p = n.geo.outputs["Position"]
    small, fine = n.noise(p, 40, 5, 0.6), n.noise(p, 700, 3, 0.6)
    return n.finish(n.ramp(small, (0.35, (0.6, 0.53, 0.4)), (0.65, (0.74, 0.68, 0.53))), 0.95, fine, 0.1, 0.0004)


def blank_leaf():
    """Torn out along the fold, so one side of it is not straight."""
    white, turn = leaf(), 0.16
    high = lambda u, v: 0.004 + 0.011 * max(0.0, abs(u - 0.45) - 0.18) ** 1.2 * 3 + 0.004 * math.sin(v * 4 + u * 2)

    def at(u, v, up=0.0):
        x, y = (u - 0.5) * 0.118, (v - 0.5) * 0.172
        return x * math.cos(turn) - y * math.sin(turn), x * math.sin(turn) + y * math.cos(turn), high(u, v) + up

    grid = []
    for j in range(61):
        v = j / 60
        torn = 0.016 * math.sin(v * 31) + 0.011 * math.sin(v * 73 + 1) + 0.008 * math.sin(v * 131)
        grid.append([at(torn * (1 - i / 24) ** 3 + i / 24, v) for i in range(25)])
    FLOOR.sheet("leaf", grid, white, 0.0003)
    faint = plain("rule", (0.3, 0.34, 0.4), 0.95, 0, 0.05)
    for k in range(13):
        v = 0.08 + 0.068 * k
        for i in range(24):
            FLOOR.rod("rule", at(0.05 + 0.039 * i, v, 0.0006), at(0.05 + 0.039 * (i + 1), v, 0.0006), 0.00042, faint, 6)
    return Vector((0.0, 0.0, 0.004)), 0.205


def packet():
    """As it has lain in the wall, with the ends of the paper turned in and the string round it twice."""
    white, twine = leaf(), plain("twine", (0.4, 0.28, 0.14), 1.0)
    a, b = Vector((-0.052, -0.03, 0.013)), Vector((0.052, 0.03, 0.013))
    FLOOR.beam("packet", tuple(a), tuple(b), 0.042, 0.02, white, 0.006)
    FLOOR.beam("fold", tuple(a.lerp(b, 0.02) + Vector((0.004, -0.007, 0.0105))), tuple(a.lerp(b, 0.985) + Vector((0.004, -0.007, 0.0105))), 0.024, 0.0016, white, 0.0006)
    for t, lean in ((0.36, 0.05), (0.42, -0.06), (0.62, 0.02)):
        FLOOR.beam("string", tuple(a.lerp(b, t) - (b - a) * 0.0075), tuple(a.lerp(b, t + lean * 0.1) + (b - a) * 0.0075), 0.0455, 0.0245, twine, 0.006)
    knot = a.lerp(b, 0.4) + Vector((0, 0, 0.0135))
    FLOOR.lathe("knot", tuple(knot), [(0.001, 0), (0.0042, 0.001), (0.0046, 0.003), (0.0022, 0.0052), (0.0004, 0.0056)], twine, 14)
    for ends in (((0.004, 0.012), (0.017, 0.02), (0.027, 0.016)), ((-0.006, -0.01), (-0.008, -0.024), (0.004, -0.034))):
        last = knot + Vector((0, 0, 0.002))
        for x, y in ends:
            on = Vector((knot.x + x, knot.y + y, 0.0255 if abs(y) < 0.02 else 0.012))
            FLOOR.rod("string", tuple(last), tuple(on), 0.0013, twine, 8)
            last = on
    return Vector((0.0, 0.0, 0.012)), 0.152


MAKE = {"needle": needle, "prop": prop, "blank-leaf": blank_leaf, "packet": packet}

if __name__ == "__main__":
    from shoot import shoot

    folder, *names = sys.argv[sys.argv.index("--") + 1 :]
    folder = pathlib.Path(folder).resolve()
    folder.mkdir(parents=True, exist_ok=True)
    for name in names or MAKE:
        shoot(MAKE[name], folder / f"{name}.png")
        print("DONE", name)
