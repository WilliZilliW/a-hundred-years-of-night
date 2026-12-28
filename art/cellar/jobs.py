"""The list of pictures of the great cellar: every view, and every part that can change. There is only one time.

python3 art/cellar/jobs.py <folder> [samples]   writes <folder>/jobs-*.json
"""

import json
import pathlib
import sys

import borrow

measure = borrow.study("jobs")
# `cellarlow` is the first view with the candle on the floor beside the trapdoor.
CAMERAS = {**borrow.LAYOUT["cameras"], "cellarlow": borrow.LAYOUT["cameras"]["cellar"]}
measure.LAYOUT = {**borrow.LAYOUT, "cameras": CAMERAS}
region = measure.region
WHOLE = [0, 0, 1920, 1080]
LIGHTS = ["still", "a", "a2"]

# part of the picture: (wall, u, d, z)
SPACES = {
    "lid": (None, (-0.95, 1.1), (1.8, 3.3), (0, 0.16)),
    "pair": (None, (-0.5, 0.9), (2.1, 3.3), (0, 0.29)),
    "cut": (None, (0.0, 0.18), (2.36, 2.46), (0.02, 0.15)),
    "row": ("right", (0.15, 1.75), (0, 0.4), (0, 0.16)),
}
STONE = {"lid": "one", "row": "second"}
# part -> value -> facts. The order is the order of painting, from far to near.
CHANGES = {
    "now": {
        "row": {"second": {"row": "second"}, "none": {"row": "none"}},
        "lid": {"dust": {"lid": "dust"}, "open": {"lid": "open"}, "one": STONE},
        "pair": {v: {**STONE, "pair": v, "row": "none"} for v in ("askew", "straight")},
        "cut": {"true": {**STONE, "cut": True}},
    }
}
CANDLE = {"cellar": "step", "cellarlow": "lid", "trap": "lid", "stones": "hand"}
# What can be seen in each view.
SEEN = {
    "cellar": {"row": ("second", "none"), "lid": ("dust", "one"), "pair": ("askew", "straight"), "cut": ("true",)},
    "cellarlow": {"row": ("second", "none"), "lid": ("one",), "pair": ("askew", "straight"), "cut": ("true",)},
    "trap": {"row": ("second", "none"), "lid": ("open", "one"), "pair": ("askew", "straight"), "cut": ("true",)},
    "stones": {"row": ("second", "none")},
}


def jobs(samples):
    for view, seen in SEEN.items():
        always = {"candle": CANDLE[view]}
        yield {"name": f"{view}-now", "view": view, "time": "now", "facts": always, "samples": samples}
        for part, values in CHANGES["now"].items():
            for value in seen.get(part, ()):
                where = WHOLE if value == "open" else region(view, *SPACES[part])
                if where:
                    # The cut is only what is different from the stone without it, or it would paint over the stone on top.
                    over = {"over": {"name": f"{view}-now-lid-one", "region": region(view, *SPACES["lid"])}} if part == "cut" else {}
                    yield {"name": f"{view}-now-{part}-{value}", "view": view, "time": "now", "facts": {**values[value], **always}, "samples": samples, "region": where, "crop": True, "part": part, "value": value, **over}


if __name__ == "__main__":
    folder = pathlib.Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    every = list(jobs(int(sys.argv[2]) if len(sys.argv) > 2 else 96))
    (folder / "jobs.json").write_text(json.dumps(every))
    # Two halves, so that one can prepare on the processor while the other renders. Only here the lights are named.
    for half in (0, 1):
        (folder / f"jobs-{half}.json").write_text(json.dumps([{**j, "lights": LIGHTS} for j in every[half::2]]))
    area = sum((j["region"][2] - j["region"][0]) * (j["region"][3] - j["region"][1]) if "region" in j else 1920 * 1080 for j in every)
    print(len(every), "pictures,", round(area / 1920 / 1080, 1), "full frames")
