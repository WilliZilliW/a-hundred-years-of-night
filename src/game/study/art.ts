import type { Paint, Picture } from '../../engine/view/picture';
import type { Sight } from './sight';
import type { Time } from './state';

/** The two sets of files that `art/study/paint.py` makes. */
export type ArtSet = 'plain' | 'oil';

type Box = [x: number, y: number, w: number, h: number];
/** `null` for a part that can not be seen in that view, or a value that looks the same. */
export type Index = Record<
  string,
  { parts: Record<string, Record<string, Partial<Record<ArtSet, Box | null>>> | null> }
>;

const LIGHTS: Record<Time, string[]> = {
  now: ['still', 'a', 'a2', 'b', 'b2', 'fire'],
  before: ['still', 'a'],
  later: ['still'],
};

/** The rows in each file, from the top. The room at night has one more, for the days that run past. */
export const rowsOf = (set: ArtSet, time: Time): string[] => [
  ...LIGHTS[time],
  ...(set === 'oil' ? ['relief'] : []),
  ...(time === 'now' ? ['day'] : []),
];

/** The only picture that has the row `day`. The clock runs away in this view. */
export const DAY_PICTURE = 'room-now';

/** Parts from far to near. What stands in front is drawn last. */
const ORDER = [
  'dial',
  'blind',
  'looseStone',
  'cabinet',
  'wall',
  'sideWindow',
  'door',
  'floor',
  'rug',
  'plate',
] as const satisfies (keyof Sight)[];
const ORDER_LATER = ['door', 'cabinet', 'wall'] as const satisfies (keyof Sight)[];

const folder = `${import.meta.env.BASE_URL}art/study`;

/** Which parts have to be drawn over the whole picture. */
export function partsOf(sight: Sight): [part: string, value: string][] {
  const { door, time } = sight;
  if (time === 'later' && door === 'standing') return [['door', door]];
  const braced = door.startsWith('boards');
  return (time === 'later' ? ORDER_LATER : ORDER)
    .filter((part) => !(braced && (part === 'floor' || part === 'wall')))
    .map((part) => [part, String(sight[part])]);
}

/** Loads one set of pictures and puts them together. */
export class StudyArt {
  private readonly images = new Map<string, HTMLImageElement>();
  private readonly near = new Map<string, HTMLImageElement>();
  private index: Index = {};
  private ready = false;

  constructor(private readonly set: ArtSet) {}

  async load(progress: (part: number) => void): Promise<void> {
    if (this.ready) return;
    this.index = (await (await fetch(`${folder}/index.json`)).json()) as Index;
    const names = Object.entries(this.index).flatMap(([key, { parts }]) => [
      key,
      ...Object.entries(parts).flatMap(([part, values]) =>
        Object.entries(values ?? {})
          .filter(([, boxes]) => boxes[this.set])
          .map(([value]) => `${key}-${part}-${value}`),
      ),
    ]);
    const queue = [
      ...names.map((name) => ({ name, from: this.set as string, to: this.images })),
      ...Object.keys(this.index).map((name) => ({ name, from: 'near', to: this.near })),
    ];
    const total = queue.length;
    let done = 0;
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const image = new Image();
        image.src = `${folder}/${next.from}/${next.name}.webp`;
        await image.decode();
        next.to.set(next.name, image);
        progress(++done / total);
      }
    };
    await Promise.all(Array.from({ length: 8 }, worker));
    this.ready = true;
  }

  paint(sight: Sight): Picture {
    const key = `${sight.view}-${sight.time}`;
    const rows = rowsOf(this.set, sight.time);
    const layers: { image: HTMLImageElement; box: Box }[] = [];
    const base = this.images.get(key);
    if (base) layers.push({ image: base, box: [0, 0, 1920, 1080] });
    const used: string[] = [];
    for (const [part, value] of partsOf(sight)) {
      const box = this.index[key]?.parts[part]?.[value]?.[this.set];
      const image = this.images.get(`${key}-${part}-${value}`);
      if (!box || !image) continue;
      layers.push({ image, box });
      used.push(`${part}-${value}`);
    }
    const day = sight.sky === 'day' && key === DAY_PICTURE;
    const passes: Record<string, Paint[]> = {};
    for (const [i, pass] of rows.entries()) {
      if (pass === 'day') continue;
      passes[pass] = layers.map(({ image, box: [x, y, w, h] }, layer) => (ctx) => {
        const row = day && pass === 'still' && layer === 0 ? rows.indexOf('day') : i;
        ctx.drawImage(image, 0, row * h, w, h, x, y, w, h);
      });
    }
    const near = this.near.get(key);
    if (near) passes.near = [(ctx) => ctx.drawImage(near, 0, 0, 1920, 1080)];
    return { key: [this.set, key, day, ...used].join(' '), passes };
  }
}
