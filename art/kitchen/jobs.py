"""The list of pictures of the kitchen: every view in every time, and every part that can change.

python3 art/kitchen/jobs.py <folder> [samples]   writes <folder>/jobs-*.json
"""

import json
import pathlib
import sys

import borrow

measure = borrow.study("jobs")
measure.LAYOUT = borrow.LAYOUT
region = measure.region

# part of the picture: (wall, u, d, z)
SPACES = {
    "wall": ("back", (3.4, 4.9), (0, 0.02), (0.5, 2.2)),
    "pencil": ("back", (4.25, 4.7), (0.05, 0.42), (0.7, 0.8)),
    "door": ("back", (-0.05, 1.95), (0, 0.95), (0, 1.35)),
    "burst": ("back", (-0.1, 1.9), (-0.9, 1.6), (0, 2.1)),
    "bolts": ("right", (0.78, 1.32), (0, 0.13), (0.45, 1.72)),
    "window": ("right", (1.24, 2.12), (0, 0.5), (0, 0.88)),
    "bell": ("right", (0.5, 1.0), (0, 0.25), (1.98, 2.56)),
    "back": ("right", (-0.1, 1.4), (-0.1, 1.05), (0, 2.1)),
    "night": ("right", (-0.1, 2.5), (-0.1, 1.25), (0, 2.1)),
    "post": (None, (-1.75, 3.25), (3.4, 5.3), (0, 1.5)),
    "chair": (None, (-1.75, 1.1), (3.9, 5.3), (0, 1.45)),
    "hers": (None, (0.15, 1.15), (3.95, 4.85), (0, 1.14)),
    "chairs": (None, (-0.5, 0.45), (3.95, 4.8), (0, 1.12)),
    "table": (None, (0.5, 1.3), (1.5, 2.2), (0.76, 0.98)),
    "point": (None, (-0.02, 0.56), (1.38, 1.78), (0.76, 0.9)),
    "basin": (None, (-1.85, -0.85), (2.1, 3.1), (0, 0.2)),
    "plate": ("right", (1.85, 2.75), (0, 1.05), (0, 1.85)),
    "bar": ("larder", (0.7, 1.85), (-0.3, 0.56), (0.8, 2.0)),
    "ladle": ("larder", (0.32, 0.98), (0.14, 0.46), (0.84, 0.97)),
}

# The night that Hester slept through. Nothing else in the room can look different then.
SECOND = {"wall": "framed", "door": "barred", "bell": "hung", "chair": "bare"}
WHOLE = [0, 0, 1920, 1080]
BELL = {v: {"bell": v} for v in ("wire", "hung")}
# time -> part -> value -> facts. The order is the order of painting, from far to near.
CHANGES = {
    "now": {
        "wall": {"framed": {"wall": "framed"}},
        "door": {v: {"door": v} for v in ("seated", "closed", "barred")},
        "bolts": {"home": {"bolts": "home"}},
        "bell": BELL,
        "back": {v: {**SECOND, "back": v, "bolts": "home"} for v in ("ajar", "in", "outer", "watched", "felt")},
        "chair": {"bare": {"chair": "bare", "door": "barred"}, "hester": {"chair": "hester", "door": "closed"}, "guard": {"chair": "guard", "door": "closed", "bolts": "home"}},
        "basin": {v: {"basin": v, "chair": "hester", "door": "closed"} for v in ("rings", "still")},
        "table": {"two": {"table": "two"}},
    },
    "before": {
        "wall": {"mine": {"wall": "mine"}},
        "bell": BELL,
        "window": {"sagged": {"window": "sagged"}},
        "bar": {"leaded": {"bar": "leaded"}},
        "pencil": {"false": {"pencil": False}},
        "ladle": {"false": {"ladle": False}},
        "point": {"true": {"point": True}},
    },
    "later": {
        "wall": {v: {"wall": v} for v in ("answered", "twelfth")},
        "door": {"standing": {"door": "standing"}},
        "bell": BELL,
        "back": {v: {"back": v} for v in ("open", "guarded")},
        "bar": {"held": {"bar": "held"}},
        "plate": {"false": {"plate": False}},
        "chair": {"two": {"chair": "two"}},
        "basin": {"dry": {"basin": "dry", "chair": "two"}},
    },
}
VIEWS = {
    "now": ("kitchen", "butterydoor", "backdoor", "whitewall"),
    "before": ("kitchen", "backdoor", "whitewall", "buttery"),
    "later": ("kitchen", "whitewall", "buttery"),
}
# The only parts that can be seen in each view, and are large enough to be noticed.
SEEN = {
    "kitchen": {"wall", "door", "bolts", "window", "pencil", "chair", "table", "plate", "basin", "point", "bell", "back"},
    "butterydoor": {"door", "chair"},
    "backdoor": {"wall", "bolts", "window"},
    "whitewall": {"wall", "pencil"},
    "buttery": {"bar", "ladle"},
}


def jobs(samples):
    for time, parts in CHANGES.items():
        for view in VIEWS[time]:
            always = {"inside": True} if view == "buttery" else {}
            yield {"name": f"{view}-{time}", "view": view, "time": time, "facts": always, "samples": samples}
            for part, values in parts.items():
                if part not in SEEN[view]:
                    continue
                for value, facts in values.items():
                    space = {("later", "door"): "burst", ("later", "chair"): "chairs"}.get((time, part), "post" if value == "guard" else "hers" if value == "bare" else "night" if (time, part) == ("now", "back") else part)
                    # Her candle changes the light of the whole room.
                    where = WHOLE if value in ("watched", "felt") else region(view, *SPACES[space])
                    if where:
                        yield {"name": f"{view}-{time}-{part}-{value}", "view": view, "time": time, "facts": {**facts, **always}, "samples": samples, "region": where, "crop": True, "part": part, "value": value}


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
