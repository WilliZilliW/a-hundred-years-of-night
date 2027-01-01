import type { HotspotDef, ItemDef } from '../../engine/core/types';
import { type HouseFlags, type HouseTurn, inChapter } from '../state';
import { beachSpots } from './beach';
import { leafName, leafSpots, lookAtLeaf } from './leaves';
import { mistSpots } from './mist';
import { morningSpots } from './morning';

export { hints } from './hints';
export { talks } from './leaves';
export { openSeventh } from './night';

const here = inChapter(7);

export const items: Record<string, ItemDef<HouseFlags>> = {
  novel: {
    name: 'her novel',
    look: (turn) =>
      turn.vary('novel-look', [
        'Arabella, in two volumes, and this is the second. She never owned up to the first. There is a hairpin in it at page 211.',
        'The green has gone from the back of it, where the sun came in. It has never stood anywhere but on my shelf, and I do not know when I last looked at it.',
      ]),
  },
  hairpin: {
    name: 'hairpin',
    look: (turn) =>
      turn.say(
        'Tortoiseshell, with two teeth, and a little rust where it was mended with wire. It weighs nothing. I had expected it to weigh something.',
      ),
  },
  leaf: { name: leafName, look: lookAtLeaf },
};

export function useAnything(turn: HouseTurn, item: string): boolean {
  if (item === 'novel')
    turn.vary('novel-anything', [
      'I have carried it under my arm for the whole of one night. I am not going to put it down just anywhere.',
      'It is a book. It wants to be read, and so does somebody else.',
    ]);
  else if (item === 'hairpin') turn.say('No. It has an owner.');
  else if (item === 'leaf')
    turn.say({ speaker: 'In the margin', text: 'It belongs with the other five, and nowhere else.' });
  else return false;
  return true;
}

export const hotspots: HotspotDef<HouseFlags>[] = [
  ...mistSpots,
  ...morningSpots,
  ...beachSpots,
  ...leafSpots,
].map((spot) => ({ ...spot, variants: ['now'], when: (s) => here(s) && (spot.when?.(s) ?? true) }));
