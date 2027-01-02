"""Turns the renders of the tenth chapter into painted pictures, with the brushes of the study.

python3.13 art/steps/pictures.py <cache> <out> [name or pattern...]      (the Python that comes with Blender)

This runs again in every process that helps with the painting, so all of them know the settings of this place.
"""

import lend  # noqa: F401  The list of pictures of this place must be found before the study's.
import jobs
import paint

paint.PASSES = {"now": jobs.LIGHTS}
paint.CHANGES = jobs.CHANGES
paint.GAIN = {"now": {"grey": 2.0, "daykitchen": 2.0, "bound": 2.6, "arm": 2.6}}

if __name__ == "__main__":
    paint.main()
