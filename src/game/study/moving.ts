import type { Point3 } from '../layout';
import type { Moving } from '../looks';
import type { Box } from '../room-art';
import { mistIn } from '../shore/moving';
import type { State, Time } from '../state';
import { depthOf, onWall, placeBox, project, rangeOf, type ViewId } from './layout';

/** The builders' tea. The same places as in `art/study/things.py`. */
const MUGS: Point3[] = [
  [-0.3, 1.15, 0.85],
  [0, 1.22, 0.85],
  [0.3, 1.12, 0.85],
];

/** Where the pendulum hangs from. */
const PIVOT: Point3 = onWall('back', rangeOf('pendulum').u.reduce((a, b) => a + b, 0) / 2, 1.63, 0.2);

/** The pendulum of this clock in some other picture of this room. `seen`: where a place is seen there, and how far away. */
export function hanging(at: Box | undefined, seen: (point: Point3) => [number, number, number]): Moving {
  if (!at) return {};
  const [x, y, depth] = seen(PIVOT);
  return { pendulum: { at, pivot: [x, y], near: Math.min(1.3 / depth, 1), swings: true } };
}

/** `hangs` tells where the pendulum hangs in a view, if it can be seen there. */
export function movingIn(state: State, hangs: (view: string, time: Time) => Box | undefined): Moving {
  const { variant, flags } = state;
  const view = state.view as ViewId;
  const at = hangs(view, variant as Time);
  const mist = view === 'room' ? mistIn(state) : undefined;
  return {
    flameNear: 1.3 / depthOf('room', placeBox('candleA')[0]),
    flames:
      view === 'room' && variant === 'now' && !(mist && flags.candlesGone)
        ? (['candleA', 'candleB'] as const).map((id) => {
            const top = placeBox(id).slice(4);
            const middle = [0, 1].map((axis) => top.reduce((sum, p) => sum + (p[axis] ?? 0), 0) / 4);
            const [x, y] = project('room', [middle[0] ?? 0, middle[1] ?? 0, (top[0]?.[2] ?? 0) + 0.008]);
            return { x, y, h: 42 };
          })
        : [],
    steam: view === 'room' && variant === 'before' ? MUGS.map((mug) => [...project('room', mug), 42]) : [],
    ...(mist && { mist }),
    pendulum: at && {
      at,
      pivot: project(view, PIVOT),
      near: Math.min(1.3 / depthOf(view, PIVOT), 1),
      swings: variant !== 'now' || !flags.bent || flags.ran,
    },
  };
}
