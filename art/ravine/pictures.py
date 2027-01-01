"""Turns the renders of the ravine into painted pictures, with the brushes of the study.

python3.13 art/ravine/pictures.py <cache> <out> [name or pattern...]      (the Python that comes with Blender)

This runs again in every process that helps with the painting, so all of them know the settings of this place.
"""

import borrow  # The list of pictures of this place must be found before the study's.
import jobs
import paint

paint.PASSES = jobs.LIGHTS
paint.GAIN = {"now": {"edge": 1.5, "mouth": 1.7, "passage": 2.1, "behind": 2.2, "pit": 2.3, "narrow": 2.3, "above": 2.3}}

if __name__ == "__main__":
    paint.main()
