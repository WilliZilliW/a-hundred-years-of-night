"""Turns the kitchen's renders into painted pictures, with the brushes of the study.

python3.13 art/kitchen/pictures.py <cache> <out> [name or pattern...]      (the Python that comes with Blender)

This runs again in every process that helps with the painting, so all of them know the kitchen's own settings.
"""

import borrow  # The kitchen's list of pictures must be found before the study's.
import paint

paint.GAIN = {
    "now": {"kitchen": 0.95, "butterydoor": 1.25, "backdoor": 1.25, "whitewall": 0.9},
    "before": {"kitchen": 1.25, "backdoor": 1.35, "whitewall": 1.15, "buttery": 0.52},
    "later": {"kitchen": 1.05, "whitewall": 0.95, "buttery": 0.62},
}

if __name__ == "__main__":
    paint.main()
