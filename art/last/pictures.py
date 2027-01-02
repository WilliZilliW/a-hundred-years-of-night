"""Turns the renders of the last chapter into painted pictures, with the brushes of the study.

python3.13 art/last/pictures.py <cache> <out> [name or pattern...]      (the Python that comes with Blender)

This runs again in every process that helps with the painting, so all of them know the settings of this place.
"""

import lend  # noqa: F401  The list of pictures of this place must be found before the study's.
import jobs
import paint

paint.PASSES = {"now": jobs.LIGHTS}
paint.CHANGES = jobs.CHANGES
paint.GAIN = {"now": {"olddoor": 2.4, "lock": 2.2, "first": 2.5, "page": 2.5, "ruin": 1.0, "ruinafter": 1.0}}

if __name__ == "__main__":
    paint.main()
