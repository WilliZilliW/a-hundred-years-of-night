import type { HotspotDef, ItemDef } from '../../engine/core/types';
import { type HouseFlags, inChapter } from '../state';
import { daySpots } from './day';
import { eveningSpots } from './evening';
import { kitchenSpots } from './kitchen';
import { woolSpots } from './wool';

export { useAnything } from './day';
export { hints } from './hints';
export { openTenth } from './night';
export { talks } from './talk';

const here = inChapter(10);

export const items: Record<string, ItemDef<HouseFlags>> = {
  'clothes-line': {
    name: (s) =>
      s.flags.line === 'chair' ? 'the short end of the clothes-line' : 'Hester\u2019s clothes-line',
    look: (turn) =>
      turn.say(
        turn.state.flags.line === 'chair'
          ? 'The one end is on my chair. This one opens it. I should like to give it to somebody who is in no hurry, and whom I can not talk round.'
          : 'Forty feet, and as white as a bone from eleven years of weather. It is hardly thicker than my finger. I have seen it hold a wet carpet.',
      ),
  },
  hammer: {
    name: 'hammer and nails',
    look: (turn) =>
      turn.say(
        'A good plain hammer, and a bag of nails as long as my hand. It has a claw at the other end. That is the end that I have to think of.',
      ),
  },
};

export const hotspots: HotspotDef<HouseFlags>[] = [
  ...eveningSpots,
  ...daySpots,
  ...kitchenSpots,
  ...woolSpots,
].map((spot) => ({
  ...spot,
  variants: ['now'],
  when: (s) => here(s) && (spot.when?.(s) ?? true),
}));
