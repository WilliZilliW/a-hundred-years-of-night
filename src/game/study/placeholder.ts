import type { Picture } from '../../engine/view/picture';
import { MARKS, markPoint } from './clock';
import {
  type Corners,
  depthOf,
  floorBox,
  layout,
  onWall,
  type PlaceId,
  type Point2,
  type Point3,
  placeBox,
  project,
  rangeOf,
  type ViewId,
  type WallId,
  wallBox,
} from './layout';
import { PASSES, type Pass } from './mood';
import type { Sight } from './sight';
import type { Time } from './state';

/** PLACEHOLDER ART. Flat boxes in the right places, so that the scene can be played before it is painted. */

const COLOURS: Record<Time, { wall: string; floor: string; ceiling: string; wood: string; light: number }> = {
  before: { wall: '#b9ad98', floor: '#8d8472', ceiling: '#cbbfa9', wood: '#a5855a', light: 1 },
  now: { wall: '#54402c', floor: '#33271c', ceiling: '#241a12', wood: '#4a2f1a', light: 0.8 },
  later: { wall: '#77797a', floor: '#6a6a68', ceiling: '#838586', wood: '#6b665e', light: 0.9 },
};

class Pen {
  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly view: ViewId,
  ) {}

  /** Fills a flat shape. Anything behind the camera is cut away first. */
  face(points: Point3[], colour: string, shade = 1): void {
    const { position, facing } = layout.cameras[this.view];
    const depth = ([x, y]: Point3) =>
      (x - (position[0] ?? 0)) * (facing[0] ?? 0) + (y - (position[1] ?? 0)) * (facing[1] ?? 0);
    const near = 0.1;
    const kept: Point3[] = [];
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length] as Point3;
      const [da, db] = [depth(a), depth(b)];
      if (da >= near) kept.push(a);
      if (da >= near !== db >= near) {
        const t = (near - da) / (db - da);
        kept.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
      }
    });
    if (kept.length > 2)
      this.flat(
        kept.map((p) => project(this.view, p)),
        colour,
        shade,
      );
  }

  path(points: Point3[]): void {
    const near = points.filter((p) => depthOf(this.view, p) > 0.1);
    this.ctx.beginPath();
    for (const p of near) this.ctx.lineTo(...project(this.view, p));
    this.ctx.closePath();
  }

  /** A soft dark patch round all the points. */
  shadow(points: Point3[]): void {
    if (points.some((p) => depthOf(this.view, p) < 0.1)) return;
    const flat = points.map((p) => project(this.view, p)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = (list: Point2[]) => {
      const kept: Point2[] = [];
      for (const p of list) {
        while (kept.length > 1) {
          const [a, b] = [kept.at(-2) as Point2, kept.at(-1) as Point2];
          if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
          kept.pop();
        }
        kept.push(p);
      }
      return kept.slice(0, -1);
    };
    this.ctx.beginPath();
    for (const p of [...half(flat), ...half(flat.reverse())]) this.ctx.lineTo(...p);
    this.ctx.closePath();
    this.ctx.filter = 'blur(6px)';
    this.ctx.fillStyle = 'rgb(0 0 0 / 60%)';
    this.ctx.fill();
    this.ctx.filter = 'none';
  }

  flat(points: Point2[], colour: string, shade = 1): void {
    const { ctx } = this;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.fillStyle = shade < 1 ? `rgb(0 0 0 / ${1 - shade})` : `rgb(255 255 255 / ${shade - 1})`;
    ctx.fill();
    ctx.strokeStyle = 'rgb(0 0 0 / 45%)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  box(c: Corners, colour: string): void {
    const faces: [number[], number][] = [
      [[0, 1, 2, 3], 0.75],
      [[0, 1, 5, 4], 0.85],
      [[1, 2, 6, 5], 0.9],
      [[2, 3, 7, 6], 0.95],
      [[3, 0, 4, 7], 0.8],
      [[4, 5, 6, 7], 1],
    ];
    const { position } = layout.cameras[this.view];
    const distance = (corners: number[]) => {
      const middle = [0, 1, 2].map(
        (axis) => corners.reduce((sum, i) => sum + ((c[i] as Point3)[axis] ?? 0), 0) / 4,
      );
      return Math.hypot(...middle.map((m, axis) => m - (position[axis] ?? 0)));
    };
    for (const [corners, shade] of faces.sort((a, b) => distance(b[0]) - distance(a[0])))
      this.face(
        corners.map((i) => c[i] as Point3),
        colour,
        shade,
      );
  }

  wallFace(wall: WallId, u: [number, number], z: [number, number], colour: string, d = 0, shade = 1): void {
    this.face(
      [
        onWall(wall, u[0], z[0], d),
        onWall(wall, u[1], z[0], d),
        onWall(wall, u[1], z[1], d),
        onWall(wall, u[0], z[1], d),
      ],
      colour,
      shade,
    );
  }

  place(id: PlaceId, colour: string): void {
    this.box(placeBox(id), colour);
  }

  write(text: string, at: Point3, size: number, colour: string): void {
    const [x, y] = project(this.view, at);
    this.ctx.font = `${size}px Georgia`;
    this.ctx.textAlign = 'center';
    this.ctx.fillStyle = colour;
    this.ctx.fillText(text, x, y);
  }
}

