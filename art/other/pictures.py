"""Turns the renders of the ninth chapter into painted pictures, with the brushes of the study.

python3.13 art/other/pictures.py <cache> <out> [name or pattern...]      (the Python that comes with Blender)

This runs again in every process that helps with the painting, so all of them know the settings of this place.
"""

import borrow  # noqa: F401  The list of pictures of this place must be found before the study's.
import jobs
import paint

paint.PASSES = {"now": {view: jobs.MORNING if view == "dawn" else jobs.LIGHTS for view in jobs.VIEWS}}
paint.CHANGES = jobs.CHANGES
paint.GAIN = {"now": {"gfront": 2.3, "gstudy": 3.3, "gkitchen": 3.2, "gguest": 3.0, "ghers": 3.2, "dawn": 2.2}}

if __name__ == "__main__":
    paint.main()
