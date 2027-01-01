import { measured } from '../layout';
import data from './layout.json';

export type ViewId = keyof typeof data.cameras;
export const { areaOf, depthOf, layout, onWall, placeBox, project, rangeOf } = measured(data);
