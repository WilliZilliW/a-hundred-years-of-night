/** Small surfaces that repeat without a seam: canvas, paper, and an old glass plate. All calculated. */

type Channel = (x: number, y: number) => number;

function lattice(size: number, seed: number): Float32Array {
  const values = new Float32Array(size * size);
  let state = seed * 7919 + 17;
  for (let i = 0; i < values.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) | 0;
    values[i] = ((state >>> 8) & 0xffff) / 0xffff;
  }
  return values;
}

/** Smooth noise with `cells` cells across, from 0 to 1. */
function noise(size: number, cells: number, seed: number): Channel {
  const grid = lattice(cells, seed);
  const scale = cells / size;
  return (x, y) => {
    const [u, v] = [x * scale, y * scale];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [f, g] = [u - i, v - j];
    const [a, b] = [f * f * (3 - 2 * f), g * g * (3 - 2 * g)];
    const at = (p: number, q: number) => grid[(q % cells) * cells + (p % cells)] ?? 0;
    const top = at(i, j) + (at(i + 1, j) - at(i, j)) * a;
    const low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * a;
    return top + (low - top) * b;
  };
}

function layered(size: number, cells: number, octaves: number, seed: number): Channel {
  const parts = Array.from({ length: octaves }, (_, i) => noise(size, cells << i, seed + i));
  const total = 2 - 2 ** (1 - octaves);
  return (x, y) => parts.reduce((sum, part, i) => sum + part(x, y) / 2 ** i, 0) / total;
}

/** Distance to the nearest border between scattered cells, for cracks. */
function borders(size: number, cells: number, seed: number): Channel {
  const [px, py] = [lattice(cells, seed), lattice(cells, seed + 1)];
  const scale = cells / size;
  return (x, y) => {
    const [u, v] = [x * scale, y * scale];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    let [first, second] = [9, 9];
    for (let q = j - 1; q <= j + 1; q++)
      for (let p = i - 1; p <= i + 1; p++) {
        const k = (((q % cells) + cells) % cells) * cells + (((p % cells) + cells) % cells);
        const d = Math.hypot(p + (px[k] ?? 0) - u, q + (py[k] ?? 0) - v);
        if (d < first) [first, second] = [d, first];
        else if (d < second) second = d;
      }
    return (second - first) / scale;
  };
}

function surface(size: number, red: Channel, green: Channel, blue: Channel): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  const image = ctx.createImageData(size, size);
  for (let y = 0, i = 0; y < size; y++)
    for (let x = 0; x < size; x++, i += 4) {
      image.data[i] = red(x, y) * 255;
      image.data[i + 1] = green(x, y) * 255;
      image.data[i + 2] = blue(x, y) * 255;
      image.data[i + 3] = 255;
    }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** Red: the weave of the canvas. Green: cracks in the varnish. Blue: dirt. */
export function paintedCanvas(size = 512): HTMLCanvasElement {
  const wobble = noise(size, 32, 3);
  const uneven = layered(size, 16, 4, 11);
  const [wide, fine] = [borders(size, 7, 21), borders(size, 19, 31)];
  const bend = layered(size, 16, 4, 41);
  const turn = (Math.PI * 2 * 128) / size;
  return surface(
    size,
    (x, y) => {
      const u = Math.sin(x * turn + wobble(x, y) * 2);
      const v = Math.sin(y * turn + wobble(y, x) * 2);
      return 0.5 + 0.24 * (u * v > 0 ? u : v) * (0.6 + 0.6 * uneven(x, y));
    },
    (x, y) => {
      const [bx, by] = [x + (bend(x, y) - 0.5) * 34, y + (bend(y, x) - 0.5) * 34];
      const wrapped = [(bx + size) % size, (by + size) % size] as const;
      const a = Math.max(0, 1 - wide(...wrapped) / 1.7);
      const b = Math.max(0, 1 - fine(...wrapped) / 1.2) * (uneven(x, y) > 0.52 ? 0.7 : 0);
      return Math.max(a, b);
    },
    uneven,
  );
}

