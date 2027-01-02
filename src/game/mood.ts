import { leaning } from './cellar/below';
import { type Own, strengths } from './lights';
import { morningLight, stoneLight } from './other/light';
import { type Lamps, lampsIn, PASSES_IN, ROUND, slowEyes } from './ravine/light';
import { Days, type Sky, skyOf } from './run/sky';
import { byDay, type HouseFlags, paintedTime, presence, roomOf, type State, type Time } from './state';
import { kitchenLight } from './steps/light';
import { begun } from './upstairs/state';

const windy = (flags: HouseFlags): boolean => flags.chapter === 4 && !begun(flags);

/** How strongly each light shines right now. The names are the passes of a picture. */
export interface Light {
  /** Everything that does not move: the night, the daylight, the grey. */
  still: number;
  /** The first candle with its flame leaning left and right. In daylight this is the sun. */
  a: number;
  a2: number;
  b: number;
  b2: number;
  fire: number;
  flames: { height: number; lean: number }[];
}

/** Smooth random movement between -1 and 1, the same every time it is asked. */
export function waver(seconds: number, perSecond: number, seed: number): number {
  const t = seconds * perSecond;
  const i = Math.floor(t);
  const f = t - i;
  const at = (n: number) => {
    const x = Math.sin((n + seed * 57.31) * 127.1) * 43758.5453;
    return (x - Math.floor(x)) * 2 - 1;
  };
  return at(i) + (at(i + 1) - at(i)) * f * f * (3 - 2 * f);
}

/**
 * The light of the room. It follows the state by itself, and cues may take hold of it.
 * It only ever gets darker in a hurry, never brighter, so nothing can flash.
 */
export class Mood {
  candles = 1;
  fire = 1;
  still = 1;
  private wantedCandles = 1;
  private wantedFire = 1;
  /** No flame gets higher than this while something holds it down. */
  private held = 1;
  private time: Time = 'now';
  private seconds = 0;
  /** How strong each candle and the fire are in themselves. Most are lit, and some are out. */
  private own: Own = { a: 1, b: 1, fire: 1 };
  private wantedOwn: Own = { a: 1, b: 1, fire: 1 };
  private place = '';
  /** In the great cellar no flame moves, except for the one that leans. */
  private air: 'room' | 'dead' | 'breath' = 'room';
  private lean = 0;
  /** How restless the flames are. On the fourth evening there is wind in the house. */
  private gust = 1;
  /** Under the hill every light has a strength of its own. `lamps` is how they are, and `wantedLamps` how they will be. */
  private lamps?: Lamps;
  private wantedLamps?: Lamps;
  private lampView = '';
  /** Something goes round the pit, and each flame bows as it goes by. */
  private circling = false;
  private round = 0;
  /** How far the flame in his hand leans in at the hole, before it stands up. */
  private bent = 0;
  /** In the other house the stone glows, and on the morning after there is a sun. In the kitchen there is a fire by day too. */
  private other?: 'stone' | 'morning' | 'kitchen';
  /** Close to the paper a flame is one light, and does not lean. */
  private reading = false;
  /** The sun, in the night in which the years run away. */
  private readonly days = new Days();
  private sky?: Sky;

  /** `soft`: for somebody who would rather have it slowly. */
  follow(state: State, soft = false): void {
    this.sky = skyOf(state, soft);
    if (!this.sky) this.days.forget();
    this.followLamps(state);
    this.wantedOwn = strengths(state);
    // In another place they have been like that for a while.
    if (state.view !== this.place) this.own = { ...this.wantedOwn };
    this.place = state.view;
    this.other =
      state.view === 'daykitchen'
        ? 'kitchen'
        : byDay(state.view)
          ? 'morning'
          : roomOf(state.view) === 'other'
            ? 'stone'
            : undefined;
    const time = paintedTime(state);
    const air = roomOf(state.view) !== 'cellar' ? 'room' : leaning(state) ? 'breath' : 'dead';
    // When it stands up again while he looks on, it takes its time.
    if (this.air === 'room') this.lean = air === 'breath' ? 1 : 0;
    this.air = air;
    this.held = 1;
    this.gust = windy(state.flags) ? (state.view === 'roof' ? 2.1 : 1.5) : 1;
    const near = presence(state) && !this.wantedLamps;
    this.reading = state.view === 'first' || state.view === 'page';
    // Two beads of light, and between them there is just enough to write by.
    this.wantedCandles = near ? (this.reading ? 0.6 : 0.3) : 1;
    this.wantedFire = near ? 0.7 : 1;
    if (time !== this.time) {
      this.time = time;
      this.still = 1;
      this.candles = this.wantedCandles;
      this.fire = this.wantedFire;
    }
  }