/** Where the light comes from in each pass. The candles have two places each, one for each way they lean. */
const LIGHTS: Partial<Record<Pass, { from: Point3; tint: string; reach: number }>> = {
  a: { from: [-0.51, 1.34, 1.16], tint: '#e8a558', reach: 900 },
  a2: { from: [-0.45, 1.34, 1.16], tint: '#e8a558', reach: 900 },
  b: { from: [0.45, 1.4, 1.12], tint: '#e8a558', reach: 900 },
  b2: { from: [0.51, 1.4, 1.12], tint: '#e8a558', reach: 900 },
  fire: { from: [-3.0, 3.4, 0.35], tint: '#d9642a', reach: 700 },
};
const CASTERS: PlaceId[] = [
  'armchair',
  'shelf',
  'clock',
  'diary',
  'candleA',
  'candleB',
  'innerStop',
  'mirror',
];

export function placeholder(sight: Sight): Picture {
  const passes: Picture['passes'] = {};
  for (const pass of PASSES) {
    const light = LIGHTS[pass];
    if (sight.time !== 'now' && pass !== 'still') continue;
    passes[pass] = [
      (ctx) => {
        const pen = new Pen(ctx, sight.view);
        draw(pen, ctx, sight, light?.from);
        ctx.globalCompositeOperation = 'multiply';
        if (light) {
          const [x, y] = project(sight.view, light.from);
          const near = sight.view === 'room';
          const glow = ctx.createRadialGradient(
            near ? x : 960,
            near ? y : 540,
            0,
            near ? x : 960,
            near ? y : 540,
            light.reach * 1.6,
          );
          glow.addColorStop(0, light.tint);
          glow.addColorStop(1, '#1a0f08');
          ctx.fillStyle = glow;
        } else
          ctx.fillStyle = sight.time === 'now' ? (sight.sky === 'day' ? '#aab4bc' : '#2a3038') : '#ffffff';
        ctx.fillRect(0, 0, 1920, 1080);
      },
    ];
  }
  return { key: JSON.stringify(sight), passes };
}

