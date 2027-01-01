import type { Point3 } from '../layout';
import type { Moving } from '../looks';
import type { Box } from '../room-art';
import type { State } from '../state';
import { depthOf, layout, project } from './layout';
import { type ShoreFlags, watched } from './state';
import type { Mist } from './weather';

/** What is gone, in the order of `THINGS` in `art/study/masks.py`. */
const gone = (f: ShoreFlags): boolean[] => [
  f.chairGone,
  f.mirrorGone,
  f.shelfGone,
  f.hearthGone,
  f.cabinetGone,
  f.windowGone,
  f.innerGone,
  f.candlesGone,
  f.pane === 'bare' || f.pane === 'gone',
];

/** Where the pendulum of the clock hangs from, on the shore. It is the clock of the study, and it has the same measures. */
const PIVOT: Point3 = [-2.35, 3.8, 1.63];

const number = (yes: boolean): number => (yes ? 1 : 0);

/** The mist in the study, in the night in which the room goes away. */
export function mistIn({ flags }: State): Mist | undefined {
  if (flags.chapter !== 7 || flags.mist !== 'rising') return undefined;
  const taken = gone(flags).map(number);
  const count = taken.reduce((sum, one) => sum + one, 0);
  const atDoor = flags.well !== 'none';
  return {
    level: count === taken.length ? 1 : 0.3 + 0.068 * count,
    gone: taken,
    stay: [
      1,
      1,
      number(!atDoor),
      number(atDoor),
      watched(flags) ? 1 : flags.pane === 'gone' ? 0 : 0.5,
      number(flags.shelfGone && flags.novel === 'shelf'),
    ],
  };
}

/** The sea holds its breath from the moment the pin is out until he has read to the end. */
export function movingIn(
  { view, flags }: State,
  hangs: (view: string, time: 'now') => Box | undefined,
): Moving {
  if (view !== 'sea') return {};
  const held = flags.pin === 'hand' && flags.novel !== 'finished';
  const at = hangs(view, 'now');
  return {
    sea: { swell: held ? 0 : 1, horizon: layout.cameras.sea.horizon },
    pendulum: at && {
      at,
      pivot: project('sea', PIVOT),
      near: Math.min(1.3 / depthOf('sea', PIVOT), 1),
      swings: true,
    },
  };
}
