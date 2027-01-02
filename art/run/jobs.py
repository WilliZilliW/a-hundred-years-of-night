"""The list of pictures of the eighth chapter: the study in six ages, the clock in the same six, and the kitchen in two.

python3 art/run/jobs.py <folder> [samples]   writes <folder>/jobs-*.json for the study and <folder>/kitchen-*.json for the kitchen
"""

import json
import pathlib
import sys

import borrow

measure = borrow.study("jobs")
measure.LAYOUT = borrow.LAYOUT
LIGHTS = ["still", "a", "a2", "b", "b2", "fire"]
# Nothing is taken out of these pictures to be moved by the game.
SPACES = {}
WHOLE = [0, 0, 1920, 1080]
ROOMS = {
    "study": borrow.LAYOUT,
    "kitchen": borrow.with_more(json.loads((borrow.ROOT / "src/game/kitchen/layout.json").read_text()), borrow.MORE["kitchen"]),
}


def region(view, name, wide=0.0, pad=36):
    """A place of the layout and a little round it."""
    layout = ROOMS["kitchen" if view.startswith("runkitchen") else "study"]
    measure.LAYOUT = layout
    on = layout["onWall"].get(name) or layout["onFloor"][name]
    if "wall" in on:
        return measure.region(view, on["wall"], [on["u"][0] - wide, on["u"][1] + wide], on["d"], [on["z"][0] - wide, on["z"][1] + wide], pad)
    return measure.region(view, None, [on["x"][0] - wide, on["x"][1] + wide], [on["y"][0] - wide, on["y"][1] + wide], [on["z"][0], on["z"][1] + wide], pad)


def joined(*areas):
    return [min(a[0] for a in areas), min(a[1] for a in areas), max(a[2] for a in areas), max(a[3] for a in areas)]


def parts(view, age):
    """part -> value -> (facts, region). The order is the order of painting, from far to near."""
    old = age in (3, 4, 5)
    if view.startswith("runkitchen"):
        return {
            "bell": {"free": ({"bell_": "free"}, joined(region(view, "bellReach", 0.05), region(view, "chairAtDoor", 0.2), region(view, "herChair", 0.2)))},
            "scissors": {"gone": ({"scissors": "gone"}, region(view, "scissors", 0.06))},
        }
    line = {"cones": {"one": ({"cones": "one"}, region(view, "cones", 0.02, 12))}}
    if age != 3:
        # It takes him two years to get the wire and to hang it up, and by then the room has got older.
        line["line"] = {v: ({"line": v}, region(view, "pendulum", 0.01, 12)) for v in ("wire", "ring")}
    if view.startswith("runclock"):
        return line if old else {}
    here = {**line, "wire": {"gone": ({"wire": "gone"}, region(view, "wire", 0.08))}} if old else {}
    if age in (2, 3, 4):
        here["mirror"] = {"wiped": ({"mirror": "wiped"}, region(view, "mirror", 0.08))}
    if age == 2:
        here["dog"] = {"dust": ({"dog": "dust"}, region(view, "dogOnRug", 0.0))}
    return here


# Where the dog can lie.
borrow.LAYOUT["onFloor"].setdefault("dogOnRug", {"x": [-2.9, -1.4], "y": [2.85, 3.85], "z": [0, 0.45]})
VIEWS = [(f"{view}{age}", age) for view, ages in borrow.AGES.items() for age in ages]
CHANGES = {view: parts(view, age) for view, age in VIEWS}


def jobs(samples):
    for view, age in VIEWS:
        here = {"view": view, "time": "now", "samples": samples}
        facts = {"age": age, **({"close": True} if view.startswith("runclock") else {})}
        if age == "end":
            facts.update(line="weight", cones="one", wire="gone")
        yield {"name": f"{view}-now", "facts": facts, **here}
        for part, values in CHANGES[view].items():
            for value, (more, area) in values.items():
                if area:
                    yield {"name": f"{view}-now-{part}-{value}", "facts": {**facts, **more}, **here, "region": area, "crop": True, "part": part, "value": value}


def lights(job):
    return ["still"] if "end-" in job["name"] else LIGHTS


if __name__ == "__main__":
    folder = pathlib.Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    every = list(jobs(int(sys.argv[2]) if len(sys.argv) > 2 else 96))
    (folder / "jobs.json").write_text(json.dumps(every))
    named = [{**j, "lights": lights(j)} for j in every]
    for name, some in (("jobs", [j for j in named if "kitchen" not in j["name"]]), ("kitchen", [j for j in named if "kitchen" in j["name"]])):
        # Two halves, so that one can prepare on the processor while the other renders. Only here the lights are named.
        for half in (0, 1):
            (folder / f"{name}-{half}.json").write_text(json.dumps(some[half::2]))
    area = sum((j["region"][2] - j["region"][0]) * (j["region"][3] - j["region"][1]) if "region" in j else 1920 * 1080 for j in every)
    print(len(every), "pictures,", round(area / 1920 / 1080, 1), "full frames")
