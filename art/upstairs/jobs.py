"""The list of pictures of the rooms upstairs: every view in every time, and every part that can change.

python3 art/upstairs/jobs.py <folder> [samples]   writes <folder>/jobs-*.json
"""

import json
import pathlib
import sys

import borrow

measure = borrow.study("jobs")
measure.LAYOUT = borrow.LAYOUT
region = measure.region
WHOLE = [0, 0, 1920, 1080]
LIGHTS = {"now": ["still", "a", "a2"], "before": ["still", "a"], "later": ["still"]}

# part of the picture: (wall, u, d, z)
SPACES = {
    "window": ("back", (1.2, 2.6), (-0.02, 0.06), (0.62, 2.2)),
    "broken": ("back", (0.9, 4.0), (0, 1.75), (0, 2.25)),
    "ends": ("back", (1.35, 2.45), (-0.3, 0.06), (0.74, 0.95)),
    "sack": ("back", (0.2, 1.4), (0.0, 0.62), (0, 0.95)),
    "box": (None, (-1.02, -0.22), (2.85, 3.5), (0, 0.46)),
    "trench": (None, (-2.0, -1.2), (5.0, 5.9), (-4.9, -4.05)),
    "coping": ("parapet", (1.0, 6.3), (-0.5, 0.2), (0, 1.2)),
    "word": ("parapet", (1.1, 6.3), (0, 0.02), (0.28, 0.82)),
    "lump": (None, (99.66, 99.9), (4.1, 4.4), (0.88, 1.02)),
}
# time -> part -> value -> facts. The order is the order of painting, from far to near.
CHANGES = {
    "now": {
        "window": {v: {"window": v} for v in ("leaves", "eyes", "torn")},
        "ends": {"true": {"ends": True}},
        "sack": {"false": {"sack": False}},
        "pipe": {v: {"pipe": v} for v in ("loose", "gone")},
        "coping": {v: {"coping": v} for v in ("door", "gap")},
    },
    "before": {
        # Bare: the box has gone as well, and the shadow behind it with it.
        "sack": {"false": {"sack": False}, "bare": {"sack": False, "box": False}},
        "box": {"false": {"box": False}},
        "trench": {"rose": {"trench": "rose"}},
        "word": {"door": {"word": "door"}},
        "lump": {"false": {"lump": False}},
    },
    "later": {
        "window": {"stems": {"window": "stems"}},
        "pipe": {"thicket": {"pipe": "thicket"}},
        "coping": {"door": {"coping": "door"}},
    },
}
# What can be seen in each view.
SEEN = {"bedroom": {"window", "ends", "sack", "box"}, "ledge": {"pipe", "trench"}, "roof": {"coping", "word", "lump"}}


def jobs(samples):
    for time, parts in CHANGES.items():
        for view, seen in SEEN.items():
            where = {"where": view}
            yield {"name": f"{view}-{time}", "view": view, "time": time, "facts": where, "samples": samples}
            for part, values in parts.items():
                if part not in seen:
                    continue
                for value, facts in values.items():
                    space = "broken" if (time, part) == ("later", "window") else part
                    # The pipe and the rose are all over the wall.
                    area = WHOLE if part == "pipe" else region(view, *SPACES[space])
                    if value == "bare":
                        box = region(view, *SPACES["box"])
                        area = [*map(min, area[:2], box[:2]), *map(max, area[2:], box[2:])]
                    if area:
                        yield {"name": f"{view}-{time}-{part}-{value}", "view": view, "time": time, "facts": {**facts, **where}, "samples": samples, "region": area, "crop": True, "part": part, "value": value}


if __name__ == "__main__":
    folder = pathlib.Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    every = list(jobs(int(sys.argv[2]) if len(sys.argv) > 2 else 96))
    (folder / "jobs.json").write_text(json.dumps(every))
    # Two halves, so that one can prepare on the processor while the other renders. Only here the lights are named.
    for half in (0, 1):
        (folder / f"jobs-{half}.json").write_text(json.dumps([{**j, "lights": LIGHTS[j["time"]]} for j in every[half::2]]))
    area = sum((j["region"][2] - j["region"][0]) * (j["region"][3] - j["region"][1]) if "region" in j else 1920 * 1080 for j in every)
    print(len(every), "pictures,", round(area / 1920 / 1080, 1), "full frames")
