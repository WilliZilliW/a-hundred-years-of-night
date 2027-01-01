"""Her novel, open on his knees, and the leaf that is torn in six. Both are seen from straight above."""

import math
import random

import borrow
import bpy
from kit import Frame, Nodes, cloth, material, mesh, plain, rough, stone
from mathutils import Matrix, Vector
from plants import Growth

FLOOR = Frame()
CAMERAS, STRIPS = borrow.LAYOUT["cameras"], borrow.LAYOUT["strips"]
PER_METRE = 4000
place = lambda name: tuple(tuple(borrow.LAYOUT["onFloor"][name][k]) for k in "xyz")


def at(view, px, py):
    """A place in the picture, on the table."""
    return CAMERAS[view]["position"][0] + (px - 960) / PER_METRE, (540 - py) / PER_METRE


@material
def old_paper(name="paper", light=(0.66, 0.59, 0.43), dark=(0.42, 0.33, 0.2), spots=0.35):
    n = Nodes(name)
    p = n.geo.outputs["Position"]
    large, small, fine = n.noise(p, 11, 6, 0.62), n.noise(p, 60, 6, 0.65), n.noise(p, 900, 3, 0.6)
    colour = n.ramp(n.math("ADD", n.math("MULTIPLY", large, 0.75), n.math("MULTIPLY", small, 0.25)), (0.34, dark), (0.6, light))
    colour = n.mix(n.value(small, 0.62, 0.74, 0, spots), colour, tuple(v * 0.55 for v in dark))
    return n.finish(colour, 0.95, fine, 0.12, 0.0004)


def write(name, text, x, y, size, mat, font, align="LEFT", z=0.0, turn=0.0):
    """Ink on paper that lies flat. Returns how long the line is."""
    obj = FLOOR.writing(name, text, (x, y, z), size, mat, facing="floor", tilt=turn, font=font, align=align)
    obj.data.extrude, obj.data.offset = 0.0, 0.0
    obj.visible_shadow = False
    bpy.context.view_layer.update()
    return obj


# Her novel


PAGES = {
    210: "\u201cYou will find it in the desk,\u201d said the uncle, \u201cif you are so very sure that it is there.\u201d He stood before the fire with the rain running off him, and it made a noise on the hearth. He had not taken off his coat. He never did, in that house. He used to say that he was not staying.\n  Arabella did not look at the desk. She looked at the coat. It was a good coat, and a new one, and she wondered where a man who had lost everything in the spring had found the money for it in the autumn.\n  \u201cI have looked in the desk,\u201d she said.\n  \u201cThen you have looked with your eyes shut.\u201d\n  \u201cI have looked with Mr. Tarrant beside me, and a lamp.\u201d\n  That was the first time that she had spoken the name in his presence. The clock on the stairs struck something, and nobody counted.",
    211: "The uncle buttoned the one button that was still open. It took him some time.\n  \u201cMr. Tarrant,\u201d he said, \u201chas not got a penny.\u201d\n  \u201cNo,\u201d said Arabella. \u201cHe told me so at once. I thought it very restful.\u201d\n  The rain had got into the chimney, and the fire complained of it. She went to the window, where there was nothing to see but herself, and a little of the avenue through her own shoulder. Somebody was coming up it with a lantern, and walking as people walk who have bad news, or none.\n  \u201cI ask you for the last time,\u201d said the uncle behind her. \u201cWill you give him up, and the paper with him, and let us have some peace in this family?\u201d\n  Arabella turned round. She was very pale, and quite calm.\n  \u201cI shall never",
    388: "and so it had been there the whole time, sewn into the lining on the left side, where other people keep a heart.\n  \u201cEleven thousand,\u201d said Mr. Tarrant, who was good at sums and bad at most things. \u201cAnd four shillings.\u201d\n  \u201cThe shillings are mine,\u201d said the uncle. It was the last that anybody ever heard him say in that house. He went down the avenue without his coat, and for the first time in two volumes he looked like somebody who was staying.",
    389: "The rain had stopped. Nobody could have said when.\n  \u201cI told you that I should never,\u201d said Arabella.\n  \u201cYou did,\u201d said Mr. Tarrant.\n  \u201cI had not finished the sentence.\u201d\n  He waited. He had got rather good at that.\n  \u201cI shall never,\u201d said Arabella, \u201cask anybody again how a thing will end.\u201d\n  And they went in, and somebody had lit the lamps.\n\nFINIS",
}


