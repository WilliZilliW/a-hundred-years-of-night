"""Puts the study together for one set of facts. The facts are the same as `Sight` in the game."""

import json
import math
import sys
from pathlib import Path

import bpy
import shell
import things
from kit import HEIGHT, LAYOUT, Frame, Style, cloth, glow, lamp, place, plain, plaster, reset, stone, wood
from mathutils import Vector
from shell import BACK, FLOOR, LEFT, RIGHT

PATCH = (0.5, 1.1, 0.55, 0.9)

DEFAULTS = LAYOUT["pictured"]


def build(time, **facts):
    reset()
    see = {**DEFAULTS[time], **facts}
    if time == "later":
        Style.dust, Style.grey = 0.85, 0.72
    walls(time, see)
    shell.floor(PATCH if time == "before" and see["floor"] == "mortar" else None)
    shell.ceiling(time)
    day = see.get("sky") == "day"
    shell.end_window(time, see.get("blind", 0), day)
    shell.side_window(time, see["sideWindow"], day)
    shell.cabinet(time, see["cabinet"])
    shell.garden_door(time, see["door"], see["floor"])
    shell.key_wall(time, see["wall"])
    things.clock(time, see.get("dial"), see.get("pendulum", True))
    things.shelf(time)
    things.hearth(time)
    things.mirror(time)
    things.mantel_things(time)
    things.inner_door(time)
    things.table(time)
    things.on_table(time)
    things.armchair(time)
    things.carpet(time, see.get("rug"), see.get("plate"))
    if see.get("dog") in ("rug", "door"):
        from hound import dog, hound

        if see["dog"] == "rug":
            dog((-1.66, 3.2), (-2.6, 3.46))
        else:
            # Before the door, outside the props, with his head on one side.
            x, y, _ = RIGHT.world(0.86, 1.34, 0)
            hound("sitting", (x, y, 0.0), math.atan2(0.6, 0.8) + 0.25, ((0.17, 0, 0.8), 0.25, -0.1), 1.0)
    if see.get("dog") == "dust":
        # What the eighth chapter has left of him.
        run = Path(__file__).resolve().parents[1] / "run"
        LAYOUT["onFloor"].setdefault("ashes", json.loads((run.parents[1] / "src/game/run/layout.json").read_text())["onFloor"]["ashes"])
        sys.path.append(str(run))
        import years

        years.ashes()
    if see.get("novel"):
        things.her_novel()
    # The last night, and the last time that anybody goes back.
    asked = [name for name in ("him", "her", "old", "goods") if see.get(name)]
    if asked:
        sys.path.append(str(Path(__file__).resolve().parents[1] / "last"))
        import guests

        for name in asked:
            {"him": guests.him, "her": guests.her, "old": lambda: guests.old_props(see["old"]), "goods": lambda: guests.lock(see["goods"] == "lock")}[name]()
    if see.get("pot"):
        x, y, _ = place("fatPot")
        things.fat_pot((sum(x) / 2, sum(y) / 2))
    shell.stop("innerStop", LEFT, stone("stop"))
    if see["floor"] == "stop":
        shell.stop("stop", RIGHT, stone("dressed" if time == "before" else "stop"), worn=time != "before")
    if time == "before":
        things.builders(see["looseStone"])
        if see["floor"] == "mortar":
            things.mortar(PATCH)
    if time == "later":
        things.rubble()
    if see["sideWindow"] == "face":
        things.face()
    light(time, day)


