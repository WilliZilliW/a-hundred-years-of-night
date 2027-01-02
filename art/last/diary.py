"""His diary, seen by the one who sits over it with the pen: the first two pages, and the last two.

What he has written is part of the picture. What the reader writes is a picture of its own for every line.
"""

import json
import math
import pathlib
import random

import bpy
import kit
from kit import Frame, Nodes, lamp, material, plain, reset, rough

ROOT = pathlib.Path(__file__).resolve().parents[2]
TEXT = json.loads((ROOT / "src/game/last/pages.json").read_text())
FLOOR = Frame()
MID, HALF, WIDE = 300.0, 0.175, 0.25
# Nothing that is written lies deeper than this, or the paper would swallow it in the fold.
INK = 0.0205


def font(name):
    """One of the fonts that the game itself uses."""
    for f in bpy.data.fonts:
        if name in f.filepath:
            return f
    return bpy.data.fonts.load(str(ROOT / f"node_modules/@fontsource/{name}/files/{name}-latin-400-normal.woff2"))


HIS, MINE = "la-belle-aurore", "nothing-you-could-do"


@material
def paper():
    """It was good paper once, and has been carried about in a coat."""
    n = Nodes("diary-paper")
    p = n.geo.outputs["Position"]
    large, small, fine = n.noise(p, 7, 6, 0.62), n.noise(p, 46, 6, 0.65), n.noise(p, 800, 3, 0.6)
    colour = n.ramp(n.math("ADD", n.math("MULTIPLY", large, 0.7), n.math("MULTIPLY", small, 0.3)), (0.34, (0.47, 0.375, 0.235)), (0.62, (0.68, 0.6, 0.435)))
    colour = n.mix(n.value(small, 0.64, 0.75, 0, 0.3), colour, (0.3, 0.2, 0.1))
    return n.finish(colour, 0.95, fine, 0.1, 0.0004)


def page(side, thick, mat, name="leaf"):
    """One half of an open book: paper that rises out of the fold and lies down again."""
    out = side * WIDE
    grid = []
    for j in range(15):
        y = HALF * (1 - j / 7)
        row = []
        for i in range(49):
            t = i / 48
            z = thick * min(t * 9, 1) ** 0.55 + 0.005 * math.sin(math.pi * min(t * 2.2, 1)) * (1 - t) - 0.002 * t * t
            row.append((MID + out * t, y, max(z, 0.0015) + 0.0007 * math.sin(y * 21 + out * t * 14)))
        grid.append(row)
    FLOOR.sheet(name, grid, mat)
    for k in range(7):
        x = sorted((MID, MID + out + math.copysign(0.0013 * (k + 1), out)))
        FLOOR.box("edges", x, (-HALF - 0.0005 * k, HALF + 0.0005 * k), (0.0, max(thick - 0.0023 * (k + 1), 0.0012 - 0.0001 * k)), mat, 0.0002)


def rules(side):
    """The lines that were printed on it. The paper in the wall had them too."""
    faint = plain("stain.rule", (0.37, 0.36, 0.31), 0.95, 0, 0.05)
    for k in range(18):
        y = 0.1425 - 0.0172 * k
        a, b = sorted((MID + side * 0.012, MID + side * (WIDE - 0.003)))
        o = FLOOR.box("rule", (a, b), (y - 0.0002, y + 0.0002), (INK - 0.0004, INK - 0.00038), faint, 0)
        o.visible_shadow = False
    red = plain("stain.margin", (0.5, 0.3, 0.2), 0.95, 0, 0.05)
    x = MID + side * 0.1785
    o = FLOOR.box("rule", (x - 0.00025, x + 0.00025), (-HALF + 0.001, HALF - 0.001), (INK - 0.0004, INK - 0.00038), red, 0)
    o.visible_shadow = False


def line(text, x, y, size, mat, hand, turn=0.0, align="LEFT"):
    o = FLOOR.writing("hand", text, (x, y, INK), size, mat, facing="floor", tilt=turn, font=font(hand), align=align)
    o.data.extrude = 0.0
    o.data.offset = 0.00005 if hand == HIS else 0.00014
    o.visible_shadow = False
    bpy.context.view_layer.update()
    return o


