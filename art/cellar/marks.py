"""The three marks: a stone laid on a stone, a flame, an empty ring. They are on the dial of the clock as well."""

import math

from kit import plain
from shell import flame_mark


def line(frame, points, u, d, z, size, wide, mat):
    for (a, b), (c, e) in zip(points, points[1:]):
        frame.beam("mark", (u + a * size, d, z + b * size), (u + c * size, d, z + e * size), wide, 0.006, mat, 0)


def cut():
    return plain("cut", (0.03, 0.026, 0.022), 1.0)


def pair(frame, u, d, z, size, wide=0.006):
    """`size` is half the height, as for the flame."""
    box = lambda x, low, high: [(-x, low), (x, low), (x * 0.94, high), (-x * 0.94, high), (-x, low)]
    line(frame, box(1.15, -0.85, 0.0), u, d, z, size, wide, cut())
    line(frame, box(0.78, 0.1, 0.85), u, d, z, size, wide, cut())


def ring(frame, u, d, z, size, wide=0.006):
    line(frame, [(math.cos(t), math.sin(t)) for t in [i / 40 * math.tau for i in range(41)]], u, d, z, size, wide, cut())


def flame(frame, u, d, z, size, wide=0.006):
    if wide <= 0.006:
        flame_mark(frame, u, d, z, size)
        return
    points = []
    for i in range(25):
        t = i / 24 * math.tau
        y = math.cos(t)
        points.append((0.5 * math.sin(t) * (1 - 0.42 * y) * (1 if y < 0.2 else max(0.0, 1 - (y - 0.2) * 0.75)), y))
    line(frame, [p for i, p in enumerate(points) if i == 0 or math.dist(p, points[i - 1]) > 1e-3], u, d, z, size, wide, cut())