  private followLamps(state: State): void {
    const { view } = state;
    if (roomOf(view) !== 'ravine') {
      this.lamps = this.wantedLamps = undefined;
      this.circling = false;
      this.lampView = '';
      return;
    }
    const wanted = lampsIn(state);
    const slow = slowEyes(state);
    if (view !== this.lampView) {
      // Another place. Only his eyes need time, and they keep what they have when he looks up from the pit.
      const still = !slow ? wanted.still : this.seeing ? (this.lamps?.still ?? 0) : 0.12;
      this.lamps = { ...wanted, still };
    }
    this.seeing = slow;
    this.lampView = view;
    this.wantedLamps = wanted;
    this.circling = presence(state);
  }
  private seeing = false;

  /** From now on something goes round the pit. The state has the last word. */
  circle(on: boolean): void {
    this.circling = on;
  }

  /** The flame leans inwards a little, and then it stands up. */
  bow(): void {
    this.bent = 1;
  }

  /** A few days go by in a hurry. */
  rush(): void {
    this.days.rush();
  }

  /** Sets the light at once. It goes back to normal by itself, slowly. */
  drop(candles: number, fire = candles): void {
    this.candles = Math.min(this.candles, candles);
    this.fire = Math.min(this.fire, fire);
  }

  /** Puts out one of the lights, or lights it. The state has the last word. */
  put(light: keyof Own, level: number): void {
    this.wantedOwn = { ...this.wantedOwn, [light]: level };
  }

  /** Keeps the light down until it is let go, or until the state changes. */
  hold(level: number): void {
    this.held = level;
  }

  light(seconds: number): Light {
    const passed = Math.min(Math.max(seconds - this.seconds, 0), 0.1);
    this.seconds = seconds;
    if (this.sky) return this.days.light(passed, this.sky);
    if (this.other === 'kitchen') return kitchenLight(seconds, this.still);
    if (this.other === 'morning') return morningLight(seconds, this.still);
    if (this.other) {
      const [from, to] = [this.own.b, this.wantedOwn.b];
      this.own.b = from + (to - from) * (1 - Math.exp(-passed / (to < from ? 0.5 : 0.8)));
      return stoneLight(seconds, this.own, this.still);
    }
    const ease = (from: number, to: number) =>
      from + (to - from) * (1 - Math.exp(-passed / (to < from ? 0.5 : 1.4)));
    this.candles = ease(this.candles, Math.min(this.wantedCandles, this.held));
    this.fire = ease(this.fire, Math.min(this.wantedFire, this.held));
    for (const name of ['a', 'b', 'fire'] as const) {
      const [from, to] = [this.own[name], this.wantedOwn[name]];
      const time = name === 'fire' ? 0.7 : to < from ? 0.07 : 0.45;
      this.own[name] = from + (to - from) * (1 - Math.exp(-passed / time));
    }

    if (this.lamps && this.wantedLamps) return this.underHill(seconds, passed, this.lamps, this.wantedLamps);
    if (this.time === 'later') return { ...DARK, still: this.still };
    if (this.time === 'before') {
      const cloud = 0.93 + 0.07 * waver(seconds, 0.16, 5);
      return { ...DARK, still: this.still, a: cloud };
    }
    if (this.air !== 'room') return this.below(seconds, passed);
    // A low flame hardly moves. That is what makes it uneasy.
    const life = Math.min(this.candles, 1);
    const candle = (seed: number, own: number) => {
      const level =
        own *
        this.candles *
        (1 + life * this.gust * (0.05 * waver(seconds, 1.6, seed) + 0.03 * waver(seconds, 4.3, seed + 9)));
      const sway = 0.34 * waver(seconds, 0.7, seed + 3) + 0.14 * waver(seconds, 2.1, seed + 5);
      return { level, lean: Math.min(Math.max(0.5 + life * this.gust * sway, 0.02), 0.98) };
    };
    const [a, b] = [candle(1, this.own.a), candle(2, this.own.b)];
    const embers =
      this.own.fire * this.fire * (0.88 + 0.09 * waver(seconds, 1.1, 21) + 0.05 * waver(seconds, 3.1, 22));
    if (this.reading) return { ...DARK, still: this.still, a: a.level, b: b.level, fire: embers };
    return {
      still: this.still,
      a: a.level * (1 - a.lean),
      a2: a.level * a.lean,
      b: b.level * (1 - b.lean),
      b2: b.level * b.lean,
      fire: embers,
      flames: [a, b].map(({ level, lean }) => ({
        height: Math.sqrt(Math.max(level, 0)),
        lean: lean * 2 - 1,
      })),
    };
  }