/** Red: the tooth of rough paper. Green: large unevenness. Blue: fibres. */
export function roughPaper(size = 512): HTMLCanvasElement {
  // Uneven numbers of cells, so that their grids never line up with each other or with the screen.
  const [fine, middle] = [noise(size, 227, 5), noise(size, 109, 6)];
  const grain = noise(size, 389, 7);
  const large = layered(size, 4, 5, 8);
  const fibre = layered(size, 32, 3, 9);
  return surface(
    size,
    (x, y) => {
      const v = 0.45 * fine(x, y) + 0.35 * middle(x, y) + 0.2 * grain(x, y);
      return Math.min(Math.max((v - 0.5) * 1.9 + 0.5, 0), 1);
    },
    large,
    (x, y) => Math.max(0, 1 - Math.abs(fibre(x, y) - 0.5) * 40) * 0.5,
  );
}

/** Strokes that run from left to right, spread evenly from 0 to 1, so that any share can be picked. */
export function strokes(size = 1024): HTMLCanvasElement {
  let field = lattice(size, 61);
  // Thicker than one hair, then drawn out twice for a stroke that thins towards its ends.
  field = slid(field, size, 1, 2);
  for (const reach of [15, 24]) field = slid(field, size, reach, 1);
  const order = Float32Array.from(field).sort();
  const last = order.length - 1;
  const place = (value: number) => {
    let [low, high] = [0, last];
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((order[middle] ?? 0) < value) low = middle + 1;
      else high = middle;
    }
    return low / last;
  };
  const even: Channel = (x, y) => place(field[y * size + x] ?? 0);
  return surface(
    size,
    even,
    () => 0,
    () => 0,
  );
}

/** The mean of everything within `across` and `down`, going round the edges. */
function slid(from: Float32Array, size: number, across: number, down: number): Float32Array {
  let field = from;
  for (const [reach, step, line] of [
    [across, 1, size],
    [down, size, 1],
  ] as const) {
    const next = new Float32Array(field.length);
    for (let row = 0; row < size; row++) {
      const at = (i: number) => field[row * line + ((i + size) % size) * step] ?? 0;
      let sum = 0;
      for (let i = -reach; i <= reach; i++) sum += at(i);
      for (let i = 0; i < size; i++) {
        next[row * line + i * step] = sum / (2 * reach + 1);
        sum += at(i + reach + 1) - at(i - reach);
      }
    }
    field = next;
  }
  return field;
}

/** Red: silver grain. Green: dust and scratches. Blue: stains. */
export function glassPlate(size = 1024): HTMLCanvasElement {
  const [fine, coarse] = [noise(size, 1024, 15), noise(size, 512, 16)];
  const stains = layered(size, 3, 6, 17);
  const marks = document.createElement('canvas');
  marks.width = marks.height = size;
  const ctx = marks.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
  const random = lattice(64, 18);
  let n = 0;
  const next = () => random[n++ % random.length] ?? 0;
  ctx.strokeStyle = ctx.fillStyle = '#fff';
  for (let i = 0; i < 90; i++) {
    ctx.globalAlpha = 0.25 + 0.75 * next();
    ctx.beginPath();
    ctx.arc(next() * size, next() * size, 0.5 + next() ** 4 * 2.4, 0, 7);
    ctx.fill();
  }
  for (let i = 0; i < 13; i++) {
    ctx.globalAlpha = 0.15 + 0.4 * next();
    ctx.lineWidth = 0.5 + next() * 0.7;
    const [x, y, a, long] = [next() * size, next() * size, next() * 6.3, 20 + next() * 130];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(a) * long * 0.5 + (next() - 0.5) * 22,
      y + Math.sin(a) * long * 0.5 + (next() - 0.5) * 22,
      x + Math.cos(a) * long,
      y + Math.sin(a) * long,
    );
    ctx.stroke();
  }
  const { data } = ctx.getImageData(0, 0, size, size);
  return surface(
    size,
    (x, y) => 0.55 * fine(x, y) + 0.45 * coarse(x, y),
    (x, y) => (data[(y * size + x) * 4 + 3] ?? 0) / 255,
    stains,
  );
}
