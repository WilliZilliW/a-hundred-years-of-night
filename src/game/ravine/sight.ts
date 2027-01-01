import type { State } from '../state';
import type { ViewId } from './layout';
import { lit } from './state';

/** What can be seen at the ravine and under it, as plain facts. What a view does not show is the same everywhere. */
export interface Sight {
  view: ViewId;
  time: 'now';
  /** `in`: it streams into the hole with the water. */
  rope: 'none' | 'down' | 'in';
  /** `tied`: with the rope round him. `safe`: on the grass, at the end of it. */
  dog: 'none' | 'here' | 'tied' | 'safe';
  /** `thread` and `sheet` are on the floor of the passage. `high`: the river is in it. */
  water: 'low' | 'thread' | 'sheet' | 'high';
  ash: boolean;
  /** The one candle that can be seen from near: in the niche of the passage, or on the ledge. */
  candle: boolean;
  /** Two lights, low down. */
  eyes: boolean;
  /** His own hand, with the candle in it. */
  hand: boolean;
}

export function sightOf({ view, flags }: State): Sight {
  const river = flags.river === 'in';
  const see: Sight = {
    view: view === 'dark' ? 'behind' : (view as ViewId),
    time: 'now',
    rope: 'none',
    dog: 'none',
    water: river ? 'high' : 'low',
    ash: !river,
    candle: false,
    eyes: false,
    hand: lit(flags),
  };
  const wet = river ? 'high' : flags.lights >= 3 ? 'sheet' : flags.lights >= 1 ? 'thread' : 'low';
  switch (see.view) {
    case 'edge':
      return {
        ...see,
        rope: flags.rope === 'coil' ? 'none' : 'down',
        dog: flags.nineteenthWritten ? 'safe' : flags.feet === 'none' ? 'here' : 'none',
      };
    case 'mouth':
      return {
        ...see,
        rope: river ? 'in' : 'down',
        dog: !river ? 'none' : flags.rope === 'dog' ? 'tied' : 'here',
      };
    case 'passage':
      return { ...see, water: wet, dog: flags.feet === 'past' ? 'here' : 'none', candle: flags.lights === 4 };
    case 'pit':
      return { ...see, water: wet };
    case 'narrow':
      return { ...see, candle: flags.lights >= 2 };
    case 'behind':
      return { ...see, eyes: flags.feet === 'near' };
    default:
      return see;
  }
}

/** Parts from far to near, for each view. */
const PARTS: Record<ViewId, (keyof Sight)[]> = {
  edge: ['water', 'ash', 'rope', 'dog'],
  mouth: ['water', 'rope', 'dog', 'hand'],
  passage: ['water', 'dog', 'candle', 'hand'],
  behind: ['water', 'eyes', 'hand'],
  // What Argus does at the edge of it follows the water, and is in the same picture.
  pit: ['water', 'hand'],
  narrow: ['candle', 'hand'],
  above: [],
};

export function partsOf(sight: Sight): [part: string, value: string][] {
  return PARTS[sight.view].map((part) => [part, String(sight[part])]);
}
