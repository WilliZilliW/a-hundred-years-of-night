"""Turns the renders of Hester's room into painted pictures, with the brushes of the study.

python3.13 art/household/pictures.py <cache> <out> [name or pattern...]      (the Python that comes with Blender)

This runs again in every process that helps with the painting, so all of them know the settings of this room.
"""

import borrow  # noqa: F401  The list of pictures of this room must be found before the study's.
import jobs
import paint

paint.CHANGES = jobs.CHANGES
paint.GAIN = {"now": {"hers": 1.25, "hertable": 1.2}}

if __name__ == "__main__":
    paint.main()