def walls(time, see):
    kind = {"before": "before", "now": "now", "later": "later"}[time]
    mat, block = plaster(kind), stone("wall")
    end, slit, niche = [(*place(n)[0], *place(n)[2]) for n in ("endWindow", "sideWindow", "cabinet")]
    garden, inner = [(place(n)[0][0], place(n)[0][1], 0.0, 2.0) for n in ("gardenDoor", "innerDoor")]
    gone_at = None
    if time == "later":
        from kit import rough

        def gone_at(seed, extra=lambda u, z: 0):
            return lambda u, z: rough((u * 0.9, z * 0.9, seed), 1.0) + 0.35 * rough((u * 4, z * 4, seed), 1.0) + extra(u, z) > 0.34

    mark = place("markedStone")
    pulled = (mark[0][0], mark[0][1], mark[2][0], mark[2][1])
    open_wall = see["wall"] not in ("marked", "plain", "crack")
    beside = [garden, slit] + ([(1.4, 1.93, 0.0, 1.98)] if time == "before" else []) + ([pulled] if time == "later" else [])
    bare = lambda u, z: 1.2 if 1.36 < u < 2.02 and 0.35 < z < 1.75 + 0.2 * math.sin(u * 9) else 0
    under = (end[0], end[1], 0.0, end[3])  # The seat stands in front of this part.
    shell.wall(BACK, "back", [under, niche], mat, (-0.1, 4.5), gone=gone_at(3) if gone_at else None)
    shell.wall(RIGHT, "right", beside, mat, (-0.1, 4.7), gone=gone_at(8, bare) if gone_at else None)
    shell.wall(LEFT, "left", [inner, (2.1, 3.0, 0, 1.3)], mat, (-0.1, 4.7), gone=gone_at(14) if gone_at else None)
    wide = lambda o: (o[0] - 0.03, o[1] + 0.03, o[2], o[3] + 0.03)
    if time == "later":
        shell.courses(BACK, "old", (-0.1, 4.5), (0, HEIGHT), block, (-0.25, -0.022), holes=[wide(end), wide(niche)], seed=5)
        shell.courses(RIGHT, "old", (-0.1, 4.7), (0, HEIGHT), block, (-0.25, -0.022), holes=[wide(garden), wide(slit), pulled], seed=6)
        shell.courses(LEFT, "old", (3.2, 4.7), (0, HEIGHT), block, (-0.25, -0.022), holes=[wide(inner)], seed=7)
    back = plain("joints", (0.3, 0.27, 0.22) if time == "before" else (0.055, 0.052, 0.046), 1.0)
    # Wider than the openings: two faces in the same place would fight over the light.
    wide = lambda o: (o[0] - 0.05, o[1] + 0.05, o[2] - 0.05, o[3] + 0.05)
    solid(RIGHT, back, [wide(garden), wide(slit)] + ([wide(pulled)] if time != "now" else []))
    solid(BACK, back, [wide(end), wide(niche)])
    solid(LEFT, back, [wide(inner), (2.1, 3.0, 0, 1.3)])
    skirting(time)
    # The rest of the room, which is only ever seen in the mirror and by the light.
    for x in (-5.4, 5.4):
        FLOOR.box("near-wall", (x - 0.1, x + 0.1), (-2.7, 2.6), (0, HEIGHT), mat, 0)
    FLOOR.box("behind", (-5.5, 5.5), (-2.8, -2.6), (0, HEIGHT), mat, 0)


def solid(frame, mat, holes):
    """Closes the wall behind the stones, so that no light comes through the joints."""
    us = sorted({-0.6, 5.2, *[v for h in holes for v in h[:2]]})
    zs = sorted({-0.2, HEIGHT + 0.2, *[v for h in holes for v in h[2:]]})
    for a, b in zip(us, us[1:]):
        for c, e in zip(zs, zs[1:]):
            mu, mz = (a + b) / 2, (c + e) / 2
            if not any(h[0] < mu < h[1] and h[2] < mz < h[3] for h in holes):
                frame.box("solid", (a, b), (-0.36, -0.045), (c, e), mat, 0)


def skirting(time):
    if time == "before":
        return
    timber = wood("dark" if time == "now" else "rotten", "x")
    for frame, spans in ((BACK, ((1.34, 1.38), (3.03, 3.12), (4.18, 4.42))), (RIGHT, ((0.0, 0.19), (1.41, 4.6))), (LEFT, ((3.26, 3.24), (4.36, 4.62)))):
        for a, b in spans:
            if b > a:
                frame.box("skirting", (a, b), (-0.01, 0.022), (0, 0.15), timber, 0.007)


def world(colour, strength):
    w = bpy.data.worlds.new("world")
    bpy.context.scene.world = w
    w.use_nodes = True
    back = w.node_tree.nodes["Background"]
    back.inputs[0].default_value, back.inputs[1].default_value = (*colour, 1), strength
    w.lightgroup = "still"


def light(time, day):
    if day:
        passing_day()
    elif time == "now":
        night()
    elif time == "before":
        noon()
    else:
        grey()


def flame(name, group, lean, energy):
    x, y, z = place(name)
    at = (sum(x) / 2 + lean, sum(y) / 2, z[1] + 0.034)
    lamp(f"{name}-{group}", "POINT", at, energy, (1.0, 0.5, 0.17), group, 0.012)


def night():
    world((0.02, 0.03, 0.05), 0.0)
    for lean, suffix in ((-0.028, ""), (0.028, "2")):
        flame("candleA", "a" + suffix, lean, 150)
        flame("candleB", "b" + suffix, lean, 130)
    at = LEFT.world(2.55, 0.0, 0.33)
    lamp("embers", "AREA", at, 60, (1.0, 0.2, 0.035), "fire", turn=facing(at, LEFT.world(2.55, 1.6, 0.5)), shape="RECTANGLE", size=0.42, size_y=0.16)
    # Just enough cold light to see where the walls are when the candles sink.
    lamp("night", "AREA", (0, 0.4, 2.85), 26, (0.42, 0.55, 0.8), "still", turn=(0, 0, 0), shape="RECTANGLE", size=4, size_y=3)


