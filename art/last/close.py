"""The lock on the cellar door, as close as anybody would want to be to it."""

import math
import random

import bpy
from kit import iron, place, plain
from shapes import nails
from shell import LEFT


def lock(key):
    """`key`: none, in (its bit hangs down in the keyhole), turned (only the end of the shaft fills the round part) or needle."""
    u, _, _ = place("cellarDoor")
    for o in list(bpy.data.objects):
        if o.name.split(".")[0] in ("great-lock", "lock-hole", "lock-nails", "scratch"):
            bpy.data.objects.remove(o)
    metal, hole = iron(), plain("hole", (0.0008, 0.0008, 0.0008), 1.0)
    a, b, low, high = u[0] + 0.02, u[0] + 0.25, 0.885, 1.075
    x, y = u[0] + 0.12, 0.985
    # A box of iron, forged in one piece with its rim. It was made for a much larger door.
    LEFT.box("great-lock", (a, b), (0.028, 0.07), (low, high), metal, 0.006, rough=0.0015)
    for q, r in (((a - 0.004, b + 0.004), (low - 0.004, low + 0.014)), ((a - 0.004, b + 0.004), (high - 0.014, high + 0.004)), ((a - 0.004, a + 0.014), (low, high)), ((b - 0.014, b + 0.004), (low, high))):
        LEFT.box("lock-rim", q, (0.03, 0.0765), r, metal, 0.004, rough=0.0012)
    nails(LEFT, "lock-nails", [(a + 0.007 + (b - a - 0.014) * i, 0.0765, low + 0.005 + (high - low - 0.01) * j) for i in (0, 0.5, 1) for j in (0, 1)], 0.0085, metal)
    # The plate round the keyhole has been worn bright by three hundred years of thumbs.
    bright = plain("worn-iron", (0.2, 0.185, 0.165), 0.3, 0.9, 0.35)
    LEFT.lathe("lock-plate", (x, 0.07, y), [(0.036, 0), (0.0345, 0.003), (0.03, 0.0042), (0.001, 0.0042)], bright, 40, "y").scale.y = -1
    face = 0.0747
    LEFT.lathe("lock-hole", (x, face, y + 0.006), [(0.0095, 0), (0.001, 0.0002)], hole, 28, "y").scale.y = -1
    LEFT.box("lock-slot", (x - 0.0038, x + 0.0038), (face - 0.0005, face + 0.00015), (y - 0.022, y + 0.004), hole, 0)
    scratches(x, y)
    if key == "none":
        return
    if key == "needle":
        needle(x, face, y)
        return
    old = plain("old-key", (0.17, 0.15, 0.13), 0.36, 0.85, 0.3)
    # It is the end of a key, seen from the wrong side: a pipe, and the bit.
    LEFT.lathe("key-end", (x, face, y + 0.006), [(0.0077, 0), (0.0075, 0.0012), (0.0046, 0.0013), (0.0044, 0.0003), (0.001, 0.0002)], old, 24, "y").scale.y = -1
    if key == "in":
        LEFT.box("key-bit", (x - 0.0027, x + 0.0027), (face - 0.0004, face + 0.0011), (y - 0.0195, y - 0.001), old, 0.0006)


def needle(x, face, y):
    """One of Hester's. It has gone in as far as it goes, and there it stays. It is steel, with a knob of black wood."""
    steel, knob = plain("needle", (0.46, 0.44, 0.41), 0.22, 0.95, 0.1), plain("needle-knob", (0.02, 0.014, 0.01), 0.3, 0, 0.1)
    foot, head = (x, face - 0.03, y + 0.0095), (x + 0.052, face + 0.125, y - 0.034)
    LEFT.rod("needle", foot, head, 0.0017, steel, 16)
    LEFT.lathe("needle-knob", (head[0], head[1], head[2] - 0.0048), [(0.0006, 0), (0.0034, 0.001), (0.0048, 0.0048), (0.0034, 0.0086), (0.0006, 0.0096)], knob, 20)


def scratches(x, y):
    """Somebody has missed the hole a good many times, in the dark, and not from drink."""
    rng = random.Random(12)
    pale = plain("scratch", (0.3, 0.28, 0.25), 0.35, 0.8, 0.2)
    for _ in range(34):
        a, r = rng.uniform(0, math.tau), rng.uniform(0.0115, 0.021)
        p = (x + r * math.cos(a), 0.0743, y + r * math.sin(a))
        long, way = rng.uniform(0.003, 0.009), a + rng.uniform(-1.1, 1.1)
        LEFT.beam("lock-scratch", p, (p[0] + long * math.cos(way), 0.0743, p[2] + long * math.sin(way)), 0.0004, 0.0004, pale, 0)
