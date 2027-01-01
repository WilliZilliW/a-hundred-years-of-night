import type { Point3 } from '../layout';
import type { Moving } from '../looks';
import type { State } from '../state';
import { depthOf, placeBox, project, type ViewId } from './layout';

/** The candle over the grate, and the lantern on the roof. Out of the window only their light can be seen. */
export function movingIn(state: State): Moving {
  const view = state.view as ViewId;
  if (state.variant !== 'now' || view === 'ledge') return {};
  const box = placeBox(view === 'roof' ? 'lantern' : 'candle');
  const middle = [0, 1].map((axis) => box.reduce((sum, p) => sum + (p[axis] ?? 0), 0) / box.length);
  const top = Math.max(...box.map((p) => p[2]));
  // In the lantern the flame stands behind glass, in the middle of it.
  const wick: Point3 = [middle[0] ?? 0, middle[1] ?? 0, view === 'roof' ? 0.13 : top + 0.008];
  const [x, y] = project(view, wick);
  return {
    flameNear: Math.min(1.3 / depthOf(view, wick), 1),
    flames: [{ x, y, h: view === 'roof' ? 30 : 36 }],
  };
}
