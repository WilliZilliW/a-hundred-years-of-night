import type { HotspotDef, ItemDef } from '../../engine/core/types';
import { type HouseFlags, inChapter } from '../state';
import { dawnSpots } from './dawn';
import { frontSpots } from './front';
import { roomSpots } from './rooms';

export { hints } from './hints';
export { openNinth } from './night';
export { useAnything } from './rooms';
export { talks } from './talk';

const here = inChapter(9);

export const items: Record<string, ItemDef<HouseFlags>> = {
  'green-ewer': {
    name: 'Hester\u2019s ewer, in stone',
    look: (turn) =>
      turn.say(
        'It holds a gallon. The water in it is as green as the rest, and when I hold it still I can see the ceiling in it, and no face.',
      ),
  },
};

export const hotspots: HotspotDef<HouseFlags>[] = [...frontSpots, ...roomSpots, ...dawnSpots].map((spot) => ({
  ...spot,
  variants: ['now'],
  when: (s) => here(s) && (spot.when?.(s) ?? true),
}));
