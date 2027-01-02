import type { Own } from '../lights';
import { type Light, waver } from '../mood';

const glow = (seconds: number, period: number, from: number): number =>
  0.84 + 0.16 * Math.sin((seconds * 2 * Math.PI) / period + from) + 0.05 * waver(seconds, 0.3, from);

/**
 * The stone glows by itself, slowly, and not all of it at once. The only light that flickers is Hester\u2019s, which is not of
 * this place.
 */
export function stoneLight(seconds: number, own: Own, still: number): Light {
  const hers = own.b * (1 + 0.05 * waver(seconds, 1.6, 2) + 0.03 * waver(seconds, 4.3, 11));
  const lean = 0.5 + 0.28 * waver(seconds, 0.7, 5) + 0.12 * waver(seconds, 2.1, 7);
  return {
    still,
    a: own.a * glow(seconds, 11, 0),
    a2: own.a * glow(seconds, 17, 2),
    b: hers * (1 - lean),
    b2: hers * lean,
    fire: own.fire * (0.94 + 0.06 * waver(seconds, 0.12, 5)),
    flames: [],
  };
}

/** One sun, and it is in no hurry. */
export const morningLight = (seconds: number, still: number): Light => ({
  still,
  a: 0.95 + 0.05 * waver(seconds, 0.16, 5),
  a2: 0,
  b: 0,
  b2: 0,
  fire: 0,
  flames: [],
});
