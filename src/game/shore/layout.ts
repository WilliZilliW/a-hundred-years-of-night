import { measured } from '../layout';
import data from './layout.json';

export type ViewId = keyof typeof data.cameras;
export const { areaOf, depthOf, layout, placeBox, project } = measured(data);

/** Where the six strips of the torn leaf lie, in stage units. */
export const STRIPS = data.strips;
