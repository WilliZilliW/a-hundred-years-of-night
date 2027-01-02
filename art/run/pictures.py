"""Turns the renders of the eighth chapter into painted pictures, with the brushes of the study.

python3.13 art/run/pictures.py <cache> <out> [name or pattern...]      (the Python that comes with Blender)

This runs again in every process that helps with the painting, so all of them know the settings of this place.
"""

import borrow  # noqa: F401  The list of pictures of this place must be found before the study's.
import jobs
import paint

END = ["still"]
paint.PASSES = {"now": {view: END if view.endswith("end") else jobs.LIGHTS for view, _ in jobs.VIEWS}}
paint.CHANGES = jobs.CHANGES
# The days are bright at first. Later the sky itself gets darker, and the picture is left to say so.
BRIGHT = {1: 3.0, 2: 2.8, 3: 2.3, 4: 1.9, 5: 1.6, "end": 1.5}
paint.GAIN = {"now": {view: BRIGHT[age] for view, age in jobs.VIEWS}}

if __name__ == "__main__":
    paint.main()
