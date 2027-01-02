"""The list of pictures to render: every view in every time, and every part that can change.

python3 art/study/jobs.py <folder> [samples]   writes <folder>/jobs-*.json
"""

import json
import math
import pathlib
import sys

LAYOUT = json.loads((pathlib.Path(__file__).resolve().parents[2] / "src/game/study/layout.json").read_text())


def on_wall(wall, u, d, z):
    w = LAYOUT["walls"][wall]
    (ox, oy), (ax, ay) = w["origin"], w["along"]
    return ox + ax * u + ay * d, oy + ay * u - ax * d, z


def project(view, p):
    """The same as in `src/game/layout.ts`. A camera with a tilt looks down by so many degrees."""
    c = LAYOUT["cameras"][view]
    (cx, cy, cz), (fx, fy) = c["position"], c["facing"]
    level, rise = (p[0] - cx) * fx + (p[1] - cy) * fy, p[2] - cz
    tilt = math.radians(c.get("tilt", 0))
    depth = max(level * math.cos(tilt) - rise * math.sin(tilt), 0.15)
    up = level * math.sin(tilt) + rise * math.cos(tilt)
    right = (p[0] - cx) * fy - (p[1] - cy) * fx
    return 960 + right * c["focal"] / depth, c["horizon"] - up * c["focal"] / depth