def ink(level):
    """Iron ink: black where the pen has just been dipped, and brown where it was nearly dry."""
    k = round(max(min(level, 1), 0) * 10) / 10
    return plain(f"stain.{round(k * 100):03d}", tuple(a * k + b * (1 - k) for a, b in zip((0.02, 0.016, 0.016), (0.135, 0.088, 0.046))), 0.9, 0, 0.1)


def write(paragraphs, x0, x1, y, size, lead, seed, hand=HIS, shaking=0.0, black=None, fixed=None):
    """Writes until the line is full, and then the next one. `shaking` is how much worse it gets until the end. Returns where he has got to."""
    rng = random.Random(seed)
    total, done = sum(len(p) for p in paragraphs), 0
    probe = line("n", 0, 0, size, ink(1), hand)
    gap = size * 0.3

    def width(word, s):
        probe.data.body, probe.data.size = word, s
        bpy.context.view_layer.update()
        return probe.dimensions.x

    dip = 1.0
    x = x0
    for number, paragraph in enumerate(paragraphs):
        x = x0 + (0.014 if number and hand == HIS else 0)
        slope = rng.uniform(-0.006, 0.01)
        for word in paragraph.split():
            bad = shaking * (done / total) ** 1.5
            s = size * (1 + 0.75 * bad) * rng.uniform(0.97 - 0.1 * bad, 1.03 + 0.1 * bad)
            w = width(word, s)
            if x + w > x1:
                x, y = x0 + rng.uniform(0, 0.002 + 0.008 * bad), y - lead * (1 + 0.62 * bad)
                slope = rng.uniform(-0.006, 0.01) - 0.06 * bad
            mat = black or ink(dip)
            line(word, x, y + (x - x0) * slope + rng.uniform(-1, 1) * (0.0002 + 0.0018 * bad), s, mat, hand, rng.uniform(-1, 1) * (0.006 + 0.07 * bad))
            x += w + gap * (1 + bad)
            done += len(word) + 1
            # He dips it when there is nothing more to be read.
            dip = 1.0 if dip < 0.25 else dip - 0.045 * rng.uniform(0.6, 1.4)
        end = y
        y -= lead * (1 + 0.62 * shaking * (done / total) ** 1.5)
    bpy.data.objects.remove(probe)
    return x, end


def scrawl(points, mat, thick=0.00055):
    """One stroke of a pen that nobody is leading any more."""
    from plants import curve

    way = curve(points, 0.0012)
    for i, (a, b) in enumerate(zip(way, way[1:])):
        r = thick * (1 - 0.75 * i / len(way))
        o = FLOOR.beam("stroke", tuple(a), tuple(b), 2 * r, 0.00002, mat, 0)
        o.visible_shadow = False


def blue():
    """The reader's ink. It is not his, and nobody knows where it has come from."""
    return plain("stain.mine", (0.012, 0.014, 0.026), 0.5, 0, 0.05)


def table():
    from kit import wood

    FLOOR.box("table", (MID - 0.7, MID + 0.7), (-0.5, 0.5), (-0.04, -0.006), wood("oak", "x"), 0)
    leather = plain("binding", (0.07, 0.03, 0.016), 0.55, 0, 0.3)
    FLOOR.box("cover", (MID - WIDE - 0.006, MID + WIDE + 0.006), (-HALF - 0.005, HALF + 0.005), (-0.006, 0.0), leather, 0.002)
    glass = plain("ink-pot", (0.06, 0.095, 0.075), 0.2, 0, 0.1)
    FLOOR.lathe("pot", (MID + 0.292, 0.095, -0.006), [(0.021, 0), (0.0225, 0.004), (0.0215, 0.02), (0.013, 0.027), (0.0135, 0.031), (0.0105, 0.031), (0.01, 0.024)], glass, 40)
    FLOOR.lathe("ink", (MID + 0.292, 0.095, -0.006), [(0.0101, 0.0235), (0.001, 0.0234)], plain("ink-in-it", (0.008, 0.008, 0.012), 0.35, 0, 0.05), 30)
    FLOOR.rod("cork", (MID + 0.28, 0.141, 0.0022), (MID + 0.297, 0.147, 0.0022), 0.0082, plain("cork", (0.36, 0.2, 0.1), 0.9, 0, 0.35), 20)
    spot = plain("stain", (0.02, 0.016, 0.014), 0.6, 0, 0.1)
    for x, y, r in ((0.281, 0.052, 0.0035), (0.3, 0.041, 0.0018), (0.272, 0.068, 0.0012)):
        FLOOR.lathe("drop", (MID + x, y, -0.0059), [(r, 0), (0.0005, 0.0001)], spot, 20)


