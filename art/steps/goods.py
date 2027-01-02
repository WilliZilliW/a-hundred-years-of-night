"""What the carrier has brought. It lies on the table, and it is drawn for the hand from the same models."""

import math
import random

from kit import cloth, plain, wood
from mathutils import Vector


def hammer(floor, alone=False):
    """Long enough to be held with both hands. Along x, with its head at the far end. `alone`: with nothing round it to mirror."""
    steel = plain("hammer-head", (0.075, 0.073, 0.072), 0.38, 0.8, 0.2) if not alone else plain("hammer-alone", (0.2, 0.195, 0.19), 0.34, 0.3, 0.2)
    bright = plain("hammer-face", (0.5, 0.5, 0.5), 0.25, 0.9, 0.1) if not alone else plain("hammer-face-alone", (0.62, 0.62, 0.63), 0.3, 0.3, 0.1)
    ash = wood("raw", "z")
    z = 0.019
    # The handle is thinner where the hand has to go round it.
    rows = [(-0.19, 0.0135, 0.0165), (-0.18, 0.016, 0.019), (-0.1, 0.0135, 0.0165), (0.0, 0.011, 0.0145), (0.07, 0.0115, 0.0155), (0.118, 0.0105, 0.0145)]
    sides = 20
    verts, faces = [], []
    for x, thick, wide in rows:
        verts += [(x, wide * math.cos(t), z + thick * math.sin(t)) for t in [k / sides * math.tau for k in range(sides)]]
    for i in range(len(rows) - 1):
        faces += [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k) for k in range(sides)]
    faces += [tuple(range(sides))[::-1], tuple(range((len(rows) - 1) * sides, len(rows) * sides))]
    from kit import mesh

    mesh("hammer-handle", verts, faces, ash, smooth=True).modifiers.new("smooth", "SUBSURF").levels = 2
    floor.box("hammer-eye", (0.1, 0.136), (-0.017, 0.019), (z - 0.015, z + 0.015), steel, 0.005)
    floor.lathe("hammer-neck", (0.118, -0.052, z), [(0.0165, 0), (0.0165, 0.012), (0.0115, 0.02), (0.0125, 0.04)], steel, 24, "y")
    floor.lathe("hammer-face", (0.118, -0.054, z), [(0.0145, 0), (0.0163, 0.0025)], bright, 24, "y")
    for side in (-1, 1):
        # Two claws, to take out again what one has driven in.
        arc = [(0.118 + side * (0.008 + 0.0035 * t), 0.016 + 0.058 * t, z + 0.004 - 0.021 * t * t) for t in [k / 9 for k in range(10)]]
        for (a, b), t in zip(zip(arc, arc[1:]), [k / 9 for k in range(9)]):
            floor.beam("claw", a, b, 0.0125 - 0.005 * t, 0.013 - 0.0085 * t, steel, 0.001)


def nail(floor, at, turn, mat, long=0.1, lift=0.0):
    x, y, z = at
    way = Vector((math.cos(turn), math.sin(turn), lift))
    p = Vector((x, y, z))
    floor.rod("nail", tuple(p), tuple(p + way * long * 0.93), 0.0024, mat, 8)
    floor.rod("nail-point", tuple(p + way * long * 0.92), tuple(p + way * long), 0.0012, mat, 6)
    floor.rod("nail-head", tuple(p - way * 0.0025), tuple(p), 0.0056, mat, 12)


def nails(floor, count, spread, seed, alone=False, turn=0.3, high=0.02):
    steel = plain("nail-steel", (0.13, 0.13, 0.135), 0.4, 0.85, 0.2) if not alone else plain("nail-alone", (0.34, 0.34, 0.36), 0.36, 0.3, 0.2)
    rng = random.Random(seed)
    for i in range(count):
        t = turn + rng.gauss(0, 0.4) + (math.pi if rng.random() < 0.35 else 0)
        x, y = rng.gauss(0, spread), rng.gauss(0, spread * 0.6)
        near = math.exp(-((x / spread) ** 2 + (y / spread / 0.6) ** 2) * 0.7)
        nail(floor, (x - 0.05 * math.cos(t), y - 0.05 * math.sin(t), 0.004 + high * near * rng.random()), t, steel, lift=rng.uniform(-0.03, 0.05) * near)


def nails_in_a_bag(floor):
    """Two pounds. The bag has been opened at the neck, and lies down."""
    linen = cloth("nail-bag", (0.36, 0.31, 0.22), 230)
    grid = []
    for j in range(25):
        t = j / 24
        row = []
        for i in range(41):
            a = i / 40 * math.tau
            r = (0.052 * math.sin(min(t * 1.5, 1) * math.pi / 2) ** 0.6) * (1 - 0.22 * max(0, t - 0.6) / 0.4)
            fold = 1 + 0.09 * math.sin(a * 7 + 2 * t) * t
            low = max(r * fold * math.sin(a) * 0.72, -0.029)
            row.append((0.085 - 0.14 * t, r * 1.15 * fold * math.cos(a), 0.031 + low))
        grid.append(row)
    floor.sheet("nail-bag", grid, linen, 0.0016)
    steel = plain("nail-steel", (0.13, 0.13, 0.135), 0.4, 0.85, 0.2)
    rng = random.Random(3)
    for i in range(34):
        t = math.pi + rng.gauss(0, 0.28)
        x = rng.uniform(-0.05, 0.05)
        out = max(0.0, 0.03 - x) * 0.5
        nail(floor, (x, rng.gauss(0, 0.017 + out * 0.6), 0.007 + rng.random() * 0.03 * max(0.15, (x + 0.05) * 9)), t, steel, lift=rng.uniform(-0.04, 0.02))
