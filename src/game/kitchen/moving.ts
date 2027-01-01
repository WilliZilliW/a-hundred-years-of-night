import type { Point3 } from '../layout';
import type { Moving } from '../looks';
import type { State } from '../state';
import { depthOf, layout, project, type ViewId } from './layout';

type Candle = 'candleA' | 'candleB';

function wick(id: Candle): Point3 {
  const { x, y, z } = layout.onFloor[id];
  return [((x[0] ?? 0) + (x[1] ?? 0)) / 2, ((y[0] ?? 0) + (y[1] ?? 0)) / 2, (z[1] ?? 0) + 0.008];
}

/** The fire stands on its irons, deep in the hearth. The same place as in `art/kitchen/fixtures.py`. */
const FIRE: Point3 = [-0.1, 5.86, 0.24];
const FIRE_SIZE = [0.62, 0.6] as const;
/** The spout of the kettle on the brazier. */
const SPOUT: Point3 = [-0.02, 4.74, 0.98];

/** The candle that Hester has in her hand when she comes down for him. As in `art/kitchen/creatures.py`. */
const HERS: Record<string, Point3> = { stairs: [-2.703, 5.15, 1.571], backdoor: [2.616, 5.062, 1.306] };

/** The wall beside the hearth shows only a corner of the fire. */
const HEARTH_SEEN: ViewId[] = ['kitchen', 'butterydoor', 'whitewall'];

const near = (view: ViewId, point: Point3) => Math.min(1.3 / depthOf(view, point), 1);

export function movingIn(state: State): Moving {
  const view = state.view as ViewId;
  if (state.variant === 'before' && view === 'kitchen') return { steam: [[...project(view, SPOUT), 34]] };
  if (state.variant !== 'now' || !HEARTH_SEEN.includes(view)) return {};
  const scale = layout.cameras[view].focal / depthOf(view, FIRE);
  const { chapter, hester } = state.flags;
  // While the house sleeps there is one candle on the table, and then there is hers.
  const second = chapter === 6 ? HERS[hester] : wick('candleB');
  return {
    hearth: [...project(view, FIRE), FIRE_SIZE[0] * scale, FIRE_SIZE[1] * scale],
    hearthNear: near(view, FIRE),
    ...(view === 'kitchen' && {
      flameNear: near(view, wick('candleA')),
      flames: [wick('candleA'), ...(second ? [second] : [])].map((point) => {
        const [x, y] = project(view, point);
        return { x, y, h: 34 };
      }),
    }),
  };
}
