"""Hester's kitchen after she has gone, in the first years and in the last ones in which there is a way to it.

`age` is 1 or 2. This is run with the kitchen's own measures in force (see `render_kitchen.py`).
"""

import math
import pathlib
import random
import sys

import borrow  # The kitchen's.
import tools  # First of all: it sets the layout that every wall is measured by.

sys.path.append(str(pathlib.Path(__file__).resolve().parent))

import bpy
import carried
import fixtures
import furniture
import shell
import years
from kit import Style, cloth, iron, lamp, place, plain, reset, rough
from mathutils import Matrix, Vector
from shapes import bell
from tools import BACK, BEHIND, FLOOR, LEFT, RIGHT, china

hall = borrow.study("room")
camera, facing, world = hall.camera, hall.facing, hall.world
kitchen = None


def rooms():
    """The kitchen's own room.py. It has the walls."""
    global kitchen
    if kitchen is None:
        import importlib.util

        spec = importlib.util.spec_from_file_location("kitchen_room", borrow.HERE / "room.py")
        kitchen = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(kitchen)
    return kitchen


def build(time, age=1, scissors="there", bell_="hung", **_):
    reset()
    Style.dust, Style.grey = {1: (0.18, 0.04), 2: (0.7, 0.3)}[age]
    rooms().walls("now")
    shell.floor()
    shell.ceiling("now")
    if age == 1:
        # Her pans are still as she left them.
        Style.dust = 0.0
    fixtures.hearth("now")
    Style.dust = {1: 0.18, 2: 0.7}[age]
    cold()
    fixtures.white_wall("now", "white")
    fixtures.pencils("now", True)
    fixtures.studded("now", fixtures.OUTER)
    fixtures.over_the_door("now", "hung" if bell_ == "hung" else "wire")
    fixtures.cellar_door("now")
    fixtures.steps("now")
    fixtures.high_window("now")
    fixtures.dresser("now", None)
    fixtures.buttery_door("now", "shut")
    furniture.hanging("now")
    furniture.litter("now")
    if age == 2:
        # What was hung up to dry is thread and dust by now.
        years.remove("onion", "ham", "stem")
        webs()
    his_coat_is_gone()
    furniture.second_chair()
    if bell_ == "hung":
        furniture.her_chair("now")
    else:
        x, y, _ = place("chairAtDoor")
        furniture.chair((sum(x) / 2, sum(y) / 2), math.radians(36), "dark")
        # It had better not fall. He has put it on the seat.
        bell(FLOOR, (sum(x) / 2 - 0.02, sum(y) / 2 - 0.03, 0.47 + 0.275), 1.9)
    the_table(age, scissors)
    day(age)


def cold():
    years.remove("coal", "glow", "log")
    shell.crumbs(BACK, (1.95, 2.9), (-0.5, 0.05), 0.03, 160, 0.014, 19, plain("ash", (0.2, 0.19, 0.18), 1.0))


def his_coat_is_gone():
    """Two pegs. She has taken hers with her, and his is where she has put it."""
    from kit import wood

    LEFT.box("coat-rail", (3.02, 3.36), (0.0, 0.022), (1.66, 1.74), wood("dark", "x"), 0.006)
    for x in (3.1, 3.27):
        LEFT.rod("peg", (x, 0.02, 1.69), (x, 0.085, 1.72), 0.009, wood("dark", "z"), 8)


def the_table(age, scissors):
    import things

    things.table("now")
    top = place("table")[2][1]
    for name in ("candleA", "candleB"):
        x, y, z = place(name)
        things.candlestick((sum(x) / 2, sum(y) / 2), top, z[1], "a" if name == "candleA" else "b")
    years.remove("candle", "wick", "wax", "drip")
    white = china()
    # Everything is washed up and put away, but for one cup, and that stands on the letter.
    x, y, _ = place("note")
    paper = plain("letter", (0.62, 0.56, 0.42) if age == 1 else (0.42, 0.35, 0.23), 0.9, 0, 0.12)
    cx, cy = sum(x) / 2, sum(y) / 2
    grid = [[(x[0] + (x[1] - x[0]) * i / 20, y[0] + (y[1] - y[0]) * j / 14, 0.0015 + 0.006 * (abs(i / 10 - 1) ** 3 + abs(j / 7 - 1) ** 3) * (0.5 + age * 0.6)) for i in range(21)] for j in range(15)]

    def letter():
        dusty, grey = Style.dust, Style.grey
        Style.dust, Style.grey = dusty * 0.35, grey
        FLOOR.sheet("letter", [[(a - cx, b - cy, c) for a, b, c in row] for row in grid], paper, 0.0006)
        words(x[1] - x[0], y[1] - y[0], age)
        Style.dust, Style.grey = dusty, grey

    carried.lying(letter, (cx, cy, top), -7)
    at = (cx + 0.16, y[1] + 0.05)
    FLOOR.lathe("saucer", (*at, top), [(0.03, 0), (0.05, 0.004), (0.072, 0.014), (0.07, 0.016), (0.045, 0.007), (0.001, 0.006)], white, 34)
    FLOOR.lathe("cup", (*at, top + 0.007), [(0.02, 0), (0.022, 0.005), (0.036, 0.03), (0.043, 0.06), (0.04, 0.06), (0.033, 0.03), (0.002, 0.01)], white, 30)
    x, y, _ = place("scissors")
    cx, cy = sum(x) / 2, sum(y) / 2
    carried.lying(lambda: carried.wool(FLOOR), (cx + 0.08, cy + 0.08, top), 20)
    if scissors == "there":
        carried.lying(lambda: carried.shears(FLOOR, 24, 1.3), (cx - 0.02, cy - 0.06, top), 166)
    FLOOR.lathe("wooden-bowl", (1.36, 1.84, top), [(0.05, 0), (0.06, 0.006), (0.11, 0.05), (0.12, 0.07), (0.112, 0.07), (0.1, 0.045), (0.002, 0.014)], furniture.wood("oak", "x"), 34)
    if age == 1:
        rng = random.Random(8)
        for i in range(6):
            a, r = i / 5 * math.tau, 0.055 if i < 5 else 0
            furniture.apple((1.36 + r * math.cos(a), 1.84 + r * math.sin(a), top + (0.05 if i < 5 else 0.095)), rng)