def passing_day():
    """One of the days that run past while the clock runs away. The sun is in the garden, outside both windows."""
    world((0.02, 0.03, 0.05), 0.0)
    at = BACK.world(0.9, -5.0, 4.6)
    lamp("sun", "AREA", at, 5200, (1.0, 0.86, 0.64), "day", turn=facing(at, BACK.world(2.2, 0, 1.55)), shape="DISK", size=0.22)
    e = BACK.box("day-sky", (-1.0, 5.4), (-1.8, -1.75), (0.3, 3.4), glow("day-sky", (0.72, 0.84, 1.0), 1.6), 0)
    e.lightgroup = "day"
    e.visible_shadow = False
    at = RIGHT.world(1.6, -4.0, 3.4)
    lamp("sun-beside", "AREA", at, 2600, (1.0, 0.86, 0.64), "day", turn=facing(at, RIGHT.world(2.28, 0, 1.5)), shape="DISK", size=0.22)
    e = RIGHT.box("day-sky-beside", (1.2, 3.4), (-1.3, -1.25), (0.5, 2.8), glow("day-sky", (0.72, 0.84, 1.0), 1.6), 0)
    e.lightgroup = "day"
    e.visible_shadow = False


def noon():
    world((0.55, 0.72, 1.0), 2.2)
    garden()
    data = lamp("sun", "SUN", (0, 0, 5), 13, (1.0, 0.9, 0.72), "a", turn=facing((0, 0, 0), (-0.74, -0.42, -0.5)))
    data.data.angle = 0.012
    for n, frame, u, z, w in (("door", RIGHT, 0.95, 1.0, 230), ("slit", RIGHT, 2.27, 1.5, 30), ("bay", BACK, 2.2, 1.65, 260)):
        at = frame.world(u, -0.6, z)
        lamp(n, "AREA", at, w, (0.75, 0.86, 1.0), "still", turn=facing(at, frame.world(u, 1, z - 0.15)), shape="RECTANGLE", size=0.5 if n == "slit" else 0.9 if n == "door" else 1.5, size_y=0.6 if n == "slit" else 1.9 if n == "door" else 1.5)
    at = (-0.6, -1.6, 2.3)
    lamp("bounce", "AREA", at, 190, (1.0, 0.94, 0.84), "still", turn=facing(at, (0.8, 4.5, 0.9)), shape="RECTANGLE", size=4.5, size_y=2)


def garden():
    grass = plain("grass", (0.09, 0.14, 0.035), 1.0, 0, 0.5)
    FLOOR.box("lawn", (-20, 40), (5.0, 60), (-0.35, -0.12), grass, 0)
    # Only what lies outside the walls may be seen, so the lawn starts behind them.
    bpy.data.objects["lawn"].matrix_world.translation.y += 1.2
    hedge = plain("hedge", (0.03, 0.055, 0.018), 1.0, 0, 0.6)
    for i in range(16):
        FLOOR.cushion("bush", (4 + i * 1.5, 6.2 + i * 1.5), (15 + 1.5 * math.sin(i * 2.1), 18), (-0.3, 1.5 + 0.8 * abs(math.sin(i * 1.7))), hedge, puff=0.4, lumps=1.2)


def grey():
    """No source. The light is simply there."""
    world((0.8, 0.82, 0.82), 0.5)
    # Outside there is nothing at all.
    void = glow("void", (0.8, 0.83, 0.83), 0.62)
    for frame, u, z, d in ((RIGHT, (-0.6, 2.9), (-0.3, 2.6), -0.75), (BACK, (0.8, 3.6), (0.3, 2.9), -0.95), (LEFT, (2.9, 4.9), (-0.3, 2.6), -0.6)):
        frame.box("void", u, (d - 0.02, d), z, void, 0).lightgroup = "still"
    lamp("above", "AREA", (0, 2.4, 2.6), 165, (0.93, 0.97, 1.0), "still", shape="RECTANGLE", size=6.5, size_y=5)
    lamp("front", "AREA", (0, -2.2, 1.7), 45, (0.95, 0.97, 1.0), "still", turn=(math.radians(90), 0, 0), shape="RECTANGLE", size=6, size_y=2.4)
    for n, frame, u, z, s, w in (("door", RIGHT, 0.8, 1.0, (0.95, 1.9), 85), ("bay", BACK, 2.2, 1.65, (1.5, 1.5), 90)):
        at = frame.world(u, -0.6, z)
        lamp(n, "AREA", at, w, (0.93, 0.97, 1.0), "still", turn=facing(at, frame.world(u, 1, z - 0.1)), shape="RECTANGLE", size=s[0], size_y=s[1])


def facing(a, b):
    return (Vector(b) - Vector(a)).to_track_quat("-Z", "Y").to_euler()


def camera(view):
    spec = LAYOUT["cameras"][view]
    data = bpy.data.cameras.new(view)
    data.sensor_width, data.sensor_fit = 36, "HORIZONTAL"
    data.lens = spec["focal"] / 1920 * 36
    data.shift_y = (spec["horizon"] - 540) / 1920
    data.clip_start = 0.03
    obj = bpy.data.objects.new(view, data)
    obj.location = spec["position"]
    x, y = spec["facing"]
    obj.rotation_euler = (math.radians(90), 0, math.atan2(-x, y))
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.scene.camera = obj
