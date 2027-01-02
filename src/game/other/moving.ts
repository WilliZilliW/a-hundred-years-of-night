import { depthOf, layout, project } from '../household/layout';
import type { Point3 } from '../layout';
import type { Moving } from '../looks';
import type { Box } from '../room-art';
import type { State } from '../state';
import * as study from '../study/layout';
import { hanging } from '../study/moving';
import { below } from './state';

/** The fire in her small grate, as in `art/other/houses.py`. It burns at home, and can be seen from here. */
const FIRE: Point3 = [-2.67, 3.57, 0.3];

export function movingIn(
  { view, flags }: State,
  hangs: (view: string, time: 'now') => Box | undefined,
): Moving {
  // On the morning after, the clock is right, and goes.
  if (view === 'dawn')
    return hanging(hangs(view, 'now'), (point) => [
      ...study.project('room', point),
      study.depthOf('room', point),
    ]);
  if (view !== 'ghers' || below(flags)) return {};
  const scale = layout.cameras.hers.focal / depthOf('hers', FIRE);
  return {
    hearth: [...project('hers', FIRE), 0.3 * scale, 0.3 * scale] as [number, number, number, number],
    hearthNear: Math.min(1.3 / depthOf('hers', FIRE), 1),
  };
}
