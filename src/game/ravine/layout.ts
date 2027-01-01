import { measured } from '../layout';
import data from './layout.json';

export type ViewId = keyof typeof data.cameras;
export const { areaOf, depthOf, layout, placeBox, project } = measured(data);

/** Where the candle in his hand is in every picture, in stage units. It is as near as that to his eyes. */
export const HAND = data.hand;
