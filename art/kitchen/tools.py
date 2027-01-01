"""Materials, frames and pens that only the kitchen needs."""

import contextlib

import borrow
import kit

kit.LAYOUT = borrow.LAYOUT  # Before anything is measured.

import shell
from kit import Frame, Nodes, Style, material, plain
from mathutils import Matrix
from shapes import HAND, coat, flat, leaning, lofted, moved, nails, pen, ring, shards  # noqa: F401  The kitchen asks for them here.

BACK, RIGHT, LEFT, FLOOR = shell.BACK, shell.RIGHT, shell.LEFT, shell.FLOOR
LARDER = Frame("larder")


# The buttery as it is seen through its doorway from the kitchen.
BEHIND = moved(LARDER, Matrix.Translation((-2.95, 7.5, 0)))


class Raised(Frame):
    """A surface that lies a little in front of its wall."""

    def __init__(self, wall, out):
        super().__init__(wall)
        self.out = out

    def local(self, u, d, z):
        return super().local(u, d + self.out, z)


@contextlib.contextmanager
def untouched():
    """What is made in here has no dust on it and has not lost its colour, whatever the time is."""
    dust, grey, cache = Style.dust, Style.grey, dict(kit._cache)
    Style.dust = Style.grey = 0.0
    kit._cache.clear()
    try:
        yield
    finally:
        Style.dust, Style.grey = dust, grey
        kit._cache.clear()
        kit._cache.update(cache)


@material
def limewash(kind="old"):
    """`old`: smoked and rubbed by eleven years of cooking. `thick`: coat upon coat, as white as a sheet."""
    n = Nodes(f"limewash-{kind}")
    p = n.geo.outputs["Position"]
    large, small, fine = n.noise(p, 0.9, 6, 0.62, 0.6), n.noise(p, 5, 8, 0.65), n.noise(p, 45, 5, 0.6)
    z = n.node("ShaderNodeSeparateXYZ", {0: p}).outputs[2]
    if kind == "old":
        colour = n.ramp(large, (0.28, (0.17, 0.14, 0.085)), (0.5, (0.27, 0.225, 0.14)), (0.74, (0.36, 0.31, 0.2)))
        smoke = n.value(n.math("ADD", z, n.math("MULTIPLY", large, 1.4)), 2.2, 3.6, 0, 0.82)
        colour = n.mix(smoke, colour, (0.05, 0.036, 0.02))
        rubbed = n.math("SUBTRACT", 1.0, n.value(n.math("ADD", z, n.math("MULTIPLY", small, 0.7)), 0.45, 1.0))
        colour = n.mix(n.math("MULTIPLY", rubbed, 0.6), colour, (0.075, 0.056, 0.034))
        colour = n.mix(n.value(small, 0.57, 0.72, 0, 0.5), colour, (0.12, 0.092, 0.052))
        height = n.math("ADD", n.math("MULTIPLY", small, 0.8), n.math("MULTIPLY", fine, 0.25))
        return n.finish(colour, 0.93, height, 0.35, 0.012)
    # The brush went up and down, and then across.
    down = n.node("ShaderNodeVectorMath", {0: p, 1: (26, 26, 2.2)}, operation="MULTIPLY").outputs[0]
    across = n.node("ShaderNodeVectorMath", {0: p, 1: (2.0, 2.0, 24)}, operation="MULTIPLY").outputs[0]
    brush = n.math("ADD", n.math("MULTIPLY", n.noise(down, 1, 5, 0.6), 0.6), n.math("MULTIPLY", n.noise(across, 1, 5, 0.6), 0.4))
    white = {"thick": ((0.6, 0.57, 0.49), (0.8, 0.78, 0.7)), "thin": ((0.36, 0.32, 0.24), (0.55, 0.51, 0.41)), "flake": ((0.42, 0.42, 0.4), (0.66, 0.66, 0.63))}[kind]
    colour = n.ramp(n.math("ADD", n.math("MULTIPLY", brush, 0.6), n.math("MULTIPLY", large, 0.4)), (0.35, white[0]), (0.62, white[1]))
    return n.finish(colour, 0.95, n.math("ADD", brush, n.math("MULTIPLY", fine, 0.1)), 0.55, 0.012)


def copper():
    return plain("copper", (0.6, 0.23, 0.09), 0.3, 0.95, 0.25) if Style.dust == 0 else plain("old-copper", (0.16, 0.24, 0.19), 0.9, 0, 0.4)


def china():
    return plain("china", (0.6, 0.59, 0.54), 0.22, 0, 0.05)


def lead():
    return plain("new-lead", (0.62, 0.65, 0.7), 0.34, 0.85, 0.08) if Style.dust == 0 else plain("dull-lead", (0.24, 0.25, 0.26), 0.75, 0.3, 0.25)