def leafed(side, thick, mat, name):
    """One half of an open book: paper that rises out of the fold and lies down again."""
    cx = CAMERAS["novel"]["position"][0]
    fold, out, half = (-0.0035, -0.1305, 0.0855) if side < 0 else (-0.0035, 0.1235, 0.0855)
    grid = []
    for j in range(13):
        y = half * (1 - j / 6)
        row = []
        for i in range(41):
            t = i / 40
            x = fold + (out - fold) * t
            z = thick * min(t * 9, 1) ** 0.55 + 0.0045 * math.sin(math.pi * min(t * 2.2, 1)) * (1 - t) - 0.0015 * t * t
            row.append((cx + x, y, max(z, 0.0015) + 0.0006 * math.sin(y * 30 + x * 20)))
        grid.append(row)
    FLOOR.sheet(name, grid, mat)
    # The edges of all the others, under it.
    for k in range(7):
        d = 0.0011 * (k + 1)
        x = sorted((cx + fold, cx + out + math.copysign(d, out)))
        FLOOR.box("edges", x, (-half - 0.0004 * k, half + 0.0004 * k), (0.0, max(thick - 0.0023 * (k + 1), 0.0013 - 0.00015 * k)), mat, 0.0002)


def set_page(number, x0, x1, ink, font, z):
    """Printed, in lines that are as long as each other, as well as that can be done."""
    size, lead, top = 0.0062, 0.00735, 0.066
    write("folio", str(number), (x0 + x1) / 2, top + 0.0085, size * 0.9, ink, font, "CENTER", z)
    probe = write("probe", "n", 0, 0, size, ink, font, z=-1)

    def width(text):
        probe.data.body = text
        bpy.context.view_layer.update()
        return probe.dimensions.x

    lines, full = [], x1 - x0
    gap = width("n n") - width("nn")
    for paragraph in PAGES[number].split("\n"):
        indent = 0.005 if paragraph.startswith("  ") else 0.0
        line, first = [], True
        for word in paragraph.split():
            if line and width(" ".join([*line, word])) > full - (indent if first else 0):
                lines.append((line, indent if first else 0.0, True))
                line, first = [], False
            line.append(word)
        lines.append((line, indent if first else 0.0, False))
    bpy.data.objects.remove(probe)
    y = top
    for words, indent, filled in lines:
        if words == ["FINIS"]:
            write("print", "FINIS", (x0 + x1) / 2, y, size * 1.15, ink, font, "CENTER", z)
        elif filled and len(words) > 1:
            objects = [write("print", w, 0, y, size, ink, font, "LEFT", z) for w in words]
            long = [o.dimensions.x for o in objects]
            space = (full - indent - sum(long)) / (len(words) - 1)
            x = x0 + indent
            for o, w in zip(objects, long):
                o.location.x = x
                x += w + space
        elif words:
            write("print", " ".join(words), x0 + indent, y, size, ink, font, "LEFT", z)
        y -= lead


