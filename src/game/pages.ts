import { openThird } from './cellar';
import { openSixth } from './household';
import { openSecond } from './kitchen/evening';
import { heardVoice } from './kitchen/state';
import { openEleventh } from './last';
import { openNinth } from './other';
import { openFifth } from './ravine';
import { openEighth } from './run';
import { openSeventh } from './shore';
import { type Chapter, type HouseFlags, type HouseTurn, roomOf, type State } from './state';
import { openTenth } from './steps';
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
  // It stops by itself, out on the grass, in the middle of a word.
  5: { over: () => false, written: 'nineteenthWritten', open: openFifth },
  // These nights are in another book, and she writes them herself.
  6: { over: () => false, written: 'sixthWritten', open: openSixth },
  // He has written it at five in the morning, and somebody else puts it together.
  7: { over: () => false, written: 'decemberWritten', open: openSeventh },
  // He writes it on the floor, where there is no table any more.
  8: { over: () => false, written: 'sixteenthWritten', open: openEighth },
  // The book lies where it has always lain. But it is not night, and the room is another picture.
  9: { over: () => false, written: 'seventeenthWritten', open: openNinth },
  // By day it is the same table, and he has asked nobody.
  10: { over: () => false, written: 'twentiethWritten', open: openTenth },
  // He has written half of it, and somebody else the rest. It is not written at any table.
  11: { over: () => false, written: 'keyHidden', open: openEleventh },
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
