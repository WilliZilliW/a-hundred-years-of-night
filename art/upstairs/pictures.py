"""Turns the renders of the rooms upstairs into painted pictures, with the brushes of the study.

python3.13 art/upstairs/pictures.py <cache> <out> [name or pattern...]      (the Python that comes with Blender)

This runs again in every process that helps with the painting, so all of them know the settings of these rooms.
"""

import borrow  # The list of pictures of these rooms must be found before the study's.
import jobs
import paint

paint.PASSES = jobs.LIGHTS
paint.GAIN = {
    "now": {"bedroom": 1.3, "ledge": 1.6, "roof": 1.5},
    "before": {"bedroom": 0.9, "ledge": 0.8, "roof": 0.8},
    "later": {"bedroom": 1.0, "ledge": 0.9, "roof": 0.9},
}

if __name__ == "__main__":
    paint.main()