def hairpin(cx, cy, z, angle, size=1.0):
    """Two teeth, and a place where it has been mended with wire."""
    shell_ = plain("tortoise", (0.16, 0.06, 0.018), 0.16, 0, 0.45)
    m = Matrix.Translation((cx, cy, z)) @ Matrix.Rotation(angle, 4, "Z") @ Matrix.Scale(size, 4)
    points = []
    for k in range(61):
        t = k / 60
        if t < 0.4:
            points.append(Vector((-0.0045 - 0.0006 * math.sin(t * 20), -0.045 + 0.085 * t / 0.4, 0)))
        elif t > 0.6:
            points.append(Vector((0.0045 + 0.0006 * math.sin(t * 20), 0.04 - 0.085 * (t - 0.6) / 0.4, 0)))
        else:
            a = math.pi * (t - 0.4) / 0.2
            points.append(Vector((-0.0045 * math.cos(a), 0.04 + 0.0075 * math.sin(a), 0)))
    sides, verts, faces = 12, [], []
    for k, p in enumerate(points):
        way = (points[min(k + 1, 60)] - points[max(k - 1, 0)]).normalized()
        across = Vector((way.y, -way.x, 0))
        end = min(k, 60 - k)
        thick = 0.0016 * min(0.3 + end / 14, 1) * (1 + 0.12 * math.sin(k * 0.5))
        for i in range(sides):
            a = i / sides * math.tau
            verts.append(p + across * thick * math.cos(a) + Vector((0, 0, thick * 0.7 * math.sin(a))))
        if k:
            o = (k - 1) * sides
            faces += [(o + i, o + (i + 1) % sides, o + sides + (i + 1) % sides, o + sides + i) for i in range(sides)]
    mesh("pin", verts, faces, shell_, m, smooth=True)
    wire = plain("rust", (0.24, 0.085, 0.03), 0.9, 0, 0.3)
    for k in range(6):
        y = 0.012 + k * 0.0011
        o = FLOOR.lathe("wire", (-0.0048, y, 0), [(0.0019, -0.0005), (0.0024, 0), (0.0019, 0.0005)], wire, 12, "y")
        o.matrix_world = m @ o.matrix_world


def rust_mark(cx, cy, z, angle):
    """What a pin leaves behind when it has lain for forty years."""
    mat = plain("stain", (0.38, 0.19, 0.08), 0.95, 0, 0.35)
    m = Matrix.Translation((cx, cy, z)) @ Matrix.Rotation(angle, 4, "Z")
    rng = random.Random(3)
    for side in (-1, 1):
        for k in range(60):
            y = -0.045 + 0.085 * k / 59
            if rng.random() < 0.2:
                continue
            o = FLOOR.box("mark", (side * 0.0045 - 0.0007, side * 0.0045 + 0.0007 * rng.random()), (y, y + 0.0015), (0, 0.00004), mat, 0, rough=0.0003, seed=k)
            o.matrix_world = m @ o.matrix_world
            o.visible_shadow = False


def novel(see):
    cx = CAMERAS["novel"]["position"][0]
    print_ = borrow.font("im-fell-dw-pica-latin-400-normal")
    ink, leaf = plain("stain.ink", (0.035, 0.03, 0.025), 0.9, 0, 0.1), old_paper("page", (0.7, 0.64, 0.49), (0.53, 0.44, 0.29), 0.25)
    wool = cloth("trousers", (0.07, 0.07, 0.078), 1500.0)
    # His knees, and the shore between them.
    for side in (-1, 1):
        grid = [[(cx + side * 0.15 + 0.15 * u, 0.3 * v, -0.085 + 0.08 * math.sqrt(max(1 - (u * 0.93) ** 2, 0)) + 0.005 * math.sin(v * 9 + u * 4 * side) + 0.0025 * math.sin(v * 31 + u * 9)) for u in (i / 40 - 1 for i in range(81))] for v in (j / 60 - 1 for j in range(121))]
        FLOOR.sheet("knee", grid, wool)
    FLOOR.sheet("below", [[(cx + 0.6 * (i / 20 - 1), 0.5 * (j / 20 - 1), -0.4) for i in range(41)] for j in range(41)], plain("sand-far", (0.19, 0.188, 0.18), 0.95, 0, 0.2))
    cover = plain("green-cloth", (0.028, 0.095, 0.05), 0.85, 0, 0.35)
    FLOOR.box("cover", (cx - 0.1385, cx + 0.1315), (-0.0905, 0.0905), (-0.0045, 0.0), cover, 0.0015)
    last = see["book"] == "last"
    left, right = (0.0255, 0.0035) if last else (0.0155, 0.0135)
    leafed(-1, left, leaf, "left")
    leafed(1, right, leaf, "right")
    a, b = (388, 389) if last else (210, 211)
    set_page(a, cx - 0.1175, cx - 0.0185, ink, print_, left + 0.0064)
    set_page(b, cx + 0.0135, cx + 0.1115, ink, print_, right + 0.0064)
    x, y, _ = place("pin")
    middle = sum(x) / 2, sum(y) / 2
    if see["book"] == "pinned":
        hairpin(*middle, right + 0.0035, math.radians(-3))
    elif see["book"] == "rust":
        rust_mark(*middle, right + 0.0005, math.radians(-3))


