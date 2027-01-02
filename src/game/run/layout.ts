import kitchen from '../kitchen/layout.json';
import { measured } from '../layout';
import study from '../study/layout.json';
import more from './layout.json';

/** The study and the kitchen are the same rooms as ever, and only what the years do to them has measures of its own. */
const upstairs = {
  ...study,
  cameras: { ...study.cameras, ...more.cameras },
  onWall: { ...study.onWall, ...more.onWall },
  onFloor: { ...study.onFloor, ...more.onFloor },
};
const downstairs = {
  ...kitchen,
  cameras: { ...kitchen.cameras, ...more.kitchen.cameras },
  onWall: { ...kitchen.onWall, ...more.kitchen.onWall },
  onFloor: { ...kitchen.onFloor, ...more.kitchen.onFloor },
};

export const { areaOf } = measured(upstairs);
export const { areaOf: kitchenAreaOf } = measured(downstairs);
