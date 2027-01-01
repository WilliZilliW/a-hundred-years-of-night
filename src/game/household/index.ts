import type { HotspotDef, ItemDef } from '../../engine/core/types';
import { type HouseFlags, type HouseTurn, inChapter } from '../state';
import { kitchenSpots, studySpots } from './below';
import { roomSpots, tableSpots } from './room';

export { hints } from './hints';
export { afterwards, openSixth } from './night';

const here = inChapter(6);

/** What he carries is hers, and so are the names of it. */
export const items: Record<string, ItemDef<HouseFlags>> = {
  ewer: {
    name: 'my big ewer',
    look: (turn) =>
      turn.say('It holds a gallon, and it was full. He held it with both arms, and looked down into it.'),
  },
  fat: {
    name: 'my pot of goose fat',
    look: (turn) =>
      turn.say(
        'From the Michaelmas goose. It is good for chests, and hinges, and for anything that screams.',
      ),
  },
};

export function useAnything(turn: HouseTurn, item: string): boolean {
  if (item === 'ewer')
    turn.vary('ewer-anything', [
      'He held the ewer over that for a while, and thought better of it. I was glad.',
      'He carried my ewer about the room, from one thing to another, like somebody who wants to be told where to put it.',
    ]);
  else if (item === 'fat')
    turn.vary('fat-anything', [
      'There was a little fat on that in the morning. I wiped it off.',
      'I have found goose fat in a number of places where it is of no use.',
    ]);
  else return false;
  return true;
}

export const hotspots: HotspotDef<HouseFlags>[] = [
  ...kitchenSpots,
  ...studySpots,
  ...[...roomSpots, ...tableSpots].map(
    (spot): HotspotDef<HouseFlags> => ({
      ...spot,
      variants: ['now'],
      when: (s) => here(s) && (spot.when?.(s) ?? true),
    }),
  ),
];
