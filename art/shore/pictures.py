"""Turns the renders of the seventh chapter into painted pictures, with the brushes of the study.

python3.13 art/shore/pictures.py <cache> <out> [name or pattern...]      (the Python that comes with Blender)

This runs again in every process that helps with the painting, so all of them know the settings of this place.
"""

import borrow  # noqa: F401  The list of pictures of this place must be found before the study's.
import jobs
import paint

paint.PASSES = jobs.LIGHTS
paint.CHANGES = jobs.CHANGES
paint.GAIN = {"now": {"sea": 1.5, "strand": 1.6, "novel": 1.2, "leaves": 1.0}}

if __name__ == "__main__":
    paint.main()
