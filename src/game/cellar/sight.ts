import type { State } from '../state';
import type { ViewId } from './layout';

/** What can be seen in the great cellar, as plain facts. It looks the same in all three times, so its pictures have one. */
export interface Sight {
  /** `cellarlow` is the first view with the candle on the floor beside the trapdoor. */
  view: ViewId | 'cellarlow';
  time: 'now';
  /** `open` is only ever shown for a moment, by a cue. With `one`, the stone with the flame lies on the trapdoor. */
  lid: 'dust' | 'bare' | 'open' | 'one';
  /** The other stone, on top of the first. It stands askew until it is laid there in its own time. */
  pair: 'none' | 'askew' | 'straight';
  /** The empty ring, cut beside the flame. */
  cut: boolean;
  /** What is left by the wall. */
  row: 'both' | 'second' | 'none';
}

export function sightOf({ view, flags }: State): Sight {
  const held = flags.lid === 'held';
  return {
    view: view === 'cellar' && flags.candle === 'lid' ? 'cellarlow' : (view as ViewId),
    time: 'now',
    lid: held ? 'one' : flags.lid === 'dust' ? 'dust' : 'bare',
    pair: { wall: 'none', laid: 'askew', held: 'straight' }[flags.pair] as Sight['pair'],
    cut: flags.ring,
    row: !held ? 'both' : flags.pair === 'wall' ? 'second' : 'none',
  };
}

/** Parts from far to near. What stands in front is drawn last. */
const ORDER = ['row', 'lid', 'pair', 'cut'] as const;

export function partsOf(sight: Sight): [part: string, value: string][] {
  return ORDER.map((part) => [part, String(sight[part])]);
}