/** Throws the shadow of every solid thing on a wall. */
function shadows(pen: Pen, ctx: CanvasRenderingContext2D, wall: WallId, light: Point3): void {
  const { length } = layout.walls[wall];
  const origin = onWall(wall, 0, 0, 0);
  const normal = onWall(wall, 0, 0, 1).map((v, i) => v - (origin[i] ?? 0)) as Point3;
  const height = (p: Point3) => p.reduce((sum, v, i) => sum + (v - (origin[i] ?? 0)) * (normal[i] ?? 0), 0);
  const from = height(light);
  ctx.save();
  pen.path([
    onWall(wall, 0, 0, 0),
    onWall(wall, length, 0, 0),
    onWall(wall, length, layout.height, 0),
    onWall(wall, 0, layout.height, 0),
  ]);
  ctx.clip();
  for (const caster of CASTERS) {
    const corners = placeBox(caster);
    if (corners.some((c) => height(c) >= from - 0.02)) continue;
    const cast = corners.map((c) => {
      const t = from / (from - height(c));
      return light.map((v, i) => v + ((c[i] ?? 0) - v) * t) as Point3;
    });
    pen.shadow(cast);
  }
  ctx.restore();
}

function draw(pen: Pen, ctx: CanvasRenderingContext2D, sight: Sight, light?: Point3): void {
  const { time, view } = sight;
  const c = COLOURS[time];
  const h = layout.height;
  const wallEnd = (wall: WallId, u: number): Point3 => onWall(wall, u, 0, 0);
  const plan = [wallEnd('left', 0), wallEnd('left', 4.6), wallEnd('right', 0), wallEnd('right', 4.6)];
  pen.face([...plan, [3.6, -3, 0], [-3.6, -3, 0]], c.floor);
  pen.face(
    [...plan, [3.6, -3, 0], [-3.6, -3, 0]].map(([x, y]) => [x as number, y as number, h]),
    c.ceiling,
  );
  pen.wallFace('left', [0, 4.6], [0, h], c.wall, 0, 0.9);
  pen.wallFace('back', [0, 4.4], [0, h], c.wall);
  pen.wallFace('right', [0, 4.6], [0, h], c.wall, 0, 0.93);
  if (light) for (const wall of ['left', 'back', 'right'] as const) shadows(pen, ctx, wall, light);

  if (view !== 'door') drawEndWindow(pen, sight);
  drawCabinet(pen, sight);
  if (view !== 'door') {
    if (time !== 'before') pen.box(placeBox('shelf'), time === 'later' ? '#5d5a55' : '#3b2413');
    drawClock(pen, ctx, sight);
    drawLeftWall(pen, sight);
  }
  drawDoorWall(pen, sight);
  if (view === 'room') drawFurniture(pen, sight);
}

function drawEndWindow(pen: Pen, { time, blind }: Sight): void {
  const { u, z } = rangeOf('endWindow');
  pen.wallFace('back', u, z, { before: '#cfe3ea', now: '#07080c', later: '#b4b7b8' }[time]);
  for (let i = 1; i < 6; i++) {
    const x = u[0] + ((u[1] - u[0]) * i) / 6;
    pen.wallFace('back', [x - 0.012, x + 0.012], z, '#1c1a18');
  }
  if (time === 'now') pen.wallFace('back', u, [z[0] + 0.16 * blind, z[1]], '#7b6a4c');
  pen.wallFace('back', [u[0] - 0.05, u[1] + 0.05], [0.42, z[0]], COLOURS[time].wood);
}

