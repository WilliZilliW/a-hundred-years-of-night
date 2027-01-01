"""The list of pictures of the ravine and of what is under it. There is only one time here.

python3 art/ravine/jobs.py <folder> [samples]   writes <folder>/jobs-*.json
"""

import json
import pathlib
import sys

import borrow

measure = borrow.study("jobs")
measure.LAYOUT = borrow.LAYOUT
region = measure.region
WHOLE = [0, 0, 1920, 1080]
HAND = ["still", "a", "a2"]
ROUND = ["still", "a", "a2", "b", "b2", "fire"]
# What each view is lit by. `src/game/ravine/light.ts` says what these are.
LIGHTS = {"now": {"edge": ["still"], "mouth": HAND, "passage": [*HAND, "b"], "behind": HAND, "narrow": [*HAND, "b"], "pit": ROUND, "above": ROUND}}

# part of the picture: (wall, x, y, z)
SPACES = {
    "ash": (None, (-0.9, 3.6), (11.4, 14.6), (-3.2, 6.2)),
    "edge-rope": (None, (3.2, 6.2), (11.9, 15.9), (-6.0, 1.9)),
    "edge-dog": (None, (-2.5, -0.5), (2.9, 4.2), (-0.2, 1.15)),
    "mouth-rope": (None, (100.0, 101.75), (-1.1, 0.6), (-0.35, 5.2)),
    "mouth-dog": (None, (98.9, 101.5), (-1.0, 1.2), (0.0, 3.2)),
    "passage-dog": (None, (198.9, 200.5), (3.9, 5.6), (-0.02, 1.15)),
    "passage-candle": (None, (200.7, 201.35), (1.95, 2.6), (1.2, 1.9)),
    "behind-eyes": (None, (299.7, 300.1), (6.4, 6.6), (0.55, 0.8)),
    "narrow-candle": (None, (499.2, 499.8), (1.9, 2.5), (1.2, 1.9)),
}
WET = {v: {"water": v} for v in ("thread", "sheet", "high")}
HIGH = {"high": {"water": "high"}}
HELD = {"true": {"hand": True}}
# part -> value -> the views in which it can be seen. The order is the order of painting, from far to near.
CHANGES = {
    "edge": {"water": HIGH, "ash": {"false": {"ash": False}}, "rope": {"down": {"rope": "down"}}, "dog": {v: {"dog": v} for v in ("here", "safe")}},
    "mouth": {"water": HIGH, "rope": {"down": {"rope": "down"}, "in": {"rope": "in", "water": "high"}}, "dog": {v: {"dog": v, "water": "high"} for v in ("here", "tied")}, "hand": HELD},
    "passage": {"water": WET, "dog": {"here": {"dog": "here"}}, "candle": {"true": {"candle": True}}, "hand": HELD},
    "behind": {"water": WET, "eyes": {"true": {"eyes": True}}, "hand": HELD},
    "pit": {"water": WET, "hand": HELD},
    "narrow": {"candle": {"true": {"candle": True}}, "hand": HELD},
    "above": {},
}
# Parts that are only ever seen on top of another one.
OVER = {("mouth", "rope", "in"): "water-high", ("mouth", "dog", "here"): "water-high", ("mouth", "dog", "tied"): "water-high"}
# The hand with its sleeve, in every view. What it throws a shadow on is the same with and without it.
HAND_BOX = [1180, 560, 1920, 1080]


def jobs(samples):
    for view, parts in CHANGES.items():
        here = {"view": view, "time": "now", "samples": samples}
        yield {"name": f"{view}-now", "facts": {"where": view}, **here}
        for part, values in parts.items():
            for value, facts in values.items():
                space = SPACES.get(f"{view}-{part}") or SPACES.get(part)
                area = HAND_BOX if part == "hand" else region(view, *space) if space else WHOLE
                job = {"name": f"{view}-now-{part}-{value}", "facts": {**facts, "where": view}, **here, "region": area, "crop": True, "part": part, "value": value}
                if (view, part, value) in OVER:
                    job["over"] = {"name": f"{view}-now-{OVER[view, part, value]}", "region": WHOLE}
                yield job


if __name__ == "__main__":
    folder = pathlib.Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    every = list(jobs(int(sys.argv[2]) if len(sys.argv) > 2 else 96))
    (folder / "jobs.json").write_text(json.dumps(every))
    # Two halves, so that one can prepare on the processor while the other renders. Only here the lights are named.
    for half in (0, 1):
        (folder / f"jobs-{half}.json").write_text(json.dumps([{**j, "lights": LIGHTS["now"][j["view"]]} for j in every[half::2]]))
    area = sum((j["region"][2] - j["region"][0]) * (j["region"][3] - j["region"][1]) if "region" in j else 1920 * 1080 for j in every)
    print(len(every), "pictures,", round(area / 1920 / 1080, 1), "full frames")
