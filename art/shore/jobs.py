"""The list of pictures of the seventh chapter: the shore, her book and the torn leaf. There is only one time here.

python3 art/shore/jobs.py <folder> [samples]   writes <folder>/jobs-*.json
"""

import json
import pathlib
import sys

import borrow

measure = borrow.study("jobs")
measure.LAYOUT = borrow.LAYOUT
region = measure.region
WHOLE = [0, 0, 1920, 1080]
LIGHTS = {"now": {view: ["still"] for view in ("sea", "strand", "novel", "leaves")}}
STRIPS = borrow.LAYOUT["strips"]
WORDS = {"must": ("go", "stay"), "trust": ("hester", "hand"), "again": ("yes", "no")}


def box(name, wide=0.0):
    """A place of the layout with room for what it throws round itself."""
    x, y, z = (borrow.LAYOUT["onFloor"][name][k] for k in "xyz")
    return None, (x[0] - wide, x[1] + wide), (y[0] - wide * 0.7, y[1] + wide * 0.7), (z[0], z[1] + wide * 0.3)


def slot(i):
    """Where a strip lies, and its shadow."""
    top = STRIPS["top"] + i * STRIPS["pitch"]
    return [STRIPS["left"] - 30, max(top - 42, 0), STRIPS["right"] + 40, min(top + STRIPS["height"] + 48, 1080)]


# Where the pendulum of the clock on the shore can swing.
SPACES = {"pendulum": (None, (-2.5, -2.12), (3.66, 3.9), (0.78, 1.64))}
# view -> part -> value -> (facts, region). The order is the order of painting, from far to near.
CHANGES = {
    "sea": {
        "foam": {"near": ({"foam": "near"}, WHOLE), "none": ({"foam": "none"}, region("sea", *box("farFoam", 1.6)))},
        "pendulum": {"away": ({"pendulum": False}, region("sea", *SPACES["pendulum"]))},
        "stone": {"book": ({"stone": "book"}, region("sea", *box("flatStone", 0.1)))},
    },
    "strand": {},
    "novel": {"book": {"rust": ({"book": "rust"}, [780, 240, 1060, 800]), "last": ({"book": "last"}, WHOLE)}},
    "leaves": {
        "leaf": {"whole": ({"leaf": "whole"}, [380, 50, 1430, 1050])},
        **{f"slot{i + 1}": {letter: ({f"slot{i + 1}": letter}, slot(i)) for letter in "abcdef"} for i in range(6)},
        **{lost: {v: ({"leaf": "whole", lost: v}, region("leaves", *box(lost, 0.006))) for v in values} for lost, values in WORDS.items()},
    },
}


def jobs(samples):
    for view, parts in CHANGES.items():
        here = {"view": view, "time": "now", "samples": samples}
        yield {"name": f"{view}-now", "facts": {"where": view}, **here}
        for part, values in parts.items():
            for value, (facts, area) in values.items():
                job = {"name": f"{view}-now-{part}-{value}", "facts": {**facts, "where": view}, **here, "region": area, "crop": True, "part": part, "value": value}
                if part in WORDS:
                    job["over"] = {"name": "leaves-now-leaf-whole", "region": CHANGES["leaves"]["leaf"]["whole"][1]}
                    # A word can not stick out of the leaf that it is written on.
                    a, b, c, d = job["over"]["region"]
                    job["region"] = [max(area[0], a), max(area[1], b), min(area[2], c), min(area[3], d)]
                yield job


if __name__ == "__main__":
    folder = pathlib.Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    every = list(jobs(int(sys.argv[2]) if len(sys.argv) > 2 else 96))
    (folder / "jobs.json").write_text(json.dumps(every))
    # Two halves, so that one can prepare on the processor while the other renders. Only here the lights are named.
    for half in (0, 1):
        (folder / f"jobs-{half}.json").write_text(json.dumps([{**j, "lights": ["still"]} for j in every[half::2]]))
    area = sum((j["region"][2] - j["region"][0]) * (j["region"][3] - j["region"][1]) if "region" in j else 1920 * 1080 for j in every)
    print(len(every), "pictures,", round(area / 1920 / 1080, 1), "full frames")
