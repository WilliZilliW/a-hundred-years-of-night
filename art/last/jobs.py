"""The list of pictures of the last chapter. What it adds to the study itself is in the study's own list.

python3 art/last/jobs.py <folder> [samples]   writes <folder>/<house>.json for every ROOM of render.py
"""

import json
import pathlib
import sys

import lend

measure = lend.study("jobs")
region = measure.region
LAYOUT = measure.LAYOUT
MORE = json.loads((lend.ROOT / "src/game/last/layout.json").read_text())
for part in ("cameras", "onWall", "onFloor"):
    LAYOUT[part].update(MORE["study"].get(part, {}))

NIGHT, PAGE, EVENING = ["still", "a", "a2", "b", "b2", "fire"], ["still", "a", "b", "fire"], ["still", "a"]
# What the painting calls every light of a view.
LIGHTS = {"olddoor": NIGHT, "lock": NIGHT, "first": PAGE, "page": PAGE, "ruin": EVENING, "ruinafter": EVENING}
# view -> which house has to be built for it
VIEWS = {"olddoor": "olddoor", "lock": "lock", "first": "book", "page": "book", "ruin": "ruin", "ruinafter": "ruin"}
# What the whole picture needs to be told.
BASES = {"first": {"which": "first"}, "page": {"which": "last"}, "ruin": {"which": "ruin"}, "ruinafter": {"which": "ruinafter", "beside": "none"}}
# The pendulum is cut out and swings in the game, as in the first chapter.
SPACES = {"pendulum": measure.SPACES["pendulum"]}
GAPS = {"clock": [200, 96, 462, 410], "door": [1462, 96, 1702, 410], "cabinet": [1462, 455, 1702, 790]}
KEYHOLE = [780, 430, 1100, 860]
# view -> part -> value -> (facts, region). The order is the order of painting, from far to near. The regions are as large
# as the shadow that goes with the thing, and the painting keeps only what is different.
CHANGES = {
    "olddoor": {
        "pendulum": {"away": ({"pendulum": False}, region("olddoor", *SPACES["pendulum"]))},
        "props": {v: ({"props": v}, [420, 0, 1400, 1080]) for v in ("one", "none", "slipped", "fallen")},
        "door": {v: ({"props": "fallen", "door": v}, [420, 0, 1460, 1080]) for v in ("ajar", "open")},
    },
    "lock": {"key": {**{v: ({"key": v}, KEYHOLE) for v in ("in", "turned")}, "needle": ({"key": "needle"}, [700, 430, 1500, 1080])}},
    "first": {gap: {v: ({gap: v}, area) for v in ("right", "warning", "wrong")} for gap, area in GAPS.items()},
    "page": {
        "start": {"true": ({"start": True}, [1000, 84, 1702, 330])},
        "like": {v: ({"like": v}, [1000, 300, 1702, 510]) for v in ("polite", "mended", "afraid")},
        "holds": {"true": ({"holds": True}, [1000, 470, 1702, 700])},
        "last": {v: ({"last": v}, [1000, 670, 1720, 1080]) for v in ("open", "afraid", "hester", "hand")},
    },
    "ruin": {"find": {v: ({"find_": v}, [860, 600, 1900, 1030]) for v in ("one", "book")}},
    "ruinafter": {"beside": {v: ({"beside": v}, [1220, 660, 1500, 840]) for v in ("second", "cup")}},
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
