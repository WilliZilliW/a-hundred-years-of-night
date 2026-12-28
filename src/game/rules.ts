import type { Action, GameDef, GameState, Handler, HintTopic } from '../engine/core/types';
import * as cellar from './cellar';
import * as kitchen from './kitchen';
import { heardVoice } from './kitchen/state';
import { type HouseFlags, type HouseTurn, HUBS, inChapter, isHub, roomOf, START, type State } from './state';
import * as study from './study';

const emptyHands = (turn: HouseTurn) =>
  turn.vary('empty-hands', [
    'My hands are empty here. Nothing I carry has lasted this long.',
    'Not here. Here I can only look.',
  ]);

/** The whole game. A chapter is a page of the diary, and each adds its own facts and rooms to the house. */
export const house: GameDef<HouseFlags> = {
  id: 'hundred-years',
  version: 4,
  migrate: (saved, from) => {
    const state = saved as GameState<HouseFlags>;
    // Every version since has added a chapter, whose facts begin as in a new game. Version 1 did not have the moment in which he understands either, and
    // whoever had started the clock has it behind them.
    return {
      ...state,
      flags: { ...START, ...state.flags, ...(from < 2 ? { understood: state.flags.ran } : {}) },
    };
  },
  start: () => ({ view: 'room', variant: 'now', flags: { ...START } }),
  opening: (turn) => {
    turn.tell(
      'Ten past two in the morning. The house is quiet, in the way that somebody is quiet who is listening.',
    );
    turn.cue('latch');
    turn.tell('That was the garden door.');
  },
  hotspots: [...study.hotspots, ...kitchen.hotspots, ...cellar.hotspots],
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
        turn.vary('stop-look', [
          'It weighs about what a dog weighs. NOT WANTED, it says, in chalk. I am beginning to want it.',
          'There is something cut in the side of it. I have it under my thumb, and I cannot look at it without dropping the stone on my foot.',
        ]),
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
    lead: {
      name: 'strip of lead',
      look: (turn) =>
        turn.say(
          'A yard of window lead, rolled up. It is as soft as cheese, and a good deal heavier than it looks.',
        ),
      blocked: inTheRuin,
    },
    ladle: {
      name: 'iron ladle',
      look: (turn) =>
        turn.say(
          'A long iron ladle, with a bright skin of lead in the bowl. They use it for one thing only.',
        ),
      blocked: inTheRuin,
    },
    hot: {
      name: 'ladle of melted lead',
      look: (turn) => turn.say('It trembles when I do. I can see the ceiling in it.'),
    },
    pencil: {
      name: 'carpenter\u2019s pencil',
      look: (turn) =>
        turn.say(
          'Flat, so that it does not roll off a wall. Somebody has bitten the end. Albert, I should think.',
        ),
      blocked: inTheRuin,
    },
    chisel: {
      name: 'point and mallet',
      look: (turn) =>
        turn.vary('chisel-look', [
          'A mason\u2019s point, and a mallet. The holes for my bars were cut with them. They cut stone, if the stone has no objection.',
          'The point is bright at the tip. I try it on my thumbnail, and leave my thumbnail alone after that.',
        ]),
      // Beyond the arch there is no hundred years, and he has what he carries.
      blocked: (s) => (roomOf(s.view) === 'cellar' ? undefined : inTheRuin(s)),
    },
  },
  talks: { ...kitchen.talks, ...cellar.talks },
  hints: [...ofChapter(1, study.hints), ...ofChapter(2, kitchen.hints), ...ofChapter(3, cellar.hints)],
  actions: {
    back: {
      when: (s) => !isHub(s.view),
      run: (turn) => {
        turn.go({ view: HUBS[roomOf(turn.state.view)] });
        kitchen.leaveKeyhole(turn);
      },
    },
    write: { when: canWrite, run: write },
    'turn-page': { when: canTurn, run: turnPage },
  },
  useAnything: (turn, item) => {
    if (item === 'lead')
      turn.say('It is lead. It would stay where I put it, and that is all that it would do.');
    else if (item === 'ladle')
      turn.say('It is a ladle. It wants something to be poured, and somewhere to pour it.');
    else if (item === 'hot') turn.say('Not there. It would go through that, and through my shoe.');
    else if (item === 'pencil')
      turn.say('I have written on a good many things in my time. That will not be one of them.');
    else if (item === 'chisel')
      turn.say('I could cut my name in it. I have never seen that anybody was the better for that.');
    else if (item === 'key')
      turn.say('It is a cabinet key. It is made for one lock in this house, and that is not here.');
    else if (item === 'planks')
      turn.say('No. These are for the garden door, and I have carried them far enough.');
    else turn.say('It would only lie there. A stone like this has to be let into a floor.');
  },
  after,
};

function inTheRuin(s: State): Handler<HouseFlags> | undefined {
  return s.variant === 'later' ? emptyHands : undefined;
}

/** The margin only speaks of the page that is open. */
function ofChapter(chapter: HouseFlags['chapter'], topics: HintTopic<HouseFlags>[]): HintTopic<HouseFlags>[] {
  const here = inChapter(chapter);
  return topics.map((topic) => ({
    ...topic,
    open: (s) => here(s) && topic.open(s),
    solved: (s) => here(s) && topic.solved(s),
  }));
}

/** A page can be written when the night it tells about is over, at the table in the study. */
function canWrite({ flags, variant, view }: State): boolean {
  if (variant !== 'now') return false;
  if (flags.chapter === 1) return flags.braced === 3 && !flags.written;
  if (roomOf(view) !== 'study') return false;
  if (flags.chapter === 2) return heardVoice(flags) && !flags.ninthWritten;
  return flags.quiet && !flags.tenthWritten;
}

function write(turn: HouseTurn): void {
  const { chapter } = turn.state.flags;
  turn.set(
    chapter === 1 ? { written: true } : chapter === 2 ? { ninthWritten: true } : { tenthWritten: true },
  );
  turn.go({ view: 'room' });
  turn.cue('write');
  turn.cue('journal');
}

/** A written page can be turned, if there is another one after it. */
function canTurn({ flags }: State): boolean {
  return flags.chapter === 1 ? flags.written : flags.chapter === 2 && flags.ninthWritten;
}

function turnPage(turn: HouseTurn): void {
  if (turn.state.flags.chapter === 1) openSecond(turn);
  else cellar.openThird(turn);
}

/**
 * The next page. What the first night left behind is put in one order here, whichever way it went, so that every
 * later chapter begins from one of very few houses.
 */
function openSecond(turn: HouseTurn): void {
  const { alarm } = turn.state.flags;
  turn.cue('page-turns');
  turn.set({
    chapter: 2,
    rust: true,
    cabinetMet: true,
    floorMet: true,
    returned: true,
    restless: 0,
    bolts: 0,
    blind: 0,
    alarm: alarm === 'opened' ? 'opened' : 'gone',
  });
  turn.go({ view: 'room', variant: 'now' });
  turn.cue('page-opens');
  turn.tell('I wrote until it was light. Then I sat down for a minute, and now it is dark again.');
  turn.cue('steps-down');
  turn.tell('Somebody goes past my door, and down to the kitchen. They are trying not to be heard.');
  turn.cue('bolts-below');
  turn.tell('Below me a bolt is drawn, and then another. That is the back door.');
}

/** Things that happen by themselves. They follow what the player does and never a clock. */
function after(turn: HouseTurn, action: Action): void {
  if (action.type === 'hint' || turn.state.variant !== 'now' || turn.state.flags.chapter > 1) return;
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
