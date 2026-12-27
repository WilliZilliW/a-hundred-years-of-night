import type { Paint, Picture } from '../../engine/view/picture';
import { VIEWS } from './layout';
import type { Sight } from './sight';
import type { Time } from './state';

/** The two sets of files that `art/study/paint.py` makes. */
export type ArtSet = 'plain' | 'oil';

export type Box = [x: number, y: number, w: number, h: number];
/** `null` for a part that can not be seen in that view, or a value that looks the same. */
export type Index = Record<
  string,
  {
    parts: Record<string, Record<string, Partial<Record<ArtSet, Box | null>>> | null>;
    /** The rectangle round the pendulum at rest, where there is one. */
    swing?: Box;
  }
>;

const LIGHTS = {
  now: ['still', 'a', 'a2', 'b', 'b2', 'fire'],
  before: ['still', 'a'],
  later: ['still'],
} satisfies Record<Time, string[]>;

/** In the pass `swing`: the number of the column that holds the shape. The one after it holds the relief. */
export const SHAPE_COLUMN = LIGHTS.now.length;

interface Layer {
  part: string;
  image: HTMLImageElement;
  box: Box;
}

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
  'pendulum',
] as const satisfies (keyof Sight)[];
const ORDER_LATER = ['door', 'cabinet', 'wall', 'pendulum'] as const satisfies (keyof Sight)[];

const folder = `${import.meta.env.BASE_URL}art/study`;

/** Which parts have to be drawn over the whole picture. */
export function partsOf(sight: Sight): [part: string, value: string][] {
  const { door, time } = sight;
  if (time === 'later' && door === 'standing')
    return [
      ['door', door],
      ['pendulum', sight.pendulum],
    ];
  const braced = door.startsWith('boards');
  return (time === 'later' ? ORDER_LATER : ORDER)
    .filter((part) => !(braced && (part === 'floor' || part === 'wall')))
    .map((part) => [part, String(sight[part])]);
}

/** Loads one set of pictures and puts them together. */
export class StudyArt {
  private readonly images = new Map<string, HTMLImageElement>();
  private readonly near = new Map<string, HTMLImageElement>();
  private readonly swings = new Map<string, HTMLImageElement>();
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
      ...Object.keys(this.index)
        .filter((name) => this.index[name]?.swing)
        .map((name) => ({ name, from: 'swing', to: this.swings })),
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

  /**
   * The pendulum alone, once for every light, side by side: first the lights, then its shape, then its relief.
   * It is cut from the whole pictures, in which it hangs still. The look turns it and lays it over the empty clock.
   */
  private pendulum(key: string, rows: string[], layers: Layer[]): Paint[] {
    const box = this.index[key]?.swing;
    const shape = this.swings.get(key);
    if (!box || !shape) return [];
    const [x, y, w, h] = box;
    const columns = [...LIGHTS.now.map((light) => rows.indexOf(light)), -1, rows.indexOf('relief')];
    return columns.flatMap((row, column): Paint[] => {
      if (column === SHAPE_COLUMN) return [(ctx) => ctx.drawImage(shape, column * w, 0)];
      if (row < 0) return [];
      return layers
        .filter(({ part }) => part !== 'pendulum')
        .map(({ image, box: [a, b, c, d] }) => (ctx) => {
          ctx.beginPath();
          ctx.rect(column * w, 0, w, h);
          ctx.clip();
          ctx.drawImage(image, 0, row * d, c, d, column * w + a - x, b - y, c, d);
        });
    });
  }

  /** Where the pendulum hangs in a view: left, top, width and height. */
  swing(view: string, time: Time): Box | undefined {
    return this.index[`${view}-${time}`]?.swing;
  }

  paint(sight: Sight): Picture {
    const key = `${sight.view}-${sight.time}`;
    const rows = rowsOf(this.set, sight.time);
    const layers: Layer[] = [];
    const base = this.images.get(key);
    if (base) layers.push({ part: '', image: base, box: [0, 0, 1920, 1080] });
    const used: string[] = [];
    for (const [part, value] of partsOf(sight)) {
      const box = this.index[key]?.parts[part]?.[value]?.[this.set];
      const image = this.images.get(`${key}-${part}-${value}`);
      if (!box || !image) continue;
      layers.push({ part, image, box });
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
    passes.swing = this.pendulum(key, rows, layers);
    const near = this.near.get(key);
    if (near) passes.near = [(ctx) => ctx.drawImage(near, 0, 0, 1920, 1080)];
    return { key: [this.set, key, day, ...used].join(' '), passes };
  }
}

/** The rows in the maps that `art/study/age.py` makes, from the top. Tonight the painting is whole and needs none. */
export const AGE_ROWS = ['cover', 'lines', 'lift'];
export const AGED: Time[] = ['before', 'later'];

/** The painted pictures again, with maps of what is not painted yet and of what has fallen off. */
export class AgedArt {
  private readonly maps = new Map<string, HTMLImageElement>();

  constructor(private readonly pictures: StudyArt) {}

  async load(progress: (part: number) => void): Promise<void> {
    await this.pictures.load((part) => progress(part * 0.9));
    await Promise.all(
      VIEWS.flatMap((view) => AGED.map((time) => `${view}-${time}`))
        .filter((key) => !this.maps.has(key))
        .map(async (key) => {
          const image = new Image();
          image.src = `${folder}/age/${key}.webp`;
          await image.decode();
          this.maps.set(key, image);
        }),
    );
    progress(1);
  }

  paint(sight: Sight): Picture {
    const picture = this.pictures.paint(sight);
    const map = this.maps.get(`${sight.view}-${sight.time}`);
    if (map)
      for (const [row, pass] of AGE_ROWS.entries())
        picture.passes[pass] = [(ctx) => ctx.drawImage(map, 0, row * 1080, 1920, 1080, 0, 0, 1920, 1080)];
    return picture;
  }
}
