import type { Area } from '../../engine/core/types';
import household from '../household/layout.json';
import kitchen from '../kitchen/layout.json';
import { MIN_SIZE, measured } from '../layout';
import study from '../study/layout.json';
import upstairs from '../upstairs/layout.json';

/** The other house is the same house. Only the front of it has never been measured before. */
export const { areaOf: studyArea } = measured(study);
export const { areaOf: kitchenArea } = measured({
  ...kitchen,
  onFloor: { ...kitchen.onFloor, herCup: { x: [0.02, 0.18], y: [1.6, 1.76], z: [0.76, 0.84] } },
});
export const { areaOf: guestArea } = measured(upstairs);
export const { areaOf: hersArea } = measured(household);

/** The round wall, and where one stands before it. These are the measures in `art/other/face.py`. */
const ROUND = 11;
const EYE = [1.25, -11.6, 1.05] as const;
const FOCAL = 1040;
const HORIZON = 905;

/** An opening in the round wall: from `u0` to `u1` along it, and from `z0` to `z1` above the ground. */
export function frontArea(
  [u0, u1, z0, z1]: [number, number, number, number],
  pad = 10,
): Extract<Area, { x: number }> {
  const seen = (u: number, z: number): [number, number] => {
    const scale = FOCAL / (ROUND - ROUND * Math.cos(u / ROUND) - EYE[1]);
    return [960 + (ROUND * Math.sin(u / ROUND) - EYE[0]) * scale, HORIZON - (z - EYE[2]) * scale];
  };
  const corners = [seen(u0, z0), seen(u1, z0), seen(u0, z1), seen(u1, z1)];
  const grow = (values: number[], limit: number, least: number): [number, number] => {
    const low = Math.max(Math.min(...values) - pad, least);
    const high = Math.min(Math.max(...values) + pad, limit);
    const missing = Math.max(MIN_SIZE + 2 - (high - low), 0) / 2;
    return [Math.round(low - missing), Math.round(high + missing)];
  };
  const [x0, x1] = grow(
    corners.map(([x]) => x),
    1920,
    0,
  );
  const [y0, y1] = grow(
    corners.map(([, y]) => y),
    1080,
    16,
  );
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
