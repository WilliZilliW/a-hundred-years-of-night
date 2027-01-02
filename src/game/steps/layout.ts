import kitchen from '../kitchen/layout.json';
import { measured } from '../layout';
import study from '../study/layout.json';
import more from './layout.json';

/** Every room of this page is one that has been measured before. */
export const {
  areaOf: studyArea,
  depthOf: depthIn,
  onWall: onStudyWall,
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
export { areaOf as tableArea } from '../household/layout';