def words(wide, high, age):
    """Lines of a round, upright hand. What they say is told when he reads it."""
    ink = plain("ink-of-a-letter", (0.035, 0.025, 0.03) if age == 1 else (0.24, 0.18, 0.11), 0.9)
    rng = random.Random(12)
    for i in range(8):
        y, x = high * 0.38 - i * high * 0.098, -wide * 0.4
        end = wide * (0.4 if i not in (3, 7) else (0.1 if i == 3 else -0.05))
        while x < end:
            l = rng.uniform(0.008, 0.026)
            pts = [(x + l * k / 6, y + 0.0022 * math.sin(k * 2.2 + i) * (1 if k % 2 else -0.6), 0.0045) for k in range(7)]
            for p, q in zip(pts, pts[1:]):
                FLOOR.rod("pen-stroke", p, q, 0.0006, ink, 4)
            x += l + 0.006


def webs():
    from kit import Nodes

    n = Nodes("web")
    p = n.geo.outputs["Position"]
    there = n.value(n.noise(p, 22, 6, 0.75), 0.42, 0.68, 0.0, 0.5)
    out = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeMixShader", {0: there, 1: n.node("ShaderNodeBsdfTransparent").outputs[0], 2: n.node("ShaderNodeBsdfDiffuse", {"Color": (0.42, 0.4, 0.36, 1)}).outputs[0]}).outputs[0], out.inputs[0])

    def web(frame, a, b, c, sag=0.06):
        grid = []
        for j in range(13):
            t = j / 12
            grid.append([tuple((a[k] * (1 - s) + b[k] * s) * (1 - t) + c[k] * t - (sag * math.sin(math.pi * s) * (1 - t) if k == 2 else 0) for k in range(3)) for s in [i / 12 for i in range(13)]])
        frame.sheet("web", grid, n.mat)

    web(BACK, (1.5, 0.2, 1.8), (1.95, 0.22, 1.8), (1.48, 0.02, 2.5))
    web(RIGHT, (0.3, 0.3, 2.5), (0.3, 0.02, 2.05), (0.05, 0.02, 2.6), 0.03)
    web(RIGHT, (1.92, 0.3, 1.8), (1.92, 0.02, 1.8), (1.7, 0.02, 2.4), 0.04)
    web(LEFT, (2.05, 0.25, 1.9), (2.05, 0.02, 1.5), (1.8, 0.02, 2.5), 0.04)


# The sun comes in at the high window, and goes over the floor from the steps to the hearth.
BEAMS = {"a": (-3.7, -4.0, -1.15), "a2": (-3.7, -2.5, -2.1), "b": (-3.7, -1.0, -2.1), "b2": (-3.7, 0.2, -1.15)}


def day(age):
    world((0, 0, 0), 0.0)
    years.sky("fire", (0.62, 0.72, 0.84), (0.2, 0.34, 0.6), 1.2)
    for group, way in BEAMS.items():
        low = group in ("a", "b2")
        beam = lamp(f"sun-{group}", "SUN", (0, 0, 5), 17, (1.0, 0.76, 0.48) if low else (1.0, 0.9, 0.72), group, turn=facing((0, 0, 0), way))
        beam.data.angle = 0.016
    at = RIGHT.world(2.35, -0.3, 2.24)
    lamp("high", "AREA", at, 120, (0.8, 0.88, 1.0), "fire", turn=facing(at, RIGHT.world(2.35, 2, 1.0)), shape="RECTANGLE", size=0.65, size_y=0.42).visible_glossy = False
    at = LEFT.world(3.85, -0.5, 2.3)
    lamp("stairs", "AREA", at, 24, (0.95, 0.95, 0.95), "fire", turn=facing(at, LEFT.world(3.85, 1.5, 0.3)), shape="RECTANGLE", size=0.7, size_y=0.6).visible_glossy = False
    at = (-0.4, -1.9, 2.4)
    lamp("bounce", "AREA", at, 96, (1.0, 0.96, 0.9), "fire", turn=facing(at, (0.4, 5.0, 0.9)), shape="RECTANGLE", size=5.5, size_y=2).visible_glossy = False
    lamp("night", "AREA", (0, 0.4, 2.7), 20, (0.42, 0.55, 0.8), "still", turn=(0, 0, 0), shape="RECTANGLE", size=4, size_y=3).visible_glossy = False
    at = RIGHT.world(2.35, -0.3, 2.24)
    lamp("moon", "AREA", at, 9, (0.6, 0.72, 1.0), "still", turn=facing(at, RIGHT.world(2.35, 2, 1.0)), shape="RECTANGLE", size=0.65, size_y=0.42).visible_glossy = False
    e = FLOOR.box("night-sky", (-500, 500), (870, 871), (-60, 420), years.shining("night-sky", (0.05, 0.075, 0.13), 0.5), 0)
    e.lightgroup, e.visible_shadow = "still", False
