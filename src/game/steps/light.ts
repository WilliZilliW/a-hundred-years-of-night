import { type Light, waver } from '../mood';

/** The kitchen on a grey day. What comes in from outside does not move, and the fire is the only thing that does. */
export const kitchenLight = (seconds: number, still: number): Light => ({
  still,
  a: 0,
  a2: 0,
  b: 0,
  b2: 0,
  fire: 0.9 + 0.09 * waver(seconds, 1.7, 3) + 0.05 * waver(seconds, 4.1, 9),
  flames: [],
});
