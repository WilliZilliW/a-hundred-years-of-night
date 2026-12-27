"""Shows a render as a plain picture, to look at while modelling. peek.py out.png file.npz..."""

import sys

import numpy as np
import OpenImageIO as oiio

WEIGHTS = {"still": 1, "a": 0.5, "a2": 0.5, "b": 0.5, "b2": 0.5, "fire": 1}
rows = []
for file in sys.argv[2:]:
    z = np.load(file)
    day = "a2" not in z
    x = sum(z[k].astype(np.float32) * (1 if day else w) for k, w in WEIGHTS.items() if k in z)
    x = x * (1.0 if day else 1.0)
    x = np.clip((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0, 1) ** (1 / 2.2)
    rows.append(x)
picture = (np.concatenate(rows, 0) * 255).astype(np.uint8)
out = oiio.ImageOutput.create(sys.argv[1])
out.open(sys.argv[1], oiio.ImageSpec(picture.shape[1], picture.shape[0], 3, "uint8"))
out.write_image(np.ascontiguousarray(picture))
out.close()