  /** Many lights, and each of them by itself. There is no draught, so they hardly move unless something goes by. */
  private underHill(seconds: number, passed: number, lamps: Lamps, wanted: Lamps): Light {
    for (const name of Object.keys(wanted) as (keyof Lamps)[]) {
      const [from, to] = [lamps[name], wanted[name]];
      const time = name === 'still' && this.seeing ? 2.6 : to < from ? 0.5 : 1.1;
      lamps[name] = from + (to - from) * (1 - Math.exp(-passed / time));
    }
    this.bent *= Math.exp(-passed / 1.1);
    this.round = this.circling ? (this.round + passed / CIRCLE) % 1 : 0;
    const level = (name: keyof Lamps, seed: number): number => {
      if (name === 'still') return lamps.still * this.still;
      const alive = 1 + 0.035 * waver(seconds, 1.4, seed) + 0.02 * waver(seconds, 3.9, seed + 7);
      return lamps[name] * alive * Math.min(this.candles, 1) * this.bowing(name);
    };
    const hand = level('hand', 1);
    const niche = level('niche', 2);
    const lean = Math.min(
      Math.max(0.5 + 0.07 * waver(seconds, 0.6, 4) - 0.42 * Math.sin(this.bent * Math.PI), 0.02),
      0.98,
    );
    const light: Light = {
      ...DARK,
      flames: [
        { height: Math.sqrt(hand), lean: lean * 2 - 1 },
        { height: Math.sqrt(niche), lean: 0.06 * waver(seconds, 0.5, 8) },
      ],
    };
    const held = PASSES_IN[this.lampView] ?? ['still'];
    const twice = held.filter((name) => name === 'hand').length === 2;
    for (const [i, name] of held.entries()) {
      const pass = PASSES[i];
      if (!pass) continue;
      const share = name === 'hand' && twice ? (pass === 'a' ? 1 - lean : lean) : 1;
      light[pass] = (name === 'hand' ? hand : name === 'niche' ? niche : level(name, 11 + i)) * share;
    }
    return light;
  }

  /** How low a group of candles burns while it goes by them. */
  private bowing(name: keyof Lamps): number {
    const i = (ROUND as readonly string[]).indexOf(name);
    if (!this.circling || i < 0) return 1;
    const away = Math.abs(((this.round - (PLACE[i] ?? 0) + 1.5) % 1) - 0.5);
    return 1 - 0.74 * Math.exp(-((away / 0.12) ** 2));
  }

  /** One candle, and air that does not move. What leans on the flame a hundred years on comes and goes like breath. */
  private below(seconds: number, passed: number): Light {
    this.lean += ((this.air === 'breath' ? 1 : 0) - this.lean) * (1 - Math.exp(-passed / 1.2));
    const breath = 0.72 + 0.28 * Math.sin(seconds * 1.3);
    const lean = 0.5 - 0.46 * this.lean * breath;
    const level = this.candles;
    return {
      ...DARK,
      still: this.still,
      a: level * (1 - lean),
      a2: level * lean,
      flames: [{ height: Math.sqrt(Math.max(level, 0)), lean: (lean * 2 - 1) * 1.7 }],
    };
  }
}

/** It takes as many seconds to go round the pit once, and there is no hurry in it. */
const CIRCLE = 13;
/** Where the groups of candles are on that way, from the passage and back to it. */
const PLACE = [0.07, 0.3, 0.7, 0.93];

const DARK: Light = { still: 0, a: 0, a2: 0, b: 0, b2: 0, fire: 0, flames: [] };

export const PASSES = ['still', 'a', 'a2', 'b', 'b2', 'fire'] as const;
export type Pass = (typeof PASSES)[number];
