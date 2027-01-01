"""Puts one place of the seventh chapter together: the shore, the same shore seen the other way, her book, and the leaf.

`where` is the only place that is built, and it has the name of the view.
"""

import math

import borrow  # First of all.
import beach
import bpy
import paper
from kit import lamp, reset

study = borrow.study("room")
facing, world = study.facing, study.world


def camera(view):
    spec = borrow.LAYOUT["cameras"][view]
    data = bpy.data.cameras.new("camera")
    data.sensor_width, data.lens = 36, spec["focal"] / 1920 * 36
    data.shift_y = (spec["horizon"] - 540) / 1920
    data.clip_start, data.clip_end = 0.05, 2000
    obj = bpy.data.objects.new("camera", data)
    obj.location = spec["position"]
    obj.rotation_euler = (math.radians(90 - spec.get("tilt", 0)), 0, 0)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.scene.camera = obj


def build(time, where, **facts):
    reset()
    # There is a great deal to look through in the foam.
    bpy.context.scene.cycles.transparent_max_bounces = 96
    see = {**borrow.LAYOUT["pictured"][time], **facts}
    {"sea": beach.sea, "strand": beach.strand, "novel": paper.novel, "leaves": paper.leaves}[where](see)
    LIGHT[where](see)


def sea_light(see):
    """The round light is behind everything that stands on the shore. Only the mist gives the near sides anything."""
    world((0.42, 0.5, 0.58), 0.26)
    low = lamp("globe", "SUN", (0, 0, 9), 1.5, (0.95, 0.97, 1.0), "still", turn=facing((64, 199, 31.7), (0, 0, 0)))
    low.data.angle = 0.16
    low.visible_glossy = False
    p = (-3.4, -1.2, 3.6)
    lamp("mist", "AREA", p, 46, (0.75, 0.85, 1.0), "still", turn=facing(p, (-0.4, 5.0, 0.3)), shape="DISK", size=4)


def strand_light(see):
    world((0.4, 0.47, 0.56), 0.3)
    low = lamp("globe", "SUN", (0, 0, 9), 1.7, (0.95, 0.97, 1.0), "still", turn=facing((70, -199, 46), (100, 5, 0)))
    low.data.angle = 0.16


def book_light(see):
    world((0.5, 0.57, 0.64), 0.35)
    p = (200.5, 0.75, 0.8)
    lamp("globe", "AREA", p, 7.5, (0.96, 0.97, 1.0), "still", turn=facing(p, (200, 0, 0)), shape="DISK", size=0.35)


def leaf_light(see):
    """An overcast morning, with nobody in it."""
    world((0.66, 0.72, 0.78), 0.7)
    p = (299.35, 0.7, 0.75)
    lamp("day", "AREA", p, 10, (0.97, 0.98, 1.0), "still", turn=facing(p, (300, 0, 0)), shape="DISK", size=0.6)


LIGHT = {"sea": sea_light, "strand": strand_light, "novel": book_light, "leaves": leaf_light}
