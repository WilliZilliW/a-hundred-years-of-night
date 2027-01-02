"""The list of pictures of the tenth chapter: the study and the kitchen by day, and the study from his chair at night.

python3 art/steps/jobs.py <folder> [samples]   writes <folder>/<house>.json for every ROOM of render.py
"""

import json
import pathlib
import sys

import lend

measure = lend.study("jobs")
region = measure.region
LAYOUT = measure.LAYOUT
MORE = json.loads((lend.ROOT / "src/game/steps/layout.json").read_text())
for part in ("cameras", "onWall", "onFloor"):
    LAYOUT[part].update(MORE["study"].get(part, {}))

# What the painting calls every light of a view.
LIGHTS = {"grey": ["still", "a"], "daykitchen": ["still", "fire"], "bound": ["still", "a", "a2", "b", "b2", "fire"], "arm": ["still", "a", "a2", "b", "b2", "fire"]}
# view -> which house has to be built for it
VIEWS = {"grey": "grey", "daykitchen": "kitchen", "bound": "bound", "arm": "bound"}
# What the whole picture needs to be told.
BASES = {"arm": {"hand": "begins"}}
# The pendulum is cut out and swings in the game, as in the first chapter.
SPACES = {"pendulum": measure.SPACES["pendulum"]}
# view -> part -> value -> (facts, region). The order is the order of painting, from far to near. The regions are as large
# as the shadow that goes with the thing, and the painting keeps only what is different.
CHANGES = {
    "grey": {
        "pendulum": {"away": ({"pendulum": False}, region("grey", *SPACES["pendulum"]))},
        "line": {"loops": ({"line": "loops"}, [1080, 640, 1920, 1080]), "clock": ({"line": "clock"}, [520, 200, 1920, 1080])},
    },
    "daykitchen": {
        "bag": {"packed": ({"bag": "packed"}, [1380, 640, 1720, 1000])},
        "basket": {"bare": ({"basket": "bare"}, [300, 600, 820, 1000])},
        "cup": {"over": ({"cup": "over"}, [900, 690, 1110, 850])},
        "parcel": {v: ({"parcel": v}, [1040, 640, 1420, 880]) for v in ("open", "empty")},
    },
    "bound": {
        "pendulum": {"away": ({"pendulum": False}, region("bound", *SPACES["pendulum"]))},
    },
    "arm": {"arm": {"have": ({"hand": "goes-on", "rows": 1}, [560, 60, 1500, 1080]), "letters": ({"hand": "done", "rows": 2}, [560, 60, 1500, 1080])}},
}


def jobs(samples):
    for view in VIEWS:
        here = {"view": view, "time": "now", "samples": samples}
        yield {"name": f"{view}-now", "facts": BASES.get(view, {}), **here}
        for part, values in CHANGES[view].items():
            for value, (facts, area) in values.items():
                yield {"name": f"{view}-now-{part}-{value}", "facts": {**BASES.get(view, {}), **facts}, **here, "region": area, "crop": True, "part": part, "value": value}


if __name__ == "__main__":
    folder = pathlib.Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    every = list(jobs(int(sys.argv[2]) if len(sys.argv) > 2 else 96))
    (folder / "jobs.json").write_text(json.dumps(every))
    for house in dict.fromkeys(VIEWS.values()):
        # Only here the lights are named.
        some = [{**j, "lights": LIGHTS[j["view"]]} for j in every if VIEWS[j["view"]] == house]
        (folder / f"{house}.json").write_text(json.dumps(some))
    area = sum((j["region"][2] - j["region"][0]) * (j["region"][3] - j["region"][1]) if "region" in j else 1920 * 1080 for j in every)
    print(len(every), "pictures,", round(area / 1920 / 1080, 1), "full frames")
