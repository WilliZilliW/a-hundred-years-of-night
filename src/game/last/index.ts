import type { HotspotDef, ItemDef } from '../../engine/core/types';
import { type HouseFlags, type HouseTurn, inChapter, type State, type Time } from '../state';
import { beforeSpots } from './before';
import { bookSpots } from './book';
import { clockSpots } from './clock';
import { eveningSpots } from './evening';
import { kitchenSpots } from './kitchen';
import { afterSpots, prologueSpots } from './ruin';

export { openEleventh } from './evening';
export { findHints, hints } from './hints';
export { arrive, beginTonight } from './ruin';
export { talks } from './talk';

export const items: Record<string, ItemDef<HouseFlags>> = {
  needle: {
    name: 'knitting needle',
    look: (turn) =>
      turn.say(
        'Steel, and as long as my hand. It is the only thing in this house that has been sharpened on purpose.',
      ),
  },
  prop: {
    name: 'prop',
    look: (turn) =>
      turn.say(
        'As long as I am, with iron on its foot. The iron was blue once. It has held up a wall, and then a door.',
      ),
  },
  'blank-leaf': {
    name: 'blank leaf',
    look: (turn) =>
      turn.vary('leaf-look', [
        'It is ruled, and there is nothing on it. I could write on it. But he had it in his hand, and said that there was nothing on it.',
        'If I hold it against the light I can see the back of what he wrote on the page before. It is only the word \u201cquiet\u201d.',
      ]),
  },
  packet: {
    name: 'key, in a twist of ruled paper',
    look: (turn) =>
      turn.say(
        'As good as new, not a scratch on it, in a leaf of his diary. I know this. I have held it before.',
      ),
  },
  'point-mallet': {
    name: 'point and mallet',
    look: (turn) =>
      turn.say(
        'He has cut a great deal with these, or is going to. I have never cut anything into a stone. One can see that on it.',
      ),
  },
};

const when = (spots: HotspotDef<HouseFlags>[], variants: Time[], open: (s: State) => boolean) =>
  spots.map((spot) => ({ ...spot, variants, when: (s: State) => open(s) && (spot.when?.(s) ?? true) }));

const here = inChapter(11);
const always = () => true;

export const hotspots: HotspotDef<HouseFlags>[] = [
  ...when([...eveningSpots, ...kitchenSpots, ...bookSpots], ['now'], here),
  ...when(beforeSpots, ['before'], here),
  ...when(clockSpots, ['now', 'before'], here),
  ...when(prologueSpots, ['now'], always),
  ...when(afterSpots, ['now'], always),
];

/** What an item says where nobody has thought of it. */
export function useAnything(turn: HouseTurn, item: string): boolean {
  const reply = {
    needle: 'It is thin, and it is made for one thing. I keep it for that, and for the other one.',
    prop: 'It wants a stone to stand on, and a door to lean against. That is all that it has ever asked for.',
    'blank-leaf': 'Not there. It is the last one that I shall take.',
    packet: 'He did not find it there.',
    'point-mallet': 'I could cut something there. But he would have written about it.',
  }[item];
  if (!reply) return false;
  turn.say(reply);
  return true;
}
