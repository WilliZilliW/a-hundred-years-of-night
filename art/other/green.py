"""The other house: every room that there is at home, in one kind of stone that glows and fades.

`use(folder)` has to come before any room is imported. From then on every material that is finished comes out as stone,
whatever it was meant to be, and only its lightness is left of its colour.
"""

import importlib
import math
import pathlib
import sys

ART = pathlib.Path(__file__).resolve().parent.parent
HERE = ART / "other"


class Stone:
    """Off for the few things that are not of this house."""

    on = True
    # How much of the light comes out of the stone by itself.
    glow = 1.0


def use(folder):
    """Puts the scripts of one room before all others, and turns what they make into stone. Returns its `room`."""
    for place in (HERE, ART / "study", ART / folder):
        if str(place) in sys.path:
            sys.path.remove(str(place))
        sys.path.insert(0, str(place))
    if folder != "study":
        importlib.import_module("borrow")
    import kit

    petrify(kit)
    return importlib.import_module("room")


def petrify(kit):
    plainly, shine = kit.Nodes.finish, kit.glow

    def finish(self, colour, rough=0.6, height=None, strength=0.3, distance=0.01, metal=0.0, **principled):
        if not Stone.on:
            return plainly(self, colour, rough, height, strength, distance, metal, **principled)
        light = self.node("ShaderNodeRGBToBW", {0: colour}).outputs[0]
        p = self.geo.outputs["Position"]
        cloud = self.noise(p, 0.8, 5, 0.6, 1.2)
        # A few long veins, and only in some places.
        vein = self.math("ABSOLUTE", self.math("SUBTRACT", self.noise(p, 1.1, 6, 0.55, 1.5), 0.5))
        there = self.value(self.noise(p, 0.9, 3, 0.5), 0.5, 0.66)
        vein = self.math("MULTIPLY", self.value(vein, 0.0, 0.014, 1.0, 0.0), there)
        # Dark things are still darker than light ones, but no thing is black, and none is white.
        tone = self.math("ADD", self.math("MULTIPLY", self.math("POWER", light, 0.42), 0.82), self.math("MULTIPLY", self.math("SUBTRACT", cloud, 0.5), 0.36))
        c = self.ramp(tone, (0.06, (0.004, 0.018, 0.013)), (0.34, (0.014, 0.072, 0.048)), (0.62, (0.045, 0.185, 0.122)), (0.95, (0.2, 0.44, 0.32)))
        c = self.mix(self.math("MULTIPLY", vein, 0.5), c, (0.16, 0.42, 0.3))
        # It is brightest where the stone is thin: along every edge.
        inside = self.node("ShaderNodeAmbientOcclusion", {"Distance": 0.02}, samples=8, inside=True, only_local=True).outputs["AO"]
        edge = self.math("SUBTRACT", 1.0, inside, clamp=True)
        patch = self.value(cloud, 0.46, 0.8)
        shines = self.math("ADD", 0.008, self.math("ADD", self.math("MULTIPLY", patch, 0.045), self.math("MULTIPLY", self.math("MULTIPLY", edge, edge), 0.085)))
        shines = self.math("ADD", shines, self.math("MULTIPLY", vein, 0.06))
        # What lies deep in a corner gives nothing of itself.
        deep = self.node("ShaderNodeAmbientOcclusion", {"Distance": 0.5}, samples=6).outputs["AO"]
        shines = self.math("MULTIPLY", shines, self.value(deep, 0.15, 0.85, 0.25, 1.0))
        settings = {"Emission Color": (0.1, 0.8, 0.45), "Emission Strength": self.math("MULTIPLY", shines, Stone.glow)}
        rough = self.math("ADD", self.math("MULTIPLY", rough, 0.5), 0.08)
        return plainly(self, c, rough, height, strength * 0.8, distance, 0.0, **settings)

    def glow(name, colour, strength):
        """A flame, a coal, an eye: here they are stone like the rest."""
        return shine(name, colour, strength) if not Stone.on else kit.plain(name, tuple(min(v, 0.6) for v in colour[:3]), 0.4)

    clear = kit.pane

    def pane(kind="night"):
        """Glass does not shine. It is where the stone has been left out."""
        on, Stone.on = Stone.on, False
        try:
            return clear(kind)
        finally:
            Stone.on = on

    kit.Nodes.finish = finish
    kit.glow = glow
    kit.pane = pane
    kit.lit = shine


def relight(lamps):
    """Takes away every light that the room has at home, and puts these in their place."""
    import bpy

    import kit

    for obj in list(bpy.data.objects):
        name = obj.name.split(".")[0]
        if obj.type == "LIGHT":
            bpy.data.objects.remove(obj, do_unlink=True)
        elif obj.type in ("MESH", "FONT"):
            if name in ("coal", "ember", "point", "glow", "charcoal"):
                # Nothing burns here.
                obj.data.materials.clear()
                obj.data.materials.append(kit.plain("dead-coal", (0.03, 0.03, 0.03), 0.5))
            if name in ("carpet", "rag-rug"):
                Stone.glow, before = 0.2 * Stone.glow, Stone.glow
                obj.data.materials.clear()
                obj.data.materials.append(kit.plain("worn", (0.05, 0.045, 0.04), 0.9))
                Stone.glow = before
            if name in ("blind", "roller"):
                # Linen would be the lightest thing in the room, and nobody is to look at that first.
                Stone.glow, before = 0.35 * Stone.glow, Stone.glow
                obj.data.materials.clear()
                obj.data.materials.append(kit.plain("linen-stone", (0.16, 0.14, 0.1), 0.8))
                Stone.glow = before
            # It does not glow and fade everywhere at once. The large walls keep one time, and the things another.
            obj.lightgroup = "a" if max(obj.dimensions) > 2.2 or sum(map(ord, name)) % 2 else "a2"
    lamps()