def light():
    import study_room as room

    at = (MID - 0.56, 0.42, 0.42)
    lamp("left-candle", "AREA", at, 2.5, (1.0, 0.6, 0.27), "a", turn=room.facing(at, (MID, 0, 0)), shape="DISK", size=0.05)
    at = (MID + 0.6, 0.48, 0.44)
    lamp("right-candle", "AREA", at, 2.1, (1.0, 0.6, 0.27), "b", turn=room.facing(at, (MID, 0, 0)), shape="DISK", size=0.05).visible_glossy = False
    at = (MID - 0.9, -0.5, 0.6)
    lamp("coals", "AREA", at, 1.6, (1.0, 0.34, 0.1), "fire", turn=room.facing(at, (MID, 0, 0)), shape="DISK", size=0.5)
    room.world((0.4, 0.48, 0.62), 0.035)


GAPS = {"clock": (0.0, 0.0), "door": (0, 0), "cabinet": (0, 0)}


def margin(gap, value):
    """Three lines at the most, and they lean a little. That is how they have always stood there."""
    x, y = (kit.LAYOUT["onFloor"][f"gap{gap.capitalize()}"][k] for k in "xy")
    write([TEXT["margin"][gap][value]], x[0] + (0.0045 if gap == "clock" else 0.001), x[1] + 0.001, y[1] - 0.0145, 0.0122, 0.0172, f"{gap}{value}", MINE, 0, blue())


def first(see):
    leaf = paper()
    page(-1, 0.0035, leaf)
    page(1, 0.0155, leaf)
    for side in (-1, 1):
        rules(side)
    his = TEXT["first"]
    line(his["title"], MID - 0.1, 0.1485, 0.019, ink(1), HIS, align="CENTER")
    write(his["left"], MID - 0.1745, MID - 0.015, 0.1305, 0.0158, 0.0172, "left")
    write(his["right"], MID + 0.02, MID + 0.1745, 0.1305, 0.0158, 0.0172, "right")
    for gap in GAPS:
        if see.get(gap):
            margin(gap, see[gap])


def last(see):
    leaf = paper()
    page(-1, 0.0155, leaf)
    page(1, 0.0035, leaf)
    for side in (-1, 1):
        rules(side)
    his = TEXT["last"]
    line(his["title"], MID - 0.1, 0.1485, 0.019, ink(1), HIS, align="CENTER")
    x, y = write(his["left"], MID - 0.235, MID - 0.014, 0.1305, 0.0158, 0.0172, "last", shaking=0.8)
    scrawl([(x, y - 0.003, INK), (x + 0.012, y - 0.0045, INK), (x + 0.02, y - 0.012, INK), (x + 0.017, y - 0.021, INK)], ink(0.4))
    mine = TEXT["page"]
    at = {"start": 0.142, "like": 0.066, "holds": 0.008, "last": -0.064}
    for part, y in at.items():
        value = see.get(part)
        if not value:
            continue
        text = mine[part][value] if isinstance(mine[part], dict) else mine[part]
        x, end = write([text], MID + 0.02, MID + 0.236, y, 0.0142 if part != "last" else 0.0175, 0.0172, part, MINE, 0, blue())
        if part == "last":
            # The pen goes on by itself for a while, down and to the edge, and over it.
            x -= 0.004
            scrawl([(x, end - 0.004, INK), (x + 0.018, end + 0.001, INK), (x + 0.04, end - 0.016, INK), (x + 0.056, end - 0.05, INK), (MID + 0.17, -0.142, INK), (MID + 0.225, -0.171, INK), (MID + 0.249, -0.174, INK)], blue(), 0.0007)


def build(time, which="first", **see):
    reset()
    table()
    {"first": first, "last": last}[which](see)
    light()
