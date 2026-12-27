import type { GameState, Turn } from '../../engine/core/types';

export type Time = 'before' | 'now' | 'later';

export type StudyFlags = {
  /** The door has moved for the first time, and the clock has stopped. */
  bent: boolean;
  /** The clock has run ahead for the first time. Its hands can be moved from then on. */
  ran: boolean;
  /** He has grasped that the ruined room is his own, a hundred years on. */
  understood: boolean;
  /** He has been in the time of the builders. */
  sawBefore: boolean;
  /** He has come back from the time of the builders at least once. */
  returned: boolean;
  /** How far the garden door has given in. It only ever changes when the player does something. */
  pressure: 0 | 1 | 2 | 3 | 4 | 5;
  /** Counts actions before the first look at the door, so that the latch can rattle again. */
  restless: 0 | 1 | 2;
  /** How many hands the blind has crept up. */
  blind: 0 | 1 | 2 | 3;
  /** The marked stone in the time of the builders. */
  keyStone: 'in' | 'out' | 'empty';
  /** He has touched the rusted key. */
  rust: boolean;
  /** The dressed stone nobody wanted. */
  stop: 'loose' | 'carried' | 'set';
  cabinetMet: boolean;
  floorMet: boolean;
  cabinetOpen: boolean;
  planks: 'inside' | 'carried' | 'up';
  braced: 0 | 1 | 2 | 3;
  /** How many times he has reached for the bolts. */
  bolts: 0 | 1 | 2;
  /** The steps in the passage. */
  alarm: 'none' | 'due' | 'here' | 'still' | 'gone' | 'opened';
  written: boolean;
};

export type State = Readonly<GameState<StudyFlags>>;
export type StudyTurn = Turn<StudyFlags>;

export const START: StudyFlags = {
  bent: false,
  ran: false,
  understood: false,
  sawBefore: false,
  returned: false,
  pressure: 0,
  restless: 0,
  blind: 0,
  keyStone: 'in',
  rust: false,
  stop: 'loose',
  cabinetMet: false,
  floorMet: false,
  cabinetOpen: false,
  planks: 'inside',
  braced: 0,
  bolts: 0,
  alarm: 'none',
  written: false,
};

/** Something is really there. The candles sink, and only then. */
export function presence({ variant, flags }: State): boolean {
  if (variant !== 'now') return false;
  return (flags.bent && !flags.ran) || (flags.planks !== 'inside' && flags.braced < 3);
}

/** He is in the empty house for the first time, and has not been anywhere else yet. He does not know that he can get home. */
export function lost({ variant, flags }: State): boolean {
  return variant === 'later' && flags.blind === 0 && !flags.sawBefore;
}

export function pressureFor(flags: StudyFlags): StudyFlags['pressure'] {
  if (flags.braced === 3) return 5;
  if (flags.cabinetOpen) return 4;
  if (flags.returned && (flags.keyStone === 'empty' || flags.stop === 'set')) return 3;
  if (flags.returned) return 2;
  return flags.bent ? 1 : 0;
}
