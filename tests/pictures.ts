import { existsSync, readFileSync } from 'node:fs';
import { hotspotsFor } from '../src/engine/core/rules';
import type { GameState, HotspotDef } from '../src/engine/core/types';
import { boundsOf } from '../src/engine/view/hotspots';
import { DAY_PICTURE, type Index, rowsOf, type Seen } from '../src/game/room-art';
import { house } from '../src/game/rules';
import type { HouseFlags } from '../src/game/state';

type House = GameState<HouseFlags>;
type Spot = HotspotDef<HouseFlags>;

/** Width and height from the first bytes of a WebP file, in each of its three forms. */
function sizeOf(file: string): [number, number] {
  const b = readFileSync(file);
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (kind === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
  }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

/** The inventory and the buttons lie on top of the picture. */
const HUD = [
  { x: 0, y: 950, w: 380, h: 130 },
  { x: 1460, y: 966, w: 460, h: 114 },
];
const MIN = 83;

/** Lays a grid over every hotspot and counts the part of it that can really be clicked. */
function hardToHit(spots: Spot[]): string[] {
  const boxes = spots.map((h) => boundsOf(h.area));
  const inside = (b: { x: number; y: number; w: number; h: number }, x: number, y: number) =>
    x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
  return boxes.flatMap((box, i) => {
    const step = 8;
    let free = 0;
    for (let x = box.x + step / 2; x < box.x + box.w; x += step)
      for (let y = box.y + step / 2; y < box.y + box.h; y += step)
        if (![...boxes.slice(i + 1), ...HUD].some((b) => inside(b, x, y))) free += step * step;
    const id = spots[i]?.id ?? '';
    if (Math.min(box.w, box.h) < MIN) return [`${id} is only ${box.w} x ${box.h}`];
    if (box.x < 0 || box.y < 0 || box.x + box.w > 1920 || box.y + box.h > 1080) return [`${id} is outside`];
    return free < MIN * MIN * 0.75 ? [`${id} is mostly covered: ${free} square units free`] : [];
  });
}

export function spotProblems(states: House[]): string[] {
  const sets = new Map<string, Spot[]>();
  for (const state of states) {
    const spots = hotspotsFor(house, state);
    sets.set(spots.map((h) => h.id).join(), spots);
  }
  return [...new Set([...sets.values()].flatMap(hardToHit))];
}

/** Pictures of something that can be seen but has not been painted. */
export function missingPictures<S extends Seen>(
  room: string,
  index: Index,
  pictured: Record<string, object>,
  partsOf: (sight: S) => [string, string][],
  sights: Iterable<S>,
): string[] {
  const missing = new Set<string>();
  for (const sight of sights) {
    const key = `${sight.view}-${sight.time}`;
    if (!index[key]) missing.add(key);
    const whole = pictured[sight.time] as Record<string, unknown>;
    for (const [part, value] of partsOf(sight)) {
      if (value === String(whole[part]) || index[key]?.parts[part] === null) continue;
      const box = index[key]?.parts[part]?.[value];
      const name = `${key}-${part}-${value}`;
      if (box === undefined || (box && !existsSync(`public/art/${room}/oil/${name}.webp`))) missing.add(name);
    }
  }
  return [...missing];
}

/** Pictures whose size is not the one in the list. */
export function wrongSizes(room: string, index: Index): string[] {
  const wrong: string[] = [];
  const check = (file: string, width: number, height: number) => {
    const [w, h] = sizeOf(`public/art/${room}/${file}.webp`);
    if (w !== width || h !== height) wrong.push(`${file}: ${w} x ${h}, not ${width} x ${height}`);
  };
  for (const [key, { parts, swing }] of Object.entries(index)) {
    const rows = rowsOf(key.split('-')[1] as Seen['time']).length;
    check(`oil/${key}`, 1920, 1080 * (rows + (key === DAY_PICTURE ? 1 : 0)));
    for (const [part, values] of Object.entries(parts))
      for (const [value, box] of Object.entries(values ?? {}))
        if (box) check(`oil/${key}-${part}-${value}`, box[2], box[3] * rows);
    if (swing) check(`swing/${key}`, swing[2], swing[3]);
  }
  return wrong;
}
