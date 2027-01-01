import { leaning } from './cellar/below';
import { type HouseFlags, paintedTime, presence, roomOf, type State, type Time } from './state';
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
  /** In the great cellar no flame moves, except for the one that leans. */
  private air: 'room' | 'dead' | 'breath' = 'room';
  private lean = 0;
  /** How restless the flames are. On the fourth evening there is wind in the house. */
  private gust = 1;

  follow(state: State): void {
    const time = paintedTime(state);
    const air = roomOf(state.view) !== 'cellar' ? 'room' : leaning(state) ? 'breath' : 'dead';
    // When it stands up again while he looks on, it takes its time.
    if (this.air === 'room') this.lean = air === 'breath' ? 1 : 0;
    this.air = air;
    this.held = 1;
    this.gust = windy(state.flags) ? (state.view === 'roof' ? 2.1 : 1.5) : 1;
    this.wantedCandles = presence(state) ? 0.3 : 1;
    this.wantedFire = presence(state) ? 0.7 : 1;
    if (time !== this.time) {
      this.time = time;
      this.still = 1;
      this.candles = this.wantedCandles;
      this.fire = this.wantedFire;
    }
  }

  /** Sets the light at once. It goes back to normal by itself, slowly. */
  drop(candles: number, fire = candles): void {
    this.candles = Math.min(this.candles, candles);
    this.fire = Math.min(this.fire, fire);
  }

  /** Keeps the light down until it is let go, or until the state changes. */
  hold(level: number): void {
    this.held = level;
  }

  light(seconds: number): Light {
    const passed = Math.min(Math.max(seconds - this.seconds, 0), 0.1);
    this.seconds = seconds;
    const ease = (from: number, to: number) =>
      from + (to - from) * (1 - Math.exp(-passed / (to < from ? 0.5 : 1.4)));
    this.candles = ease(this.candles, Math.min(this.wantedCandles, this.held));
    this.fire = ease(this.fire, Math.min(this.wantedFire, this.held));

    if (this.time === 'later') return { ...DARK, still: this.still };
    if (this.time === 'before') {
      const cloud = 0.93 + 0.07 * waver(seconds, 0.16, 5);
      return { ...DARK, still: this.still, a: cloud };
    }
    if (this.air !== 'room') return this.below(seconds, passed);
    // A low flame hardly moves. That is what makes it uneasy.
    const life = Math.min(this.candles, 1);
    const candle = (seed: number) => {
      const level =
        this.candles *
        (1 + life * this.gust * (0.05 * waver(seconds, 1.6, seed) + 0.03 * waver(seconds, 4.3, seed + 9)));
      const sway = 0.34 * waver(seconds, 0.7, seed + 3) + 0.14 * waver(seconds, 2.1, seed + 5);
      return { level, lean: Math.min(Math.max(0.5 + life * this.gust * sway, 0.02), 0.98) };
    };
    const [a, b] = [candle(1), candle(2)];
    const embers = this.fire * (0.88 + 0.09 * waver(seconds, 1.1, 21) + 0.05 * waver(seconds, 3.1, 22));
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

const DARK: Light = { still: 0, a: 0, a2: 0, b: 0, b2: 0, fire: 0, flames: [] };

export const PASSES = ['still', 'a', 'a2', 'b', 'b2', 'fire'] as const;
export type Pass = (typeof PASSES)[number];