# The leaf that he wrote at five in the morning


def tear(k, x):
    """The line between two strips, in metres, up or down. 0 and 6 are the edges of the page itself."""
    if k in (0, 6):
        return 0.0003 * math.sin(x * 90 + k) + rough((x * 60, k, 1), 0.0006)
    return 0.0014 * math.sin(x * 34 + k * 2.1) + 0.0011 * math.sin(x * 71 + k * 4.7) + rough((x * 95, k * 3.0, 2), 0.0021) + rough((x * 420, k * 3.0, 5), 0.0007)


LEFT, RIGHT = STRIPS["left"] / PER_METRE - 0.24, STRIPS["right"] / PER_METRE - 0.24
HIGH = STRIPS["close"] / PER_METRE


def strip(letter, top, lift=0.0, turn=0.0):
    """One strip of it, with its upper line at `top` in the picture."""
    k = "abcdef".index(letter)
    cx = CAMERAS["leaves"]["position"][0]
    y0 = (540 - top) / PER_METRE
    rng = random.Random(f"strip{letter}")
    bend = [rng.uniform(-1, 1) for _ in range(4)]
    columns, rows = 480, 14
    grid = []
    for j in range(rows + 1):
        t = j / rows
        row = []
        for i in range(columns + 1):
            x = LEFT + (RIGHT - LEFT) * i / columns
            up, low = tear(k, x), -HIGH + tear(k + 1, x)
            sides = 0.0007 * rough((t * 9, k, 4), 1.0)
            x += sides if i in (0, columns) else 0
            z = 0.0034 + lift + 0.0006 * math.sin(x * 21 + bend[0] * 3) + 0.0007 * bend[1] * math.sin(x * 47 + t * 2) + 0.0004 * abs(t - 0.5) * (1 + bend[2])
            row.append((cx + x, y0 + up + (low - up) * t, z))
        grid.append(row)
    obj = FLOOR.sheet("strip", grid, old_paper("leaf-paper", (0.63, 0.55, 0.38), (0.4, 0.3, 0.17), 0.45), 0.00022)
    # Torn paper is white inside, and has gone brown since.
    for side, edge in ((0, k > 0), (rows, k < 5)):
        if not edge:
            continue
        fringe = []
        for i in range(columns + 1):
            px, py, pz = grid[side][i]
            out = (0.00055 + 0.0006 * abs(rough((px * 300, side, k), 1.0))) * (1 if side == 0 else -1)
            fringe.append(((px, py - out * 0.9, pz + 0.00018), (px, py + out * 0.35, pz + 0.00005)))
        FLOOR.sheet("fringe", [[f[0] for f in fringe], [f[1] for f in fringe]], plain("torn-edge", (0.74, 0.68, 0.53), 0.95, 0, 0.2), 0.0)
    script(letter, cx, y0, lift)
    return obj


INKS = 14


