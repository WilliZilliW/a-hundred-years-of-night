import type { Point3 } from '../layout';
import type { Moving } from '../looks';
import type { State } from '../state';
import { depthOf, layout, project, type ViewId } from './layout';

function wick(id: 'candleLeft' | 'candleRight'): Point3 {
  const { x, y, z } = layout.onFloor[id];
  return [((x[0] ?? 0) + (x[1] ?? 0)) / 2, ((y[0] ?? 0) + (y[1] ?? 0)) / 2, (z[1] ?? 0) + 0.008];
}

/** On the mantelpiece, as in `art/household/room.py`. */
const MANTEL: Point3 = [-2.752, 3.214, 1.228];
/** The fire in the small grate. */
const FIRE: Point3 = [-2.67, 3.57, 0.3];

export function movingIn(state: State): Moving {
  const view = state.view as ViewId;
  const near = (point: Point3) => Math.min(1.3 / depthOf(view, point), 1);
  const at = (point: Point3, size: number) => {
    const [x, y] = project(view, point);
    return { x, y, h: (size * (layout.cameras[view]?.focal ?? 0)) / depthOf(view, point) };
  };
  if (view === 'hertable')
    return {
      flames: [at(wick('candleLeft'), 0.034), at(wick('candleRight'), 0.034)],
      flameNear: near(wick('candleLeft')),
    };
  const scale = layout.cameras.hers.focal / depthOf('hers', FIRE);
  return {
    flames: [at(wick('candleLeft'), 0.058), at(MANTEL, 0.085)],
    flameNear: near(wick('candleLeft')),
    ...(state.flags.hester !== 'below' && {
      hearth: [...project('hers', FIRE), 0.3 * scale, 0.3 * scale] as [number, number, number, number],
      hearthNear: near(FIRE),
    }),
  };
}
