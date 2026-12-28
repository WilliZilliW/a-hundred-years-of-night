"""Turns the great cellar's renders into painted pictures, with the brushes of the study.

python3.13 art/cellar/pictures.py <cache> <out> [name or pattern...]      (the Python that comes with Blender)

This runs again in every process that helps with the painting, so all of them know the cellar's own settings.
"""

import borrow  # The cellar's list of pictures must be found before the study's.
import jobs
import paint

paint.PASSES = {"now": jobs.LIGHTS}
paint.GAIN = {"now": {"cellar": 1.0, "cellarlow": 1.05, "trap": 0.85, "stones": 1.15}}

if __name__ == "__main__":
    paint.main()
