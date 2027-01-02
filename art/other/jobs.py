"""The list of pictures of the ninth chapter: the other house from outside, four of its rooms, and the morning after.

python3 art/other/jobs.py <folder> [samples]   writes <folder>/<house>.json for every ROOM of render.py
"""

import importlib.util
import json
import pathlib
import sys

spec = importlib.util.spec_from_file_location("study_jobs", pathlib.Path(__file__).resolve().parents[1] / "study" / "jobs.py")
study = importlib.util.module_from_spec(spec)
spec.loader.exec_module(study)
LIGHTS = ["still", "a", "a2", "b", "b2", "fire"]
MORNING = ["still", "a"]
# On the morning after the clock goes again, and it is seen from the same place as in the first chapter.
SPACES = {"pendulum": study.SPACES["pendulum"]}


def region(view, *space):
    """The morning is the room of the first chapter. In the other house there is nothing that swings."""
    return study.region({"dawn": "room"}[view], *space)


WHOLE = [0, 0, 1920, 1080]
# view -> which house has to be built for it
VIEWS = {"gfront": "front", "gstudy": "study", "gkitchen": "kitchen", "gguest": "upstairs", "ghers": "household", "dawn": "dawn"}
# view -> part -> value -> (facts, region). The order is the order of painting, from far to near. The regions are as large
# as the light that changes with the thing, and the painting keeps only what is different.
CHANGES = {
    "gfront": {"entrance": {"open": ({"entrance": "open"}, [380, 540, 780, 1040])}},
    "gstudy": {"door": {"open": ({"door": "open"}, WHOLE)}},
    "gkitchen": {
        "wall": {"asks": ({"asks": "asks"}, [1100, 370, 1360, 650])},
        "cup": {"over": ({"cup": "over"}, [900, 700, 1110, 850])},
    },
    "gguest": {},
    "ghers": {
        "blind": {"up": ({"blind": "up"}, WHOLE)},
        "bed": {"empty": ({"bed": "empty"}, [340, 640, 1560, 1080])},
        "ewer": {"carried": ({"ewer": "carried"}, [1040, 420, 1280, 640]), "poured": ({"ewer": "poured"}, [60, 420, 1280, 1000])},
    },
    "dawn": {"pendulum": {"away": ({"pendulum": False}, region("dawn", *SPACES["pendulum"]))}, "door": {"closing": ({"door": "closing"}, [330, 330, 620, 880])}},
}


def jobs(samples):
    for view in VIEWS:
        here = {"view": view, "time": "now", "samples": samples}
        yield {"name": f"{view}-now", "facts": {}, **here}
        for part, values in CHANGES[view].items():
            for value, (facts, area) in values.items():
                yield {"name": f"{view}-now-{part}-{value}", "facts": facts, **here, "region": area, "crop": True, "part": part, "value": value}


if __name__ == "__main__":
    folder = pathlib.Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    every = list(jobs(int(sys.argv[2]) if len(sys.argv) > 2 else 96))
    (folder / "jobs.json").write_text(json.dumps(every))
    for view, house in VIEWS.items():
        # Only here the lights are named.
        some = [{**j, "lights": MORNING if view == "dawn" else LIGHTS} for j in every if j["view"] == view]
        (folder / f"{house}.json").write_text(json.dumps(some))
    area = sum((j["region"][2] - j["region"][0]) * (j["region"][3] - j["region"][1]) if "region" in j else 1920 * 1080 for j in every)
    print(len(every), "pictures,", round(area / 1920 / 1080, 1), "full frames")
