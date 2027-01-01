"""The list of pictures of Hester's room: both views, and every part that can change.

python3 art/household/jobs.py <folder> [samples]   writes <folder>/jobs-*.json
"""

import json
import pathlib
import sys

import borrow

measure = borrow.study("jobs")
measure.LAYOUT = borrow.LAYOUT
region = measure.region
WHOLE = [0, 0, 1920, 1080]

# part of the picture: (wall, u, d, z)
SPACES = {
    "ewer": ("back", (2.85, 3.85), (0.0, 0.5), (0.74, 1.35)),
    "cup": (None, (1.0, 1.24), (0.82, 1.06), (0.7, 0.8)),
}
# part -> value -> facts. The order is the order of painting, from far to near.
CHANGES = {
    "now": {
        "scene": {v: {"scene": v} for v in ("window", "alone", "asleep", "asking")},
        "ewer": {"false": {"ewer": False}, "taken": {"ewer": False, "scene": "window"}},
        "cup": {"over": {"cup": "over"}},
    }
}
SEEN = {"hers": {"scene", "ewer"}, "hertable": {"cup"}}


def jobs(samples):
    for view, seen in SEEN.items():
        always = {"scene": "asking", "two": True} if view == "hertable" else {}
        yield {"name": f"{view}-now", "view": view, "time": "now", "facts": always, "samples": samples}
        for part, values in CHANGES["now"].items():
            if part not in seen:
                continue
            for value, facts in values.items():
                area = WHOLE if part == "scene" else region(view, *SPACES[part])
                job = {"name": f"{view}-now-{part}-{value}", "view": view, "time": "now", "facts": {**always, **facts}, "samples": samples, "region": area, "crop": True, "part": part, "value": value}
                if value == "taken":
                    job["over"] = {"name": "hers-now-scene-window", "region": WHOLE}
                yield job


if __name__ == "__main__":
    folder = pathlib.Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    every = list(jobs(int(sys.argv[2]) if len(sys.argv) > 2 else 96))
    (folder / "jobs.json").write_text(json.dumps(every))
    # Two halves, so that one can prepare on the processor while the other renders.
    for half in (0, 1):
        (folder / f"jobs-{half}.json").write_text(json.dumps(every[half::2]))
    print(len(every), "pictures")
