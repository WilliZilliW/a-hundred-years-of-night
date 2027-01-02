import type { Action, GameDef, GameState, Handler, HintTopic, HotspotDef } from '../engine/core/types';
import * as cellar from './cellar';
import * as household from './household';
import * as kitchen from './kitchen';
import * as last from './last';
import * as other from './other';
import { canTurn, canWrite, turnPage, write } from './pages';
import * as ravine from './ravine';
import * as run from './run';
import * as shore from './shore';
import {
  type Chapter,
  type HouseFlags,
  type HouseTurn,
  HUBS,
  inChapter,
  inRuin,
  isHub,
  roomOf,
  START,
  type State,
  until,
} from './state';
import * as steps from './steps';
import * as study from './study';
import * as upstairs from './upstairs';
import { comeThroughHatch, quietly } from './upstairs/night';

const emptyHands = (turn: HouseTurn) =>
  turn.vary('empty-hands', [
    'My hands are empty here. Nothing I carry has lasted this long.',
    'Not here. Here I can only look.',
  ]);

/** The whole game. A chapter is a page of the diary, and each adds its own facts and rooms to the house. */
export const house: GameDef<HouseFlags> = {
  id: 'hundred-years',
  version: 12,
  migrate: (saved, from) => {
    const state = saved as GameState<HouseFlags>;
    // Every version since has added a chapter, whose facts begin as in a new game. Version 1 did not have the moment in which he understands either, and
    // whoever had started the clock has it behind them. Before version 12 the book had been found already.
    return {
      ...state,
      flags: {
        ...START,
        ...(from < 12 ? { lifted: 2 as const } : {}),
        ...state.flags,
        ...(from < 2 ? { understood: state.flags.ran } : {}),
      },
    };
  },
  start: () => ({ view: 'ruin', variant: 'now', flags: { ...START } }),
  opening: last.arrive,
  hotspots: [
    ...upstairs.eveningSpots,
    ...household.hotspots,
    ...calm([...study.hotspots, ...kitchen.hotspots]),
    ...upstairs.frontSpots,
    ...cellar.hotspots,
    ...upstairs.hotspots,
    ...ravine.hotspots,
    ...shore.hotspots,
    ...run.hotspots,
    ...other.hotspots,
    ...steps.hotspots,
    ...last.hotspots,
  ],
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
    lump: {
      name: 'lump of chalk',
      look: (turn) =>
        turn.say(
          'A lump of chalk, worn to the shape of the foreman\u2019s thumb. It has decided more about this house than I have.',
        ),
      blocked: inTheRuin,
    },
    rose: {
      name: 'rose in a wet sack',
      look: (turn) =>
        turn.vary('rose-look', [
          'THE ROSE FROM HOME. TO GO IN THE GROUND AT ONCE. It has three buds and a great many thorns, and all of them have found my sleeve.',
          'It is from the wall by our father\u2019s door. I know that rose. I fell into it when I was six.',
        ]),
      blocked: inTheRuin,
    },
    bell: {
      name: 'bell on a spring',
      look: (turn) =>
        turn.say(
          'A small brass bell on a coiled spring, with a loop to hang it by. KITCHEN. NOT WANTED. I carry it with my hand round it, like an egg.',
        ),
      blocked: inTheRuin,
    },
    ...ravine.items,
    ...household.items,
    ...shore.items,
    ...run.items,
    ...other.items,
    ...steps.items,
    ...last.items,
  },
  talks: {
    ...kitchen.talks,
    ...cellar.talks,
    ...upstairs.talks,
    ...ravine.talks,
    ...shore.talks,
    ...run.talks,
    ...other.talks,
    ...steps.talks,
    ...last.talks,
  },
  hints: [
    ...last.findHints,
    ...ofChapter(1, study.hints),
    ...ofChapter(2, kitchen.hints),
    ...ofChapter(3, cellar.hints),
    ...ofChapter(4, upstairs.hints),
    ...ofChapter(5, ravine.hints),
    ...ofChapter(6, household.hints),
    ...ofChapter(7, shore.hints),
    ...ofChapter(8, run.hints),
    ...ofChapter(9, other.hints),
    ...ofChapter(10, steps.hints),
    ...ofChapter(11, last.hints),
  ],
  actions: {
    back: {
      when: (s) =>
        roomOf(s.view) === 'ravine'
          ? ravine.backFrom(s) !== undefined
          : // The torn leaf lies somewhere else, and is not his to leave. And nobody goes away from a door that is open.
            !isHub(s.view) && s.view !== 'leaves' && s.flags.steps !== 'standing' && s.flags.last !== 'end',
      run: (turn) => {
        if (roomOf(turn.state.view) === 'ravine') return ravine.goBack(turn);
        if (turn.state.view === 'runkitchen') return run.goUp(turn);
        if (roomOf(turn.state.view) === 'last')
          return turn.go({ view: turn.state.view === 'lock' ? 'kitchen' : 'room' });
        if (turn.state.view === 'roof') comeThroughHatch(turn);
        else turn.go({ view: HUBS[roomOf(turn.state.view)] });
        kitchen.leaveKeyhole(turn);
      },
    },
    write: { when: canWrite, run: write },
    'turn-page': { when: canTurn, run: turnPage },
    'close-book': { when: (s) => s.flags.last === 'end', run: (turn) => turn.cue('close-book') },
  },
  useAnything: (turn, item) => {
    if (
      [ravine, household, shore, run, other, steps, last].some((chapter) => chapter.useAnything(turn, item))
    )
      return;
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
    else if (item === 'lump')
      turn.say('I could write on that. I have nothing to say to it that would be worth the chalk.');
    else if (item === 'rose') turn.say('It wants earth, and a wall to climb. That is neither.');
    else if (item === 'bell')
      turn.say('It says nothing there. It wants a wire to hang on, and somebody to pull.');
    else turn.say('It would only lie there. A stone like this has to be let into a floor.');
  },
  after,
};

function inTheRuin(s: State): Handler<HouseFlags> | undefined {
  return s.variant === 'later' ? emptyHands : undefined;
}

/** What belongs to a quiet evening of the first pages is out of reach while the house is besieged, and when somebody else tells of it. */
function calm(spots: HotspotDef<HouseFlags>[]): HotspotDef<HouseFlags>[] {
  return spots.map((spot) => ({
    ...spot,
    when: (s) => until(5)(s) && quietly(s) && (spot.when?.(s) ?? true),
  }));
}

/** The margin only speaks of the page that is open. */
function ofChapter(chapter: Chapter, topics: HintTopic<HouseFlags>[]): HintTopic<HouseFlags>[] {
  const here = inChapter(chapter);
  return topics.map((topic) => ({
    ...topic,
    open: (s) => here(s) && topic.open(s),
    solved: (s) => here(s) && topic.solved(s),
  }));
}

/** Things that happen by themselves. They follow what the player does and never a clock. */
function after(turn: HouseTurn, action: Action): void {
  if (turn.state.flags.chapter === 6) household.afterwards(turn, action);
  if (action.type === 'hint' || turn.state.variant !== 'now' || turn.state.flags.chapter > 1) return;
  // Out in the ruin there is no door.
  if (inRuin(turn.state.view)) return;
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