function drawCabinet(pen: Pen, { cabinet, time, view }: Sight): void {
  const { u, z } = rangeOf('cabinet');
  const wood = COLOURS[time].wood;
  if (cabinet === 'shut') {
    pen.wallFace('back', u, z, wood);
    pen.wallFace('back', [u[1] - 0.14, u[1] - 0.08], [0.95, 1.08], '#c0a040');
    return;
  }
  pen.wallFace('back', u, z, time === 'before' ? '#7d725f' : '#17110c');
  const chalk = time !== 'later' && cabinet !== 'full';
  if (chalk) {
    const size = view === 'cabinet' ? 40 : 14;
    pen.write('PROPS IN HERE', onWall('back', 3.65, 1.5, 0), size, '#eee');
    pen.write('WHEN DONE', onWall('back', 3.65, 1.4, 0), size, '#eee');
  }
  if (cabinet === 'full')
    for (const [i, x] of [3.3, 3.45, 3.6, 3.76, 3.92].entries())
      pen.wallFace('back', [x, x + 0.1], [z[0], 1.75 - (i % 2) * 0.1], i > 2 ? '#8a6a40' : '#a17c4c');
  if (cabinet === 'fallen' || cabinet === 'shoes')
    for (const x of [3.32, 3.52, 3.72, 3.92])
      pen.wallFace('back', [x, x + 0.08], [z[0], z[0] + 0.1], '#8b4a2a');
  if (cabinet === 'fallen')
    pen.face(
      [
        onWall('back', 3.25, 0, 0.7),
        onWall('back', 4.0, 0, 0.6),
        onWall('back', 4.05, 0.7, 0),
        onWall('back', 3.2, 0.5, 0),
      ],
      wood,
    );
  if (cabinet !== 'niche' && cabinet !== 'fallen')
    pen.face(
      [
        onWall('back', u[0], z[0], 0),
        onWall('back', u[0] - 0.35, z[0], 0.7),
        onWall('back', u[0] - 0.35, z[1], 0.7),
        onWall('back', u[0], z[1], 0),
      ],
      wood,
    );
}

