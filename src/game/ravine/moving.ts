import type { Point3 } from '../layout';
import type { Moving } from '../looks';
import type { State } from '../state';
import { depthOf, HAND, placeBox, project, type ViewId } from './layout';
import { lit } from './state';

/** The candle in his hand, or the one in a niche close by. Those round the pit are in the pictures. */
export function movingIn(state: State): Moving {
  const { flags } = state;
  const view = state.view as ViewId | 'dark';
  const rain = flags.river === 'in' && (view === 'edge' || view === 'mouth') ? 1 : 0;
  if (view === 'dark') return {};
  const flames: Moving['flames'] = [];
  const inHand = lit(flags) && view !== 'edge' && view !== 'above';
  if (inHand) flames.push({ x: HAND.x, y: HAND.y, h: HAND.h });
  const niche =
    view === 'passage' && flags.lights === 4
      ? 'niche'
      : view === 'narrow' && flags.lights >= 2
        ? 'ledgeNiche'
        : undefined;
  if (!niche) return { rain, flames, flameNear: 1 };
  const box = placeBox(niche);
  const middle = [0, 1].map((axis) => box.reduce((sum, p) => sum + (p[axis] ?? 0), 0) / box.length);
  // A candle of a hand's length, on the floor of the niche.
  const wick: Point3 = [middle[0] ?? 0, middle[1] ?? 0, Math.min(...box.map((p) => p[2])) + 0.19];
  const [x, y] = project(view as ViewId, wick);
  const h = 36 / depthOf(view as ViewId, wick);
  // The first flame is always the one in his hand, also when he has none.
  if (!inHand) flames.push({ x, y, h: 0 });
  flames.push({ x, y, h });
  return { rain, flames, flameNear: Math.min(1.3 / depthOf(view as ViewId, wick), 1) };
}
