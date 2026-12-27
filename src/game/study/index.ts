import { beforeSpots } from './before';
import { clockSpots } from './clock';
import { laterSpots } from './later';
import { nowSpots } from './now';

export { hints } from './hints';
export const hotspots = [...nowSpots, ...beforeSpots, ...laterSpots, ...clockSpots];