function drawClock(pen: Pen, ctx: CanvasRenderingContext2D, { time, view }: Sight): void {
  pen.box(placeBox('clock'), { before: '#d9d4c6', now: '#3a2312', later: '#5b564f' }[time]);
  const { u, z } = rangeOf('pendulum');
  pen.wallFace('back', u, z, '#120c08', 0.33);
  const middle = (u[0] + u[1]) / 2;
  if (time !== 'later')
    pen.wallFace('back', [middle - 0.01, middle + 0.01], [z[0] + 0.15, z[1]], '#c9a24b', 0.33);
  pen.wallFace(
    'back',
    [middle - 0.06, middle + 0.06],
    [z[0] + 0.08, z[0] + 0.2],
    time === 'later' ? '#4c7a62' : '#c9a24b',
    0.33,
  );
  const dial = placeBox('dial');
  const [x0, y0] = project(view, dial[4]);
  const [x1, y1] = project(view, dial[6]);
  ctx.beginPath();
  ctx.arc((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, 0, Math.PI * 2);
  ctx.fillStyle = '#d8ccb0';
  ctx.fill();
  if (view !== 'clock') return;
  ctx.strokeStyle = '#2a1c10';
  ctx.lineWidth = 5;
  for (const mark of Object.keys(MARKS) as Time[]) {
    const [x, y] = markPoint(mark);
    ctx.beginPath();
    if (mark === 'later') ctx.arc(x, y, 20, 0, Math.PI * 2);
    else if (mark === 'before') {
      ctx.rect(x - 22, y, 44, 18);
      ctx.rect(x - 14, y - 18, 28, 18);
    } else {
      ctx.moveTo(x, y - 26);
      ctx.quadraticCurveTo(x + 24, y + 8, x, y + 22);
      ctx.quadraticCurveTo(x - 24, y + 8, x, y - 26);
    }
    ctx.stroke();
    if (mark === time) {
      ctx.beginPath();
      ctx.moveTo((x0 + x1) / 2, (y0 + y1) / 2);
      ctx.lineTo((x0 + x1) / 2 + (x - (x0 + x1) / 2) * 0.62, (y0 + y1) / 2 + (y - (y0 + y1) / 2) * 0.62);
      ctx.stroke();
    }
  }
}

function drawLeftWall(pen: Pen, { time }: Sight): void {
  pen.box(placeBox('innerDoor'), { before: '#5b4530', now: '#2e1c10', later: '#55504a' }[time]);
  pen.wallFace('left', [3.42, 3.5], [0.95, 1.05], '#b0924a', 0.02);
  pen.place('innerStop', '#8f887a');
  pen.box(wallBox('left', { u: [1.85, 3.25], z: [0, layout.height], d: [0, 0.3] }), COLOURS[time].wall);
  pen.wallFace('left', [2.15, 2.95], [0, 0.95], '#0d0907', 0.31);
  if (time === 'now') pen.wallFace('left', [2.3, 2.8], [0.05, 0.2], '#d9601e', 0.32);
  if (time !== 'before') pen.place('mirror', time === 'now' ? '#6f7a7a' : '#8e9190');
}

function drawDoorWall(pen: Pen, { door, floor, wall, sideWindow, looseStone, time }: Sight): void {
  const { u } = rangeOf('gardenDoor');
  const hole = { before: '#e9edd8', now: '#050507', later: '#a9abab' }[time];
  const wood = { before: '#a5855a', now: '#4f3118', later: '#66605a' }[time];
  pen.wallFace('right', u, [0, 2], hole);

  if (floor === 'stop') pen.place('stop', '#9b9383');
  if (floor === 'mortar')
    pen.box(wallBox('right', { u: [0.5, 1.1], z: [0, 0.005], d: [0.55, 0.9] }), '#5e6163');

  if (time === 'before') {
    for (const x of [0.42, 1.1]) {
      pen.box(wallBox('right', { u: [x, x + 0.1], z: [0.08, 2], d: [0, 0.1] }), wood);
      pen.box(wallBox('right', { u: [x - 0.02, x + 0.12], z: [0, 0.08], d: [-0.02, 0.12] }), '#33363a');
    }
    for (let row = 0; row < 7; row++)
      for (let i = 0; i < 2; i++)
        pen.wallFace(
          'right',
          [1.42 + i * 0.25, 1.67 + i * 0.25],
          [0.2 + row * 0.25, 0.45 + row * 0.25],
          '#9d917b',
        );
  }
  if (door === 'standing') pen.wallFace('right', u, [0, 2], wood, 0.02);
  if (door.startsWith('shut') || door.startsWith('boards')) {
    const bend = door.startsWith('shut') ? Number(door.slice(4)) * 0.05 : 0.04;
    const middle = (u[0] + u[1]) / 2;
    pen.face(
      [
        onWall('right', u[0], 0, 0),
        onWall('right', middle, 0, bend),
        onWall('right', middle, 2, bend),
        onWall('right', u[0], 2, 0),
      ],
      wood,
    );
    pen.face(
      [
        onWall('right', middle, 0, bend),
        onWall('right', u[1], 0, 0),
        onWall('right', u[1], 2, 0),
        onWall('right', middle, 2, bend),
      ],
      wood,
      0.85,
    );
    for (const z of [0.6, 1.1, 1.65]) pen.wallFace('right', [0.98, 1.36], [z, z + 0.06], '#8d8d90', 0.05);
  }
  if (door.startsWith('boards') || door === 'standing') {
    const plank = time === 'now' ? '#a17c4c' : '#8a857c';
    for (const z of [0.45, 0.95, 1.45])
      pen.box(wallBox('right', { u: [0.2, 1.42], z: [z, z + 0.18], d: [0.08, 0.12] }), plank);
    const count = door === 'standing' ? 2 : Number(door.slice(6));
    for (let i = 0; i < count; i++) {
      const x = 0.6 + i * 0.28;
      pen.face(
        [
          onWall('right', x, 0, 0.62),
          onWall('right', x + 0.1, 0, 0.62),
          onWall('right', x + 0.1, 1.55, 0.12),
          onWall('right', x, 1.55, 0.12),
        ],
        plank,
      );
    }
    if (time === 'now')
      for (let i = count; i < 2; i++)
        pen.face(
          [
            onWall('right', 1.5 + i * 0.15, 0, 0.35),
            onWall('right', 1.6 + i * 0.15, 0, 0.35),
            onWall('right', 1.6 + i * 0.15, 1.7, 0.02),
            onWall('right', 1.5 + i * 0.15, 1.7, 0.02),
          ],
          plank,
        );
  }
  if (door === 'fallen' || door === 'tilted') {
    const lift = door === 'tilted' ? 0.3 : 0.05;
    pen.face(
      [
        onWall('right', 0.25, 0.02, 0.1),
        onWall('right', 1.25, 0.02, 0.1),
        onWall('right', 1.3, lift, 2.05),
        onWall('right', 0.3, lift, 2.05),
      ],
      wood,
    );
  }

  const mark = rangeOf('markedStone');
  if (wall === 'marked') {
    pen.wallFace('right', mark.u, mark.z, '#b5a88e');
    pen.write('♢', onWall('right', 1.67, 1.06, 0), 46, '#4a3a28');
  } else if (wall === 'packet' || wall === 'key' || wall === 'stain' || wall === 'hollow') {
    pen.wallFace('right', mark.u, mark.z, '#0c0a08');
    const inside = { packet: '#e8dfc4', key: '#b0502a', stain: '#5b2414', hollow: '#3d3a36' }[wall];
    pen.wallFace('right', [1.58, 1.76], [1.02, 1.08], inside);
  } else if (wall === 'crack') {
    pen.wallFace('right', mark.u, [mark.z[0], mark.z[0] + 0.012], '#1a120b');
    pen.wallFace('right', [mark.u[0], mark.u[0] + 0.012], mark.z, '#1a120b');
  }
  if (time === 'later') pen.place('fallenStone', '#8b8c8c');
  if (looseStone) {
    pen.place('looseStone', '#b3a88f');
  }

  const w = rangeOf('sideWindow');
  pen.wallFace(
    'right',
    w.u,
    w.z,
    {
      clean: '#cfe3ea',
      lights: '#050507',
      dark: '#050507',
      near: '#050507',
      face: '#2c2c2a',
      broken: '#101216',
      dirty: '#8c8c86',
      dirtyBroken: '#8c8c86',
    }[sideWindow],
  );
  if (sideWindow === 'face')
    pen.box(wallBox('right', { u: [2.14, 2.4], z: [1.3, 1.74], d: [-0.02, 0] }), '#c9c4b4');
  if (sideWindow === 'lights' || sideWindow === 'near' || sideWindow === 'face')
    for (const x of [2.2, 2.31]) pen.wallFace('right', [x, x + 0.02], [1.52, 1.545], '#ffd890');
  for (const x of [2.18, 2.36]) pen.wallFace('right', [x, x + 0.018], w.z, '#1b1a18');
}

function drawFurniture(pen: Pen, { time, rug, plate }: Sight): void {
  if (time === 'now') {
    pen.place('carpet', '#4c2020');
    pen.place('rug', '#6d5636');
    if (rug === 'hollow') pen.box(floorBox({ x: [-2.4, -1.9], y: [3.2, 3.5], z: [0, 0.03] }), '#4a3a25');
    if (plate) pen.box(floorBox({ x: [-2.2, -1.9], y: [4.0, 4.25], z: [0, 0.08] }), '#d8d2c2');
  }
  if (time !== 'before') pen.place('armchair', time === 'now' ? '#40291f' : '#6b665f');
  pen.place('table', { before: '#b0915f', now: '#3e2614', later: '#6e6a63' }[time]);
  if (time === 'now') {
    pen.place('diary', '#dccfa8');
    pen.place('candleA', '#eadfb8');
    pen.place('candleB', '#eadfb8');
  } else if (time === 'before') {
    for (const x of [-0.3, 0, 0.3])
      pen.box(floorBox({ x: [x - 0.05, x + 0.05], y: [1.1, 1.2], z: [0.76, 0.87] }), '#e6e2d6');
  } else pen.box(floorBox({ x: [-0.35, 0.4], y: [0.9, 1.4], z: [0.76, 0.86] }), '#a5a29a');
}
