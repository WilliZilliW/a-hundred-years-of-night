import type { State } from '../state';
import type { Vision } from './cues';
import { below } from './state';

/** What can be seen in the other house, and on the morning after, as plain facts. */
export type Sight = {
  view: string;
  time: 'now';
  /** Only what is different from the whole picture. */
  entrance?: 'open';
  door?: 'open' | 'closing';
  /** In the morning it is laid over the picture by the game, so that it can swing. */
  pendulum?: 'away';
  cup?: 'over';
  wall?: 'asks';
  ewer?: 'carried' | 'poured';
  blind?: 'up' | 'down';
  /** For a moment, something that was seen in another chapter. Only a cue asks for that. */
  vision?: Vision;
  bed?: 'empty';
};

export function sightOf({ view, flags }: State): Sight {
  const seen: Sight = { view, time: 'now' };
  if (view === 'gstudy' && flags.greenDoor === 'open') seen.door = 'open';
  if (view === 'gkitchen') {
    if (flags.greenCup === 'over') seen.cup = 'over';
    if (flags.asksWhere) seen.wall = 'asks';
  }
  if (view === 'ghers') {
    if (flags.greenEwer !== 'stand') seen.ewer = flags.greenEwer;
    if (below(flags)) seen.bed = 'empty';
  }
  if (view === 'dawn') {
    seen.pendulum = 'away';
    if (flags.homeDoor !== 'shut') seen.door = 'closing';
  }
  return seen;
}

/** Parts from far to near. What stands in front is drawn last. */
const ORDER = [
  'entrance',
  'pendulum',
  'door',
  'wall',
  'cup',
  'blind',
  'bed',
  'ewer',
] as const satisfies (keyof Sight)[];

export const partsOf = (sight: Sight): [part: string, value: string][] =>
  ORDER.flatMap((part) => {
    const value = sight[part];
    // Her blind is down in the whole picture. A cue may say so, when it has run up.
    return value && value !== 'down' ? [[part, value] as [string, string]] : [];
  });