def ink_of(level):
    """Iron ink: black where the pen has just been dipped, and brown where it was nearly dry."""
    k = round(max(min(level, 1), 0) * INKS) / INKS
    fresh, pale = (0.02, 0.016, 0.016), (0.31, 0.22, 0.115)
    return plain(f"stain.{round(k * 100):03d}", tuple(a * k + b * (1 - k) for a, b in zip(fresh, pale)), 0.9, 0, 0.1)


def ink_at(stops, t):
    for (a, p), (b, q) in zip(stops, stops[1:]):
        if a <= t <= b and b > a:
            return p + (q - p) * (t - a) / (b - a)
    return stops[-1][1]


SIZE, LINE, MARGIN = 0.0146, 0.0117, 0.0042
# How long the gap is for each word that the rain has had.
GAP = {"b": 0.078, "d": 0.086, "f": 0.06}


def script(letter, cx, y0, lift):
    font = borrow.font("la-belle-aurore-latin-400-normal")
    spec = borrow.LEAF[letter]
    total = sum(len(line) for line in spec["lines"])
    rng, done = random.Random(f"hand{letter}"), 0
    for i, line in enumerate(spec["lines"]):
        x, y = cx + LEFT + MARGIN + rng.uniform(0, 0.0015), y0 - 0.0089 - i * LINE
        slope = rng.uniform(-0.002, 0.004)
        for word in line.split(" "):
            z = 0.0052 + lift
            if word.startswith("\u2026"):
                flower(x + GAP[letter] / 2, y + 0.0004, GAP[letter] * 0.5, z - 0.0004, letter)
                x += GAP[letter]
                word = word[1:]
                done += 1
            if word:
                o = write("hand", word, x, y + (x - cx - LEFT) * slope + rng.uniform(-0.0002, 0.0002), SIZE * rng.uniform(0.97, 1.03), ink_of(ink_at(spec["ink"], done / total)), font, z=z)
                x += o.dimensions.x + 0.0031
            done += len(word) + 1


def flower(x, y, reach, z, seed):
    """Where a drop has lain on the ink: a brown bloom with a hard edge, and nothing that one can read in it."""
    rng = random.Random(f"flower{seed}")
    for k in range(6):
        r = reach * rng.uniform(0.3, 0.62)
        cx, cy = x + (k / 5 * 2 - 1) * reach * 0.62, y + rng.uniform(-0.0018, 0.0018)
        ring = []
        for i in range(96):
            a = i / 96 * math.tau
            s = 1 + 0.34 * rough((math.cos(a) * 1.5, math.sin(a) * 1.5, k * 2.3 + ord(seed)), 1.0) + 0.08 * rough((math.cos(a) * 6, math.sin(a) * 6, k), 1.0)
            ring.append((cx + r * s * math.cos(a), cy + min(r * 0.55, 0.0062) * s * math.sin(a), z + 0.00003 * k))
        bloom = mesh("bloom", [(cx, cy, z + 0.00003 * k), *ring], [(0, 1 + i, 1 + (i + 1) % 96) for i in range(96)], washed(), smooth=False)
        layer = bloom.data.color_attributes.new("out", "FLOAT_COLOR", "POINT")
        for i in range(97):
            v = 0.0 if i == 0 else 1.0
            layer.data[i].color = (v, v, v, 1)
        bloom.visible_shadow = False


@material
def washed():
    n = Nodes("washed")
    p = n.geo.outputs["Position"]
    out = n.node("ShaderNodeVertexColor", layer_name="out").outputs[0]
    run = n.noise(p, 190, 6, 0.65, 0.8)
    edge = n.value(out, 0.82, 0.97)
    alpha = n.math("MULTIPLY", n.math("ADD", n.math("MULTIPLY", edge, 0.24), n.math("MULTIPLY", n.value(run, 0.38, 0.68), 0.3)), n.value(out, 0.985, 1.0, 1.0, 0.0))
    dye = n.node("ShaderNodeBsdfDiffuse", {"Color": (0.15, 0.085, 0.045)}).outputs[0]
    clear = n.node("ShaderNodeBsdfTransparent").outputs[0]
    end = n.node("ShaderNodeOutputMaterial")
    n.tree.links.new(n.node("ShaderNodeMixShader", {0: alpha, 1: clear, 2: dye}).outputs[0], end.inputs[0])
    return n.mat


