import type { Paint, Picture } from '../engine/view/picture';
import { PASSES_IN } from './ravine/light';
import { inRuin, type Time } from './state';

export type Box = [x: number, y: number, w: number, h: number];
/** The list that `art/study/paint.py` and `art/kitchen/pictures.py` write. `null` for a part that can not be seen in that view, or a value that looks the same. */
export type Index = Record<
  string,
  {
    parts: Record<string, Record<string, Box | null> | null>;
    /** The rectangle round the pendulum at rest, where there is one. */
    swing?: Box;
    /** Where each thing is in it, if the mist has to know. */
    masks?: boolean;
  }
>;

const LIGHTS = {
  now: ['still', 'a', 'a2', 'b', 'b2', 'fire'],
  before: ['still', 'a'],
  later: ['still'],
} satisfies Record<Time, string[]>;

/** The great cellar has one candle, and hardly a light of its own. */
export const CELLAR_LIGHTS = ['still', 'a', 'a2'];

/** Upstairs he has one candle, and on the roof a lantern. */
export const UPSTAIRS_LIGHTS: RoomLights = { now: CELLAR_LIGHTS, before: LIGHTS.before, later: LIGHTS.later };

/** The lights in the pictures of a room, if they are not those that go with the time. Under the hill they go with the view. */
export type RoomLights = string[] | Record<Time, string[]> | ((view: string) => string[]);

/** Out on the grass there is only the day. Inside there are more lights the further he goes. */
export const RAVINE_LIGHTS: RoomLights = (view) => LIGHTS.now.slice(0, PASSES_IN[view]?.length ?? 1);

/** On the shore there is one light, and it is not the moon. */
export const SHORE_LIGHTS = ['still'];

/** The sun in four places and the sky, for as long as the years run. At the end of them there is one light again. */
export const RUN_LIGHTS: RoomLights = (view) => (view.endsWith('end') ? LIGHTS.later : LIGHTS.now);

/** In the other house there are the stone, the haze and her light. On the morning after there is the sun. */
export const OTHER_LIGHTS: RoomLights = (view) => (view === 'dawn' ? LIGHTS.before : LIGHTS.now);

/** On the 20th there is one grey light by day, and below there is the fire. In the evening there are the candles again. */
export const STEPS_LIGHTS: RoomLights = (view) =>
  view === 'bound' || view === 'arm' ? LIGHTS.now : view === 'daykitchen' ? ['still', 'fire'] : LIGHTS.before;

/** In the last night the candles are as they always were. Close to the page each of them is one light. In the ruin there is the sun. */
export const LAST_LIGHTS: RoomLights = (view) =>
  view === 'first' || view === 'page'
    ? ['still', 'a', 'b', 'fire']
    : inRuin(view)
      ? LIGHTS.before
      : LIGHTS.now;

/** In the pass `swing`: the number of the column that holds the shape. The one after it holds the relief. */
export const SHAPE_COLUMN = LIGHTS.now.length;

interface Layer {
  part: string;
  image: HTMLImageElement;
  box: Box;
}

/** The rows in each file, from the top. */
export const rowsOf = (time: Time, lights: RoomLights = LIGHTS, view = ''): string[] => [
  ...(typeof lights === 'function' ? lights(view) : Array.isArray(lights) ? lights : lights[time]),
  'relief',
];

/** The only picture with one more row, `day`: the study at night, for the days that run past while the clock runs away. */
export const DAY_PICTURE = 'room-now';

/** What a room has to say about itself so that its pictures can be put together. */
export interface Seen {
  view: string;
  time: Time;
  sky?: 'night' | 'day';
}

/** Loads the pictures of one room and puts them together. */
export class RoomArt<S extends Seen> {
  private readonly images = new Map<string, HTMLImageElement>();
  private readonly near = new Map<string, HTMLImageElement>();
  private readonly swings = new Map<string, HTMLImageElement>();
  private readonly masks = new Map<string, HTMLImageElement>();
  private index: Index = {};
  private loading?: Promise<void>;
  private readonly listeners = new Set<(part: number) => void>();
  private readonly folder: string;

  constructor(
    room: string,
    /** Which parts have to be drawn over the whole picture. */
    private readonly partsOf: (sight: S) => [part: string, value: string][],
    private readonly lights?: RoomLights,
  ) {
    this.folder = `${import.meta.env.BASE_URL}art/${room}`;
  }

  /** Can be asked for as often as one likes. If it fails, the next one to ask tries again. */
  load(progress: (part: number) => void = () => {}): Promise<void> {
    this.listeners.add(progress);
    this.loading ??= this.fetchAll((part) => {
      for (const listener of this.listeners) listener(part);
    }).catch((error) => {
      this.loading = undefined;
      throw error;
    });
    return this.loading.finally(() => this.listeners.delete(progress));
  }

  private async fetchAll(progress: (part: number) => void): Promise<void> {
    const { folder } = this;
    this.index = (await (await fetch(`${folder}/index.json`)).json()) as Index;
    const names = Object.entries(this.index).flatMap(([key, { parts }]) => [
      key,
      ...Object.entries(parts).flatMap(([part, values]) =>
        Object.entries(values ?? {})
          .filter(([, box]) => box)
          .map(([value]) => `${key}-${part}-${value}`),
      ),
    ]);
    const queue = [
      ...names.map((name) => ({ name, from: 'oil', to: this.images })),
      ...Object.keys(this.index).map((name) => ({ name, from: 'near', to: this.near })),
      ...Object.keys(this.index)
        .filter((name) => this.index[name]?.swing)
        .map((name) => ({ name, from: 'swing', to: this.swings })),
      ...Object.keys(this.index)
        .filter((name) => this.index[name]?.masks)
        .map((name) => ({ name, from: 'masks', to: this.masks })),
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

  /**
   * The picture is put together when it is drawn, and not before: somebody who goes to a new place is asked for its
   * picture first, and its files are waited for after that.
   */
  paint(sight: S): Picture {
    let made: Picture | undefined;
    const picture = () => {
      made ??= this.compose(sight);
      return made;
    };
    return {
      get key() {
        return picture().key;
      },
      get passes() {
        return picture().passes;
      },
    };
  }

  private compose(sight: S): Picture {
    const key = `${sight.view}-${sight.time}`;
    const lit = rowsOf(sight.time, this.lights, sight.view);
    const rows = key === DAY_PICTURE ? [...lit, 'day'] : lit;
    const layers: Layer[] = [];
    const base = this.images.get(key);
    if (base) layers.push({ part: '', image: base, box: [0, 0, 1920, 1080] });
    const used: string[] = [];
    for (const [part, value] of this.partsOf(sight)) {
      const box = this.index[key]?.parts[part]?.[value];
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
    // The pendulum needs only the upper half of this pass. What the mist has to know lies in the lower half.
    const masks = this.masks.get(key);
    passes.swing = [
      ...this.pendulum(key, rows, layers),
      ...(masks ? [(ctx: CanvasRenderingContext2D) => ctx.drawImage(masks, 0, 540, 1920, 540)] : []),
    ];
    const near = this.near.get(key);
    if (near) passes.near = [(ctx) => ctx.drawImage(near, 0, 0, 1920, 1080)];
    return { key: [key, day, ...used].join(' '), passes };
  }
}
