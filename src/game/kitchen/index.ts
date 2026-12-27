import { beforeSpots } from './before';
import { laterSpots } from './later';
import { nowSpots } from './now';

export { hints } from './hints';
export { leaveKeyhole } from './now';
export { talks } from './talk';
export const hotspots = [...nowSpots, ...beforeSpots, ...laterSpots];