WORDS = {
    "must": ("b", {"go": "go from here", "stay": "stay where I am"}),
    "trust": ("d", {"hester": "Hester", "hand": "the hand in the margin"}),
    "again": ("f", {"yes": "Yes", "no": "No"}),
}


def put_back(lost, value):
    """In the other hand, and with a pen that is not his."""
    letter, words = WORDS[lost]
    hole = borrow.LAYOUT["onFloor"][lost]
    y0 = (540 - STRIPS["whole"] - STRIPS["close"] * "abcdef".index(letter)) / PER_METRE
    size = 0.0102 if value == "hand" else 0.0142
    o = write("put-back", words[value], hole["x"][0] + (0.0065 if lost == "must" else 0.003), y0 - 0.0087, size, plain("stain.new", (0.012, 0.014, 0.024), 0.5, 0, 0.05), borrow.font("nothing-you-could-do-latin-400-normal"), z=0.0055, turn=0.012)
    # A broad pen, pressed hard.
    o.data.offset = 0.00016


def leaves(see):
    cx = CAMERAS["leaves"]["position"][0]
    bed(cx)
    diary(cx)
    if see["leaf"] == "whole":
        for k, letter in enumerate("abcdef"):
            strip(letter, STRIPS["whole"] + k * STRIPS["close"])
        for lost in WORDS:
            if see.get(lost):
                put_back(lost, see[lost])
        return
    for slot in range(6):
        letter = see.get(f"slot{slot + 1}")
        if letter:
            strip(letter, STRIPS["top"] + slot * STRIPS["pitch"] - 2, 0.0002)


@material
def weathered():
    n = Nodes("weathered")
    p = n.geo.outputs["Position"]
    large, small, fine = n.noise(p, 7, 7, 0.65, 0.5), n.noise(p, 42, 8, 0.7), n.noise(p, 300, 5, 0.7)
    colour = n.ramp(n.math("ADD", n.math("MULTIPLY", large, 0.55), n.math("MULTIPLY", small, 0.45)), (0.34, (0.085, 0.085, 0.078)), (0.52, (0.17, 0.168, 0.152)), (0.68, (0.27, 0.265, 0.24)))
    # Lichen, in rings, yellow and grey.
    spots = n.node("ShaderNodeTexVoronoi", {"Vector": p, "Scale": 17.0}).outputs[0]
    there = n.math("MULTIPLY", n.value(spots, 0.16, 0.24, 1, 0), n.value(large, 0.5, 0.6))
    colour = n.mix(n.math("MULTIPLY", there, 0.7), colour, n.ramp(small, (0.4, (0.36, 0.37, 0.3)), (0.6, (0.42, 0.33, 0.1))))
    return n.finish(colour, 0.95, n.math("ADD", n.math("ADD", large, n.math("MULTIPLY", small, 0.7)), n.math("MULTIPLY", fine, 0.3)), 0.9, 0.006)


