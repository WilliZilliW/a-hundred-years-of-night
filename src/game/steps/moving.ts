import { movingIn as movingInKitchen } from '../kitchen/moving';
import type { Moving } from '../looks';
import type { Box } from '../room-art';
import type { State } from '../state';
import { hanging } from '../study/moving';
import { depthIn, inStudy } from './layout';

/** It is the clock that gets him through the night. So it goes, by day and when everything else is standing still. */
export function movingIn(state: State, hangs: (view: string, time: 'now') => Box | undefined): Moving {
  const { view } = state;
  if (view === 'daykitchen') {
    const { hearth, hearthNear } = movingInKitchen({ ...state, view: 'kitchen' });
    return { ...(hearth && { hearth }), ...(hearthNear !== undefined && { hearthNear }) };
  }
  if (view !== 'grey' && view !== 'bound') return {};
  return hanging(hangs(view, 'now'), (point) => [...inStudy(view, point), depthIn(view, point)]);
}
