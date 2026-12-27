import type { JournalPage } from '../engine/play';
import * as kitchen from './kitchen/journal';
import type { State } from './state';
import * as study from './study/journal';

/** The page that is being lived. */
export const journal = (state: State): JournalPage =>
  state.flags.chapter === 1 ? study.journal(state) : kitchen.journal(state);
