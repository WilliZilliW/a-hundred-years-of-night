import type { Point3 } from '../layout';
import type { Moving } from '../looks';
import type { State } from '../state';
import { depthOf, placeBox, project, type ViewId } from './layout';

export function movingIn(state: State): Moving {
  const view = state.view as ViewId;
  if (view === 'stones') return {};
  const top = placeBox(state.flags.candle === 'lid' ? 'lidCandle' : 'stepCandle').filter(
    (_, i, all) => all[i]?.[2] === Math.max(...all.map((p) => p[2])),
  );
  const middle = [0, 1].map((axis) => top.reduce((sum, p) => sum + (p[axis] ?? 0), 0) / top.length);
  const wick: Point3 = [middle[0] ?? 0, middle[1] ?? 0, (top[0]?.[2] ?? 0) + 0.008];
  const [x, y] = project(view, wick);
  return {
    flameNear: Math.min(1.3 / depthOf(view, wick), 1),
    flames: [{ x, y, h: view === 'trap' ? 74 : 38 }],
  };
}
