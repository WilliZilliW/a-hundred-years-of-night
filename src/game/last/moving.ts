import type { Moving } from '../looks';
import type { Box } from '../room-art';
import type { State } from '../state';
import { hanging } from '../study/moving';
import { depthIn, inStudy } from './layout';

/** The clock goes until it is over. It can be seen from the old door as well. */
export function movingIn({ view }: State, hangs: (view: string, time: 'now') => Box | undefined): Moving {
  if (view !== 'olddoor') return {};
  return hanging(hangs(view, 'now'), (point) => [...inStudy(view, point), depthIn(view, point)]);
}
