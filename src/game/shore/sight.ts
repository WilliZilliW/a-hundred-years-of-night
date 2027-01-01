import type { State } from '../state';
import type { ViewId } from './layout';
import { pinned, WHOLE } from './state';

type Strip = `slot${1 | 2 | 3 | 4 | 5 | 6}`;

/** What can be seen on the shore, and on the stone where the torn leaf lies, as plain facts. There is only one time here. */
export type Sight = {
  view: ViewId;
  time: 'now';
  /** `far`: a white spot on the water. `near`: it has come in. */
  foam?: 'far' | 'near' | 'none';
  /** It is left out of the picture, and drawn by the look, which can swing it. */
  pendulum?: 'away';
  /** Her novel, when it has been read and left. */
  stone?: 'bare' | 'book';
  /** `rust`: the pin is out, and has left its mark. `last`: the end of it. */
  book?: 'pinned' | 'rust' | 'last';
  /** The whole leaf, put together. Until then the strips, each in its place. */
  leaf?: 'none' | 'whole';
  must?: string;
  trust?: string;
  again?: string;
} & { [slot in Strip]?: string };

export function sightOf({ view, flags }: State): Sight {
  const see = { view: view as ViewId, time: 'now' } as const;
  switch (see.view) {
    case 'sea':
      return {
        ...see,
        pendulum: 'away',
        foam: flags.her === 'near' ? 'near' : flags.her === 'gone' ? 'none' : 'far',
        stone: flags.novel === 'finished' ? 'book' : 'bare',
      };
    case 'novel':
      return { ...see, book: pinned(flags) ? 'pinned' : flags.novel === 'carried' ? 'rust' : 'last' };
    case 'leaves': {
      if (flags.strips !== WHOLE)
        return {
          ...see,
          leaf: 'none',
          ...Object.fromEntries(
            [...flags.strips].flatMap((letter, i) => (letter === '-' ? [] : [[`slot${i + 1}`, letter]])),
          ),
        };
      const word = (value: string) => (value === 'none' || value === 'torn' ? undefined : value);
      const written = { must: word(flags.must), trust: word(flags.trust), again: word(flags.again) };
      return { ...see, leaf: 'whole', ...written };
    }
    default:
      return see;
  }
}

/** Parts from far to near. What lies on top is drawn last. */
const ORDER = [
  'pendulum',
  'foam',
  'stone',
  'book',
  'leaf',
  'slot1',
  'slot2',
  'slot3',
  'slot4',
  'slot5',
  'slot6',
  'must',
  'trust',
  'again',
] as const satisfies (keyof Sight)[];

export const partsOf = (sight: Sight): [part: string, value: string][] =>
  ORDER.filter((part) => sight[part] !== undefined).map((part) => [part, String(sight[part])]);
