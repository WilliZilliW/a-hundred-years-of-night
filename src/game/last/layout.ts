import kitchen from '../kitchen/layout.json';
import { measured } from '../layout';
import study from '../study/layout.json';
import more from './layout.json';

/** The study and the kitchen are the same as ever. */
export const {
  areaOf: studyArea,
  depthOf: depthIn,
  project: inStudy,
} = measured({
  ...study,
  cameras: { ...study.cameras, ...more.study.cameras },
  onWall: { ...study.onWall, ...more.study.onWall },
  onFloor: { ...study.onFloor, ...more.study.onFloor },
});
export const { areaOf: kitchenArea } = measured({
  ...kitchen,
  cameras: { ...kitchen.cameras, ...more.kitchen.cameras },
  onWall: { ...kitchen.onWall, ...more.kitchen.onWall },
  onFloor: { ...kitchen.onFloor, ...more.kitchen.onFloor },
});
/** Two pages of the diary, from straight above. */
export const { areaOf: pageArea } = measured({ ...study, ...more.book });
/** The place where there was a house. */
export const { areaOf: ruinArea } = measured({ ...study, ...more.ruin });
