import { beforeSpots } from './before';
import { laterSpots } from './later';
import { nightSpots } from './night';
import { nowSpots } from './now';

export { eveningSpots, frontSpots, openFourth } from './evening';
export { hints } from './hints';
export { talks } from './talk';
export const hotspots = [...nowSpots, ...beforeSpots, ...laterSpots, ...nightSpots];
