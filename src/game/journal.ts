import type { JournalPage } from '../engine/play';
import * as cellar from './cellar/journal';
import * as kitchen from './kitchen/journal';
import type { State } from './state';
import * as study from './study/journal';

/** The page that is being lived. */
export const journal = (state: State): JournalPage =>
  ({ 1: study, 2: kitchen, 3: cellar })[state.flags.chapter].journal(state);
