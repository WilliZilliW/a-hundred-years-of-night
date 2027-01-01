import { existsSync, readFileSync } from 'node:fs';
import { DAY_PICTURE, type Index, type RoomLights, rowsOf, type Seen } from '../src/game/room-art';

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

/** Pictures whose size is not the one in the list. `lights` are the room's own, if it has fewer than the others. */
export function wrongSizes(room: string, index: Index, lights?: RoomLights): string[] {
  const wrong: string[] = [];
  const check = (file: string, width: number, height: number) => {
    const [w, h] = sizeOf(`public/art/${room}/${file}.webp`);
    if (w !== width || h !== height) wrong.push(`${file}: ${w} x ${h}, not ${width} x ${height}`);
  };
  for (const [key, { parts, swing }] of Object.entries(index)) {
    const [view, time] = key.split('-');
    const rows = rowsOf(time as Seen['time'], lights, view).length;
    check(`oil/${key}`, 1920, 1080 * (rows + (key === DAY_PICTURE ? 1 : 0)));
    for (const [part, values] of Object.entries(parts))
      for (const [value, box] of Object.entries(values ?? {}))
        if (box) check(`oil/${key}-${part}-${value}`, box[2], box[3] * rows);
    if (swing) check(`swing/${key}`, swing[2], swing[3]);
  }
  return wrong;
}