def region(view, wall, u, d, z, pad=36):
    """What a box covers on the screen, or None if it is out of sight."""
    points = [(on_wall(wall, a, b, c) if wall else (a, b, c)) for a in u for b in d for c in z]
    points = [project(view, p) for p in points]
    x0, x1 = max(0, min(p[0] for p in points) - pad), min(1920, max(p[0] for p in points) + pad)
    y0, y1 = max(0, min(p[1] for p in points) - pad), min(1080, max(p[1] for p in points) + pad)
    if x1 - x0 < 50 or y1 - y0 < 50:
        return None
    return [int(x0) // 2 * 2, int(y0) // 2 * 2, -int(-x1 // 2) * 2, -int(-y1 // 2) * 2]


# part of the picture: (wall, u, d, z)
SPACES = {
    "door": ("right", (0.05, 1.95), (0, 1.0), (0, 2.12)),
    "floor": ("right", (0.4, 1.3), (0.4, 1.25), (0, 0.2)),
    "wall": ("right", (1.38, 1.95), (0, 0.02), (0.8, 1.6)),
    "pulled": ("right", (1.38, 2.0), (0, 0.62), (0, 1.3)),
    "cabinet": ("back", (2.95, 4.3), (0, 0.98), (0, 2.05)),
    "dial": ("back", (0.26, 0.64), (0.3, 0.34), (1.74, 2.12)),
    "pendulum": ("back", (0.31, 0.59), (0.03, 0.29), (0.86, 1.6)),
    "blind": ("back", (1.35, 3.06), (0, 0.06), (0.75, 2.55)),
    "sideWindow": ("right", (1.98, 2.57), (0, 0.02), (1.13, 1.87)),
    "looseStone": ("right", (-0.42, 0.2), (0.35, 0.9), (0, 0.2)),
    "rug": (None, (-2.8, -1.5), (2.9, 3.85), (0, 0.12)),
    "plate": (None, (-2.35, -1.8), (3.9, 4.35), (0, 0.18)),
    "pot": (None, (1.68, 2.16), (4.76, 5.3), (0, 0.3)),
    "dogOnRug": (None, (-2.9, -1.4), (2.85, 3.85), (0, 0.45)),
    "ashes": (None, (-2.75, -1.55), (2.9, 3.75), (0, 0.2)),
    "dogAtDoor": ("right", (0.3, 1.5), (0.8, 1.9), (0, 1.0)),
    "novel": ("back", (0.95, 1.16), (0, 0.32), (1.08, 1.42)),
    "old": ("left", (3.15, 4.75), (0, 1.2), (0, 2.02)),
    "her": (None, (-2.6, -1.4), (1.7, 2.7), (0, 1.5)),
    "him": (None, (0.95, 2.7), (1.2, 3.0), (0, 1.5)),
    "goods": (None, (-0.25, 0.4), (0.8, 1.15), (0.76, 0.86)),
}
# A braced door can only be seen together with these, so they are in the same picture.
BRACED = {"floor": "stop", "wall": "crack"}
HELD = {"door": "standing", "floor": "stop", "wall": "hollow", "cabinet": "bare", "sideWindow": "dirtyBroken"}

# The pendulum swings in the game, on top of a clock that has none.
# time -> part -> value -> (facts, space). The order is the order of painting, from far to near.
CHANGES = {
    "now": {
        "dial": {"tenPastTwo": {"dial": "tenPastTwo"}},
        "blind": {str(i): {"blind": i} for i in (1, 2, 3)},
        "cabinet": {v: {"cabinet": v} for v in ("full", "empty")},
        "wall": {"crack": {"wall": "crack"}},
        "sideWindow": {v: {"sideWindow": v} for v in ("dark", "near", "face", "broken")},
        "door": {**{f"shut{i}": {"door": f"shut{i}"} for i in (1, 2, 3, 4)}, **{f"{state}{i}": {"door": f"{state}{i}", **BRACED} for state, most in (("boards", 2), ("bare", 3), ("taken", 1)) for i in range(most + 1)}},
        "floor": {"stop": {"floor": "stop"}},
        "rug": {"hollow": {"rug": "hollow"}},
        "plate": {"true": {"plate": True}},
        "pot": {"true": {"pot": True}},
        # The seventh page, on which the room goes away and the dog does not.
        "novel": {"true": {"novel": True}},
        "dog": {"rug": {"dog": "rug"}, "door": {"dog": "door"}, "dust": {"dog": "dust"}},
        # The last night.
        "old": {str(i): {"old": i} for i in (1, 2)},
        "her": {"sits": {"her": "sits"}},
        "him": {"sits": {"him": "sits"}},
        "pendulum": {"away": {"pendulum": False}},
    },
    "before": {
        "looseStone": {"false": {"looseStone": False}},
        "wall": {v: {"wall": v} for v in ("packet", "plain", "blank")},
        "goods": {v: {"goods": v} for v in ("lock", "lone")},
        "floor": {"stop": {"floor": "stop"}},
    },
    "later": {
        "door": {"tilted": {"door": "tilted", "floor": "stop"}, "standing": HELD, "forced": {**HELD, "door": "forced"}},
        "cabinet": {v: {"cabinet": v} for v in ("shoes", "bare")},
        "wall": {v: {"wall": v} for v in ("stain", "hollow")},
        "pendulum": {"away": {"pendulum": False}, "awayHeld": {**HELD, "pendulum": False}},
    },
}
# Too far round the corner, or behind something, in these views.
HIDDEN = {
    "clock": {"cabinet", "wall", "sideWindow", "door", "floor", "rug", "plate", "pot", "looseStone", "dog", "novel", "her", "him", "goods"},
    "cabinet": {"dial", "pendulum", "wall", "sideWindow", "floor", "rug", "plate", "pot", "dog", "novel", "old", "her", "him", "goods"},
    "door": {"dial", "pendulum", "blind", "rug", "plate", "pot", "dog", "novel", "old", "her", "him", "goods"},
    "room": set(),
}
VIEWS = ("room", "door", "cabinet", "clock")
# Partly beside or behind the camera, so that it can not be worked out.
CORNERS = {("clock", "old"): [0, 520, 420, 1080]}
# Nobody looks at the cabinet on the nights on which the door beside it is undone.
NEVER = {"cabinet": ("bare", "taken")}


def jobs(samples):
    for time, parts in CHANGES.items():
        for view in VIEWS:
            yield {"name": f"{view}-{time}", "view": view, "time": time, "samples": samples}
            if (view, time) == ("room", "now"):
                # The days that run past while the clock runs away. Only their light is used.
                yield {"name": "room-now-day", "view": view, "time": time, "facts": {"sky": "day", "sideWindow": "dark"}, "samples": samples, "lights": ["day"]}
            for part, values in parts.items():
                if part in HIDDEN[view]:
                    continue
                for value, facts in values.items():
                    if part == "door" and value.startswith(NEVER.get(view, ("-",))):
                        continue
                    space = "pulled" if time == "before" and part == "wall" else part
                    space = {"rug": "dogOnRug", "door": "dogAtDoor", "dust": "ashes"}[value] if part == "dog" else space
                    where = CORNERS.get((view, part)) or region(view, *SPACES[space])
                    if time == "later" and part == "door":
                        where = [0, 0, 1920, 1080]  # This changes the light of the whole room.
                    if where:
                        yield {"name": f"{view}-{time}-{part}-{value}", "view": view, "time": time, "facts": facts, "samples": samples, "region": where, "crop": True, "part": part, "value": value}


if __name__ == "__main__":
    folder = pathlib.Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    every = list(jobs(int(sys.argv[2]) if len(sys.argv) > 2 else 96))
    (folder / "jobs.json").write_text(json.dumps(every))
    # Two halves, so that one can prepare on the processor while the other renders.
    for half in (0, 1):
        (folder / f"jobs-{half}.json").write_text(json.dumps(every[half::2]))
    area = sum((j["region"][2] - j["region"][0]) * (j["region"][3] - j["region"][1]) if "region" in j else 1920 * 1080 for j in every)
    print(len(every), "pictures,", round(area / 1920 / 1080, 1), "full frames")
