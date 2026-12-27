import { before } from './before';
import { later } from './later';
import { now } from './now';

export const rooms = [...now, ...before, ...later];
