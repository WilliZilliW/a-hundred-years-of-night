import type { JournalPage } from '../engine/play';
import * as cellar from './cellar/journal';
import * as household from './household/journal';
import * as kitchen from './kitchen/journal';
import * as other from './other/journal';
import * as ravine from './ravine/journal';
import * as run from './run/journal';
import * as shore from './shore/journal';
import type { State } from './state';
import * as steps from './steps/journal';
import * as study from './study/journal';
import * as upstairs from './upstairs/journal';

/** The page that is being lived. */
export const journal = (state: State): JournalPage =>
  ({
    1: study,
    2: kitchen,
    3: cellar,
    4: upstairs,
    5: ravine,
    6: household,
    7: shore,
    8: run,
    9: other,
    10: steps,
  })[state.flags.chapter].journal(state);
