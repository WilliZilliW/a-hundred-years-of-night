import type { State } from '../state';
import type { ViewId } from './layout';

/**
 * What can be seen in Hester's room, as plain facts. It is only ever seen in the present, and only at night. Where she
 * is changes the light of the whole room, so each of her places is a picture of its own.
 */
export interface Sight {
  view: ViewId;
  time: 'now';
  /** `window`: she draws the blind. `alone`: she has gone down for wood. `asleep`: the second night. `asking`: the third. */
  scene?: 'sewing' | 'window' | 'alone' | 'asleep' | 'asking';
  /** `taken`: it is gone while she stands at the window. */
  ewer?: boolean | 'taken';
  cup?: 'up' | 'over';
}

export function sightOf({ view, flags }: State): Sight {
  const { watch, hester } = flags;
  if (view === 'hertable') return { view, time: 'now', cup: flags.sign ? 'over' : 'up' };
  const scene =
    watch === 'second'
      ? 'asleep'
      : watch === 'third' || watch === 'over'
        ? 'asking'
        : hester === 'window'
          ? 'window'
          : hester === 'below'
            ? 'alone'
            : 'sewing';
  return {
    view: 'hers',
    time: 'now',
    scene,
    // He has it in his arms, or it is empty. In the later nights it is where she wants it.
    ...(watch === 'first' && hester !== 'below' && flags.ewer !== 'stand'
      ? { ewer: hester === 'window' ? 'taken' : false }
      : {}),
  };
}

/** Parts from far to near. What stands in front is drawn last. */
const ORDER = ['scene', 'ewer', 'cup'] as const;

export const partsOf = (sight: Sight): [part: string, value: string][] =>
  ORDER.filter((part) => sight[part] !== undefined).map((part) => [part, String(sight[part])]);
