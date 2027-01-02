import type { State } from '../state';

/** What can be seen in the pictures of the last page and of the ruin, as plain facts. */
export type Sight = {
  view: string;
  time: 'now';
  /** The game lays it over the picture, so that it can swing. */
  pendulum?: 'away';
  /** At the old door. The whole picture has both of them. What has slipped or fallen lies on the floor. */
  props?: 'one' | 'none' | 'slipped' | 'fallen';
  /** The old door itself when it gives way, and on the first page what stands in the margin beside the door. */
  door?: 'ajar' | 'open' | Note;
  /** In the lock of the cellar door. */
  key?: 'in' | 'turned' | 'needle';
  clock?: Note;
  cabinet?: Note;
  /** What has been written on the last page so far. */
  start?: boolean;
  like?: 'polite' | 'mended' | 'afraid';
  holds?: boolean;
  last?: 'open' | 'afraid' | 'hester' | 'hand';
  /** What the stones have been lifted from. */
  find?: 'one' | 'book';
  /** What lies beside the diary in the end. */
  beside?: 'second' | 'cup';
};
type Note = 'right' | 'warning' | 'wrong';

export function sightOf({ view, flags }: State): Sight {
  const seen: Sight = { view, time: 'now' };
  if (view === 'olddoor') {
    seen.pendulum = 'away';
    if (flags.last !== 'page' && flags.oldDoor < 2) seen.props = flags.oldDoor === 1 ? 'one' : 'none';
    // One after the other they give way again.
    if (flags.lastPage === 2 || flags.lastPage === 3) seen.props = 'slipped';
    if (flags.lastPage === 4) {
      seen.props = 'fallen';
      seen.door = flags.lastWord === 'none' ? 'ajar' : 'open';
    }
  }
  if (view === 'lock' && flags.lock !== 'none') seen.key = flags.lock === 'fell' ? 'needle' : 'in';
  if (view === 'first') {
    if (flags.noteClock) seen.clock = 'right';
    if (flags.noteDoor) seen.door = 'right';
    if (flags.noteCabinet) seen.cabinet = 'right';
  }
  if (view === 'page') {
    if (flags.lastPage > 0) seen.start = true;
    if (flags.like !== 'none') seen.like = flags.like;
    if (flags.lastPage > 2) seen.holds = true;
    if (flags.lastWord !== 'none') seen.last = flags.lastWord;
  }
  if (view === 'ruin' && flags.lifted > 0) seen.find = flags.lifted === 1 ? 'one' : 'book';
  if (view === 'ruinafter') seen.beside = flags.herWay === 'wax' ? 'cup' : 'second';
  return seen;
}

/** Parts from far to near. What stands in front is drawn last. */
const ORDER = [
  'pendulum',
  'props',
  'door',
  'key',
  'clock',
  'cabinet',
  'start',
  'like',
  'holds',
  'last',
  'find',
  'beside',
] as const satisfies (keyof Sight)[];

export const partsOf = (sight: Sight): [part: string, value: string][] =>
  ORDER.flatMap((part) => (sight[part] ? [[part, String(sight[part])] as [string, string]] : []));
