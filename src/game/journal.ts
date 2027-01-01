import type { JournalPage } from '../engine/play';
import * as cellar from './cellar/journal';
import * as kitchen from './kitchen/journal';
import type { State } from './state';
import * as study from './study/journal';
import * as upstairs from './upstairs/journal';

/** The page that is being lived. */
export const journal = (state: State): JournalPage =>
  ({ 1: study, 2: kitchen, 3: cellar, 4: upstairs })[state.flags.chapter].journal(state);
