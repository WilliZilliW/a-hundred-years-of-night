import type { Action, GameDef, GameState } from '../../engine/core/types';
import { beforeSpots } from './before';
import { clockSpots } from './clock';
import { hints } from './hints';
import { laterSpots } from './later';
import { nowSpots } from './now';
import { START, type StudyFlags, type StudyTurn } from './state';

const emptyHands = (turn: StudyTurn) =>
  turn.vary('empty-hands', [
    'My hands are empty here. Nothing I carry has lasted this long.',
    'Not here. Here I can only look.',
  ]);

export const study: GameDef<StudyFlags> = {
  id: 'hundred-years',
  version: 2,
  migrate: (saved) => {
    // Version 1 did not have the moment in which he understands. Whoever had started the clock has it behind them.
    const state = saved as GameState<StudyFlags>;
    return { ...state, flags: { ...state.flags, understood: state.flags.ran } };
  },
  start: () => ({ view: 'room', variant: 'now', flags: { ...START } }),
  opening: (turn) => {
    turn.tell(
      'Ten past two in the morning. The house is quiet, in the way that somebody is quiet who is listening.',
    );
    turn.cue('latch');
    turn.tell('That was the garden door.');
  },
  hotspots: [...nowSpots, ...beforeSpots, ...laterSpots, ...clockSpots],
  items: {
    key: {
      name: 'cabinet key',
      look: (turn) =>
        turn.say(
          'A small steel key, bright, not a scratch on it. I have wanted this for eleven years, and it was a yard from my door.',
        ),
      blocked: (s) => (s.variant === 'later' ? emptyHands : undefined),
    },
    stop: {
      name: 'dressed stone',
      look: (turn) =>
        turn.say(
          'It weighs about what a dog weighs. NOT WANTED, it says, in chalk. I am beginning to want it.',
        ),
      blocked: (s) => (s.variant === 'later' ? emptyHands : undefined),
    },
    planks: {
      name: 'boards and props',
      look: (turn) => turn.say('Three boards, two props. The iron on the feet has never touched rust.'),
      blocked: (s) => {
        if (s.variant === 'later') return emptyHands;
        if (s.variant === 'before')
          return (turn) =>
            turn.say('They are over there, holding up the wall. They can hardly be in my arms as well.');
        return undefined;
      },
    },
  },
  hints,
  actions: {
    back: { when: (s) => s.view !== 'room', run: (turn) => turn.go({ view: 'room' }) },
    write: {
      when: (s) => s.flags.braced === 3 && !s.flags.written && s.variant === 'now',
      run: (turn) => {
        turn.set({ written: true });
        turn.go({ view: 'room' });
        turn.cue('write');
        turn.cue('journal');
      },
    },
  },
  useAnything: (turn, item) => {
    if (item === 'key')
      turn.say('It is a cabinet key. It is made for one lock in this house, and that is not here.');
    else if (item === 'planks')
      turn.say('No. These are for the garden door, and I have carried them far enough.');
    else turn.say('It would only lie there. A stone like this has to be let into a floor.');
  },
  after,
};

/** Things that happen by themselves. They follow what the player does and never a clock. */
function after(turn: StudyTurn, action: Action): void {
  if (action.type === 'hint' || turn.state.variant !== 'now') return;
  const { flags } = turn.state;

  if (!flags.bent) {
    if (flags.restless === 2) {
      turn.set({ restless: 0 });
      turn.cue('latch');
      turn.vary('latch', ['The latch again. It lifts, and drops.', 'The latch. It is in no hurry.']);
    } else turn.set({ restless: (flags.restless + 1) as 1 | 2 });
    return;
  }

  // The steps in the passage. Never on top of something that matters more.
  const calm = action.type !== 'use' && flags.planks === 'inside';
  if (flags.alarm === 'due' && calm && !arrivedNow(action)) {
    turn.set({ alarm: 'here' });
    turn.cue('steps');
    turn.tell(
      'Steps, in the passage. They stop behind the old door. The handle turns a little way, and turns back.',
    );
  } else if (flags.alarm === 'here' && action.type === 'click' && action.hotspot !== 'inner-door') {
    turn.set({ alarm: 'still' });
  } else if (flags.alarm === 'still') {
    turn.set({ alarm: 'gone' });
    turn.cue('steps-away');
    turn.tell('The steps go away again, up the stairs, one at a time.');
  }
}

function arrivedNow(action: Action): boolean {
  return action.type === 'click' && action.hotspot === 'mark-now';
}