def bed(cx):
    """A dry stone in wet grass. It has been part of a window."""
    x = lambda px: cx + (px - 960) / PER_METRE
    grid = [[(x(150 + 1990 * i / 90) + (0.0 if i else rough((j * 0.5, 1, 1), 0.006)), 0.2 * (1 - j / 30), rough((i * 0.16, j * 0.16, 3), 0.0016) - (0.02 if i == 0 else 0)) for i in range(91)] for j in range(61)]
    FLOOR.sheet("slab", grid, weathered())
    FLOOR.sheet("earth", [[(x(-500 + 3000 * i / 10), 0.3 * (1 - j / 5), -0.02) for i in range(11)] for j in range(11)], plain("earth", (0.05, 0.042, 0.028), 0.95, 0, 0.4))
    growth = Growth(4)
    rng = growth.rng
    for part, colour in enumerate(((0.05, 0.085, 0.022), (0.1, 0.13, 0.04), (0.2, 0.17, 0.07))):
        verts, faces = [], []
        for _ in range((900, 800, 380)[part]):
            px, py = rng.uniform(-120, 165), rng.uniform(-60, 1140)
            a, long = rng.gauss(0.15, 0.55), rng.uniform(0.015, 0.045)
            foot = Vector((x(px), (540 - py) / PER_METRE, -0.018))
            tip = foot + Vector((long * math.cos(a), long * math.sin(a), rng.uniform(0.012, 0.03)))
            side = Vector((-math.sin(a), math.cos(a), 0)) * 0.0011
            k = len(verts)
            middle = foot.lerp(tip, 0.55) + Vector((0, 0, 0.008))
            verts += [foot - side, foot + side, middle + side * 0.8, middle - side * 0.8, tip]
            faces += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)]
        mesh("grass", verts, faces, plain(f"wet-grass-{part}", colour, 0.45, 0, 0.3))


def diary(cx):
    """What is left of the book: the boards have swollen, and the leaf has been torn out close to the fold."""
    x = lambda px: cx + (px - 960) / PER_METRE
    board = plain("calf", (0.07, 0.035, 0.018), 0.7, 0, 0.4)
    FLOOR.box("board", (x(1474), x(2000)), (-0.128, 0.128), (0.0005, 0.005), board, 0.002)
    page = old_paper("diary-paper", (0.6, 0.52, 0.36), (0.38, 0.29, 0.17), 0.5)
    fold = x(1522)
    for k in range(5):
        edge = 0.1215 - 0.0006 * k
        grid = [[(fold + (x(1960) - fold) * i / 50, edge * (1 - j / 10), 0.005 + 0.0018 * k + 0.006 * math.sin(math.pi * min(i / 50 * 3.2, 1)) * (1 - i / 50) + 0.0007 * math.sin(i * 0.25 + j * 0.4 + k)) for i in range(51)] for j in range(21)]
        FLOOR.sheet("leaf", grid, page, 0.0001)
    # The stubs of it on this side of the fold.
    for k, far in enumerate((0.0125, 0.009, 0.0065)):
        grid = []
        for j in range(161):
            y = 0.1205 * (1 - j / 80)
            out = far * (0.75 + 0.5 * abs(rough((y * 50, k, 1), 1.0))) + rough((y * 240, k, 3), 0.0014)
            grid.append([(fold - out * i / 6, y, 0.007 + 0.0022 * k + 0.004 * math.sin(i / 6 * 2.2)) for i in range(7)])
        FLOOR.sheet("stub", grid, page, 0.0001)
    # Writing on the next leaf that nobody can read any more.
    font = borrow.font("la-belle-aurore-latin-400-normal")
    rng = random.Random(6)
    for i in range(9):
        words = " ".join("".join(rng.choice("nmuaeiorsl") for _ in range(rng.randint(2, 7))) for _ in range(5))
        write("lost", words, x(1612), 0.1 - i * 0.0122, 0.0118, ink_of(0.1), font, z=0.0165)
    px, py, _ = place("foldPin")
    hairpin(sum(px) / 2 - 0.0005, sum(py) / 2, 0.0135, math.radians(-4), 0.62)
    rust = plain("stain", (0.3, 0.14, 0.06), 0.95, 0, 0.35)
    for side in (-1, 1):
        o = FLOOR.box("mark", (sum(px) / 2 + side * 0.0036, sum(px) / 2 + side * 0.0036 + 0.0012), (py[0], py[1] - 0.008), (0.0128, 0.01285), rust, 0, rough=0.0003)
        o.visible_shadow = False