RED, WARM, COLD = (1.0, 0.13, 0.05), (1.0, 0.5, 0.17), (0.4, 0.95, 0.75)


def red_haze(strength):
    """Deep red above, and lighter where it lies on the plain. It drifts."""
    from kit import Nodes

    on, Stone.on = Stone.on, False
    n = Nodes(f"red-haze-{strength}")
    p = n.geo.outputs["Position"]
    z = n.node("ShaderNodeSeparateXYZ", {0: p}).outputs[2]
    drift = n.noise(n.node("ShaderNodeVectorMath", {0: p, 1: (1.2, 1.2, 4.5)}, operation="MULTIPLY").outputs[0], 1.6, 6, 0.6, 1.4)
    colour = n.mix(n.value(z, 0.7, 2.3), (1.0, 0.17, 0.07), (0.34, 0.035, 0.03))
    colour = n.mix(n.math("MULTIPLY", n.value(drift, 0.42, 0.7), 0.55), colour, (1.0, 0.24, 0.1))
    e = n.node("ShaderNodeEmission", {"Color": colour, "Strength": strength})
    n.tree.links.new(e.outputs[0], n.node("ShaderNodeOutputMaterial").inputs[0])
    Stone.on = on
    return n.mat


def red_pane(frame, u, d, z, strength=0.5):
    """What is outside: no day and no night, but a red haze."""
    e = frame.box("red-haze", u, (d - 0.004, d), z, red_haze(strength), 0)
    e.lightgroup = "fire"
    e.visible_shadow = e.visible_diffuse = False
    return e


def through(room, frame, u, z, d, power, size, to):
    """The same haze, as it falls into a room."""
    from kit import lamp

    at = frame.world(u, d, z)
    lamp("haze", "AREA", at, power, RED, "fire", turn=room.facing(at, frame.world(*to)), shape="RECTANGLE", size=size[0], size_y=size[1])


def overhead(power, at=(0, 1.4, 2.7), size=(5, 4), side=(-4.2, -1.6, 2.3), to=(1.0, 3.6, 0.7)):
    """Just enough to give things a side that is turned away."""
    from kit import lamp
    from mathutils import Vector

    lamp("above", "AREA", at, power * 0.5, COLD, "still", turn=(0, 0, 0), shape="RECTANGLE", size=size[0], size_y=size[1]).visible_glossy = False
    turn = (Vector(to) - Vector(side)).to_track_quat("-Z", "Y").to_euler()
    lamp("beside", "AREA", side, power * 1.9, COLD, "still", turn=turn, shape="RECTANGLE", size=1.3, size_y=1.3).visible_glossy = False


def candle(at, power):
    """Hers, at home. It has no flame here and no stick, and it is the only warm thing in the house."""
    from kit import lamp

    for side, group in ((-0.03, "b"), (0.03, "b2")):
        lamp(f"her-candle-{group}", "POINT", (at[0] + side, at[1], at[2]), power, WARM, group, 0.05)


def arc(a, b, count):
    return [a + (b - a) * i / (count - 1) for i in range(count)]


def turn_about(objects, pivot, angle, axis="Z"):
    from mathutils import Matrix, Vector

    import bpy

    bpy.context.view_layer.update()
    move = Matrix.Translation(Vector(pivot)) @ Matrix.Rotation(angle, 4, axis) @ Matrix.Translation(-Vector(pivot))
    for o in objects:
        o.matrix_world = move @ o.matrix_world


TAU = math.tau

# One of those that sit among the mountains. It sits upright and has the head of a beast.
BEAST = [
    [((0, 0, 0.1), 0.46), ((0, 0.02, 0.5), 0.42), ((0, 0.0, 0.84), 0.33)],
    [((-0.36, -0.02, 0.82), 0.17), ((0.36, -0.02, 0.82), 0.17)],
    [((-0.38, 0, 0.78), 0.14), ((-0.46, -0.16, 0.4), 0.12), ((-0.36, -0.5, 0.2), 0.11)],
    [((0.38, 0, 0.78), 0.14), ((0.46, -0.16, 0.4), 0.12), ((0.36, -0.5, 0.2), 0.11)],
    # It holds its head low, and looks down its long nose.
    [((0, -0.1, 0.98), 0.17), ((0, -0.24, 1.1), 0.165), ((-0.1, -0.5, 0.96), 0.1), ((-0.14, -0.6, 0.88), 0.085)],
    [((-0.1, -0.16, 1.2), 0.06), ((-0.24, -0.08, 1.3), 0.05), ((-0.33, -0.04, 1.33), 0.02)],
    [((0.1, -0.16, 1.2), 0.06), ((0.22, -0.06, 1.33), 0.05), ((0.27, 0.0, 1.43), 0.02)],
    [((-0.24, -0.1, 0.1), 0.24), ((-0.42, -0.7, 0.16), 0.19)],
    [((0.24, -0.1, 0.1), 0.24), ((0.42, -0.7, 0.16), 0.19)],
]
