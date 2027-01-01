import { openThird } from './cellar';
import { openSecond } from './kitchen/evening';
import { heardVoice } from './kitchen/state';
import { type Chapter, type HouseFlags, type HouseTurn, roomOf, type State } from './state';
import { openFourth } from './upstairs/evening';

/** What is different about each page of the diary, for the things that every page has. */
interface Page {
  /** The night that it tells about is over, and it can be written. */
  over: (flags: HouseFlags) => boolean;
  written: keyof HouseFlags;
  /** Opens this page, when the one before it has been turned. */
  open?: (turn: HouseTurn) => void;
}

const PAGES: Record<Chapter, Page> = {
  1: { over: (f) => f.braced === 3, written: 'written' },
  2: { over: heardVoice, written: 'ninthWritten', open: openSecond },
  3: { over: (f) => f.quiet, written: 'tenthWritten', open: openThird },
  4: { over: (f) => f.night === 'over', written: 'eleventhWritten', open: openFourth },
};

/** The page that is waiting to be written, wherever he is. */
export function unwritten({ flags }: State): boolean {
  const { over, written } = PAGES[flags.chapter];
  return over(flags) && !flags[written];
}

/** It is written at the table in the study, tonight. On the first night he never leaves it. */
export const canWrite = (state: State): boolean =>
  state.variant === 'now' && roomOf(state.view) === 'study' && unwritten(state);

export function write(turn: HouseTurn): void {
  turn.set({ [PAGES[turn.state.flags.chapter].written]: true });
  turn.go({ view: 'room' });
  turn.cue('write');
  turn.cue('journal');
}

const nextOf = ({ flags }: State): Page | undefined =>
  (PAGES as Record<number, Page | undefined>)[flags.chapter + 1];

/** A written page can be turned, if there is another one after it. */
export const canTurn = (state: State): boolean =>
  state.flags[PAGES[state.flags.chapter].written] === true && nextOf(state) !== undefined;

export const turnPage = (turn: HouseTurn): void => nextOf(turn.state)?.open?.(turn);
