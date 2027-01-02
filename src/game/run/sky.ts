import type { Light } from '../mood';
import type { State } from '../state';
import { ageOf } from './state';

/** How the sun goes at this moment. */
export interface Sky {
  /** Days in a second. */
  pace: number;
  /** How dark it gets between them: 1 for a real night, 0 for none at all. */
  depth: number;
  /** 1 when the sun has run together into a river of fire that swings over the house. */
  river: number;
  /** How light the sky is. It gets darker towards the end. */
  sky: number;
}

/** Seconds in a day, and the depth of the night, year by year. They stay far below three flashes in a second, and get shallow before they get quick. */
const DAYS: [seconds: number, depth: number][] = [
  [9, 1],
  [6.5, 0.95],
  [4.5, 0.85],
  [3, 0.7],
  [1.7, 0.35],
  [1.3, 0.14],
];
const STEADY: [number, number] = [1.3, 0];

/** How the sky is in this state, or nothing if there is no such sky. `soft`: slow days, and no flicker. */
export function skyOf({ view, flags }: State, soft = false): Sky | undefined {
  if (flags.chapter !== 8 || flags.run !== 'runs' || flags.years === 0) return undefined;
  const { years } = flags;
  const [seconds, depth] = DAYS[years - 1] ?? STEADY;
  const river = view !== 'runkitchen' && ageOf(flags) >= 3;
  return {
    pace: 1 / (soft ? Math.max(seconds, 5) : seconds),
    depth: soft ? (river ? 0 : Math.min(depth, 0.5)) : depth,
    river: river ? 1 : 0,
    sky: 1 - 0.035 * Math.max(years - 5, 0),
  };
}

/** The part of a day in which the sun is up. */
const LIGHT = 0.56;
/** Where it stands in each of the four pictures, from one side to the other. */
const PLACES = [0.12, 0.38, 0.62, 0.88] as const;
/** Seconds in which the river of fire swings to one side and back. */
const SWING = 9;

/** How much of each of the four pictures is wanted when it stands at `at`, from 0 to 1. Together they are always 1. */
export function along(at: number): [number, number, number, number] {
  const shares: [number, number, number, number] = [0, 0, 0, 0];
  const last = PLACES.length - 1;
  if (at <= PLACES[0]) shares[0] = 1;
  else if (at >= (PLACES[last] as number)) shares[3] = 1;
  else {
    const i = PLACES.findIndex((place) => at < place) as 1 | 2 | 3;
    const [from, to] = [PLACES[i - 1] as number, PLACES[i] as number];
    shares[i] = (at - from) / (to - from);
    shares[(i - 1) as 0 | 1 | 2] = 1 - shares[i];
  }
  return shares;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The light in the room while the days go by. It is asked many times a second, and remembers where the sun was. */
export class Days {
  private turned = 0.06;
  private swung = 0;
  private haste = 0;
  private sky?: Sky;

  /** For a moment they go by faster still. */
  rush(): void {
    this.haste = 1;
  }

  light(passed: number, wanted: Sky): Light {
    // The first morning begins in the dark, and after that one thing runs into another.
    this.sky ??= { ...wanted };
    const sky = this.sky;
    const near = 1 - Math.exp(-passed / 0.8);
    for (const name of Object.keys(wanted) as (keyof Sky)[]) sky[name] = mix(sky[name], wanted[name], near);
    this.haste *= Math.exp(-passed / 0.7);
    this.turned = (this.turned + passed * (sky.pace + this.haste * Math.max(1.1 - sky.pace, 0))) % 1;
    this.swung = (this.swung + passed / SWING) % 1;

    const up = this.turned / LIGHT;
    const sun = up < 1 ? Math.sin(Math.PI * up) ** 0.7 : 0;
    // At night it goes back under the earth, so that it never jumps.
    const over = along(up < 1 ? up : 1 - (this.turned - LIGHT) / (1 - LIGHT));
    const swings = along(0.5 - 0.5 * Math.cos(this.swung * Math.PI * 2));
    const flicker = 1 - sky.depth * (0.5 - 0.5 * Math.cos(this.turned * Math.PI * 2));
    const byDay = mix(1, sun, sky.depth);
    const level = mix(byDay, flicker, sky.river);
    const share = (i: 0 | 1 | 2 | 3) => mix(mix(0.25, over[i], sky.depth), swings[i], sky.river) * level;
    return {
      still: 1,
      a: share(0),
      a2: share(1),
      b: share(2),
      b2: share(3),
      fire: level * sky.sky,
      flames: [],
    };
  }

  /** The next time it begins again from the evening. */
  forget(): void {
    this.sky = undefined;
    this.turned = 0.06;
    this.haste = 0;
  }
}
