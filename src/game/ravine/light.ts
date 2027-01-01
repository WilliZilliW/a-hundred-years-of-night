import type { HouseFlags, State } from '../state';
import { lit } from './state';

/** What gives light under the hill, and how strongly. */
export interface Lamps {
  /** The daylight, and hardly anything of it inside. */
  still: number;
  /** The candle in his hand. */
  hand: number;
  /** The one that stands in a niche near him. */
  niche: number;
  /** The candles round the pit, in four groups, in the order in which one walks round it. */
  nearLeft: number;
  farLeft: number;
  farRight: number;
  nearRight: number;
}

/** Round the pit to the left, and back to where he stands. */
export const ROUND = ['nearLeft', 'farLeft', 'farRight', 'nearRight'] as const;

const DARK: Lamps = { still: 1, hand: 0, niche: 0, nearLeft: 0, farLeft: 0, farRight: 0, nearRight: 0 };

/** With a light in his eyes he sees the light. Without it he begins to see the roof. */
const DAZZLED = 0.16;

/** How strongly each light should shine. They get there by themselves. */
export function lampsIn({ view, flags }: State): Lamps {
  const river = flags.river === 'in';
  const hand = lit(flags) ? 1 : 0;
  switch (view) {
    // It rains, and it is getting late.
    case 'edge':
      return { ...DARK, still: flags.nineteenthWritten ? 0.3 : river ? 0.5 : 1 };
    case 'mouth':
      return { ...DARK, still: river ? 0.62 : 1, hand };
    case 'dark':
      return { ...DARK, still: 0.14 };
    case 'pit':
    case 'above':
      return { ...DARK, ...round(flags), hand };
    case 'narrow':
      return { ...DARK, hand, niche: flags.lights >= 2 ? 1 : 0 };
    default:
      return { ...DARK, hand, niche: flags.lights === 4 ? 1 : 0 };
  }
}

function round({ lights: ring, river }: HouseFlags): Partial<Lamps> {
  const near = ring >= 1 && river !== 'in' ? 1 : 0;
  const far = ring >= 3 ? 1 : 0;
  return { still: ring === 4 ? 1 : DAZZLED, nearLeft: near, nearRight: near, farLeft: far, farRight: far };
}

/** Where his eyes need time before they see anything. */
export const slowEyes = ({ view, flags }: State): boolean =>
  flags.lights === 4 && (view === 'pit' || view === 'above');

/** What each pass of a picture holds, in the order of the passes. The candle in his hand has two, for a flame that leans. */
const HAND: (keyof Lamps)[] = ['still', 'hand', 'hand'];
export const PASSES_IN: Record<string, (keyof Lamps)[]> = {
  edge: ['still'],
  mouth: HAND,
  passage: [...HAND, 'niche'],
  behind: HAND,
  dark: ['still'],
  narrow: [...HAND, 'niche'],
  pit: ['still', 'hand', ...ROUND],
  above: ['still', 'hand', ...ROUND],
};
