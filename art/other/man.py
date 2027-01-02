"""The one who sits in the chair. He is seen from behind, and his face is never made."""

import math

import bpy
from hound import flesh
from kit import cloth, plain, rough
from mathutils import Matrix, Vector


def put(name, limbs, mat, size=0.012):
    data = flesh(name, limbs, size)
    data.materials.clear()
    data.materials.append(mat)
    for f in data.polygons:
        f.use_smooth = True
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def seated(pivot, angle, level=0.52):
    """He is built facing +y over the middle of his chair, whose seat is at `level`, and then turned with it."""
    cx, cy = pivot
    before = set(bpy.data.objects)
    coat = cloth("his-coat", (0.2, 0.17, 0.13), 130)
    s = level
    body = [
        # His back is round, and he has sunk a little to the left.
        [((0.0, -0.05, s + 0.06), 0.16), ((-0.01, -0.1, s + 0.24), 0.165), ((-0.02, -0.12, s + 0.42), 0.17), ((-0.03, -0.1, s + 0.56), 0.13)],
        [((-0.2, -0.09, s + 0.53), 0.082), ((-0.1, -0.11, s + 0.57), 0.085), ((0.06, -0.11, s + 0.58), 0.085), ((0.17, -0.09, s + 0.55), 0.082)],
        # Upper arms, and forearms that lie on the arms of the chair.
        [((-0.22, -0.08, s + 0.5), 0.07), ((-0.285, -0.05, s + 0.34), 0.062), ((-0.305, 0.0, s + 0.19), 0.058)],
        [((-0.305, 0.0, s + 0.185), 0.054), ((-0.305, 0.14, s + 0.178), 0.048), ((-0.3, 0.25, s + 0.172), 0.045)],
        [((0.19, -0.08, s + 0.52), 0.07), ((0.275, -0.05, s + 0.35), 0.062), ((0.305, 0.0, s + 0.19), 0.058)],
        [((0.305, 0.0, s + 0.185), 0.054), ((0.305, 0.14, s + 0.178), 0.048), ((0.3, 0.25, s + 0.172), 0.045)],
        # The skirts of the coat.
        [((-0.12, -0.02, s + 0.05), 0.11), ((-0.13, 0.16, s + 0.06), 0.1)],
        [((0.12, -0.02, s + 0.05), 0.11), ((0.13, 0.16, s + 0.06), 0.1)],
    ]
    put("his-coat", body, coat)
    legs = []
    for side in (-1, 1):
        legs.append([((side * 0.11, 0.1, s + 0.06), 0.085), ((side * 0.13, 0.42, s + 0.08), 0.068), ((side * 0.13, 0.46, s + 0.04), 0.06), ((side * 0.12, 0.44, s - 0.2), 0.05), ((side * 0.12, 0.43, 0.1), 0.042)])
        legs.append([((side * 0.12, 0.4, 0.05), 0.045), ((side * 0.125, 0.56, 0.035), 0.038)])
    put("his-legs", legs, cloth("his-trousers", (0.03, 0.028, 0.028), 170))
    skin = plain("his-skin", (0.42, 0.27, 0.19), 0.6, 0, 0.1)
    for side in (-1, 1):
        x = side * 0.3
        palm = [[((x, 0.3, s + 0.17), 0.032), ((x, 0.36, s + 0.168), 0.034)]]
        # The fingers hang over the end of the arm, as they do on a man who is asleep.
        for k in range(4):
            f = x - 0.03 + 0.02 * k
            palm.append([((f, 0.38, s + 0.168), 0.0115), ((f, 0.43, s + 0.155), 0.0105), ((f, 0.447, s + 0.115 - 0.006 * (k % 2)), 0.0095)])
        palm.append([((x - side * 0.03, 0.34, s + 0.165), 0.0125), ((x - side * 0.055, 0.39, s + 0.155), 0.011)])
        put("his-hand", palm, skin, 0.006)
    # His head has gone forward and a little to one side.
    lean = Matrix.Translation((-0.03, -0.07, s + 0.66)) @ Matrix.Rotation(math.radians(-13), 4, "X") @ Matrix.Rotation(math.radians(-7), 4, "Y")
    on = lambda p: tuple(lean @ Vector(p))
    put("his-neck", [[(on((0, -0.01, -0.08)), 0.056), (on((0, 0.0, 0.02)), 0.053)]], skin)
    put("his-head", [[(on((0, 0.02, 0.09)), 0.07), (on((0, 0.0, 0.15)), 0.088), (on((0, -0.01, 0.19)), 0.08)], [(on((0, 0.05, 0.05)), 0.055), (on((0, 0.07, 0.1)), 0.06)]], skin, 0.009)
    for side in (-1, 1):
        put("his-ear", [[(on((side * 0.083, 0.015, 0.1)), 0.012), (on((side * 0.092, 0.005, 0.135)), 0.013)]], skin, 0.005)
    hair(on)
    # A collar, standing up behind.
    collar = []
    for j in range(5):
        collar.append([on((0.082 * math.sin(a) * (1 + 0.05 * j), 0.005 - 0.078 * math.cos(a) * (1 + 0.05 * j), -0.07 + 0.016 * j + 0.006 * math.cos(a))) for a in [math.radians(-125 + 250 * i / 30) for i in range(31)]])
    from kit import Frame

    Frame().sheet("his-collar", collar, coat, 0.009)
    bpy.context.view_layer.update()
    move = Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(angle, 4, "Z")
    made = set(bpy.data.objects) - before
    for o in made:
        o.matrix_world = move @ o.matrix_world
    return made


def hair(on):
    """It wants cutting. As in any figure of stone, it is one piece with furrows in it."""
    mat = cloth("his-hair", (0.2, 0.19, 0.17), 60)
    limbs = [[(on((0, -0.005, 0.17)), 0.098), (on((0, -0.03, 0.12)), 0.09), (on((0, -0.045, 0.085)), 0.07)]]
    # Locks from the crown, down to the collar and over the ears.
    for k in range(15):
        a = math.radians(-118 + 236 * k / 14)
        side, back = math.sin(a), -math.cos(a)
        low = 0.052 + 0.014 * (k % 2) + 0.03 * (1 - math.cos(a)) / 2
        limbs.append([(on((0.05 * side, 0.05 * back, 0.262)), 0.016), (on((0.094 * side, 0.1 * back, 0.19)), 0.0165), (on((0.1 * side, 0.108 * back, 0.1)), 0.015), (on((0.092 * side, 0.1 * back, low)), 0.009)])
    put("his-hair", limbs, mat, 0.008)
