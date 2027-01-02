import type { State } from '../state';
import { tied } from './state';

/** What can be seen on the 20th of December and in the night after it, as plain facts. */
export type Sight = {
  view: string;
  time: 'now';
  /** The game lays it over the picture, so that it can swing. */
  pendulum?: 'away';
  /** Hester's clothes-line on his chair. `loops`: round the arms. `clock`: and its end goes to the weight. */
  line?: 'loops' | 'clock';
  /** What is left of her things in the kitchen. The whole picture has all of it. */
  basket?: 'bare';
  parcel?: 'open' | 'empty';
  cup?: 'over';
  bag?: 'packed';
  /** What a finger has written in the dust. Halfway there are only the first two words, and only a cue asks for that. */
  arm?: 'have' | 'letters';
};

export function sightOf({ view, flags }: State): Sight {
  const seen: Sight = { view, time: 'now' };
  if (view === 'grey' || view === 'bound') seen.pendulum = 'away';
  if (view === 'grey') {
    if (tied(flags)) seen.line = 'clock';
    else if (flags.line === 'chair') seen.line = 'loops';
  }
  if (view === 'daykitchen') {
    if (flags.line !== 'basket') seen.basket = 'bare';
    if (flags.parcel !== 'tied') seen.parcel = flags.parcel;
    if (flags.herCup === 'over') seen.cup = 'over';
    if (flags.herWay === 'cart') seen.bag = 'packed';
  }
  if (view === 'arm' && flags.letters) seen.arm = 'letters';
  return seen;
}

/** Parts from far to near. What stands in front is drawn last. */
const ORDER = [
  'pendulum',
  'bag',
  'basket',
  'cup',
  'parcel',
  'line',
  'arm',
] as const satisfies (keyof Sight)[];

export const partsOf = (sight: Sight): [part: string, value: string][] =>
  ORDER.flatMap((part) => (sight[part] ? [[part, sight[part]] as [string, string]] : []));
