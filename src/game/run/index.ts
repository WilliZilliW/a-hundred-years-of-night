import type { HotspotDef, ItemDef, TalkDef } from '../../engine/core/types';
import { type HouseFlags, type HouseTurn, inChapter } from '../state';
import { clockSpots } from './clock';
import { kitchenSpots } from './kitchen';
import { fallAsleep } from './night';
import { studySpots } from './study';

export { hints } from './hints';
export { goUp } from './kitchen';
export { openEighth } from './night';

const here = inChapter(8);

export const items: Record<string, ItemDef<HouseFlags>> = {
  scissors: {
    name: 'Hester\u2019s scissors',
    look: (turn) =>
      turn.vary('scissors-look', [
        'Black bows, and bright blades. She has had them since she was a girl. Everything that I have left behind me has gone. What I have hold of has stayed as it is.',
        'I open them, and shut them. It is the only sound in this house that I make myself.',
      ]),
  },
  'bell-wire': {
    name: 'coil of bell wire',
    look: (turn) =>
      turn.say(
        'Copper, and green all over. I can bend it with two fingers, and I could hang a good deal on it. It does not rust.',
      ),
  },
  'dog-ring': {
    name: 'brass ring',
    look: (turn) =>
      turn.say(
        turn.state.flags.collar === 'alive'
          ? 'From Argus\u2019s collar. It is still warm, or else my hand is.'
          : 'From Argus\u2019s collar. It has lasted longer than he has. Brass does.',
      ),
  },
  weight: {
    name: 'weight from the clock',
    look: (turn) =>
      turn.say(
        'Green brass, with lead in it, and an eye at the top to hang it by. The chain has worn through the eye, and has left a slit in it about as wide as a thread of wool.',
      ),
  },
};

export const talks: Record<string, TalkDef<HouseFlags>> = {
  rest: {
    start: 'ask',
    nodes: {
      ask: {
        lines: [
          {
            text: 'I could put my head down. Only for a moment. I know very well that it would not be only for a moment, and that all of this would have to begin again from eleven o\u2019clock.',
          },
        ],
        options: [
          {
            text: 'Put my head down.',
            run: (turn) => {
              turn.say('I put my head down on my arms.');
              fallAsleep(turn);
            },
          },
          { text: 'Stay awake.', run: (turn) => turn.say('No. Not yet.') },
        ],
      },
    },
  },
};

export function useAnything(turn: HouseTurn, item: string): boolean {
  if (item === 'scissors')
    turn.vary('scissors-anything', [
      'They are for cutting. I could cut that, and then it would be cut.',
      'Hester does not like them to be used for just anything. I hear her say it.',
    ]);
  else if (item === 'bell-wire')
    turn.vary('bell-wire-anything', [
      'I could tie that up. It would not stay any longer for it.',
      'No. I have only the one wire, and I want it for something that has to be held.',
    ]);
  else if (item === 'dog-ring') turn.say('It does not belong there. It wants to hang on something.');
  else if (item === 'weight')
    turn.say('I have to put it down for a moment. It does not help to put it down there.');
  else return false;
  return true;
}

export const hotspots: HotspotDef<HouseFlags>[] = [...studySpots, ...clockSpots, ...kitchenSpots].map(
  (spot) => ({ ...spot, variants: ['now'], when: (s) => here(s) && (spot.when?.(s) ?? true) }),
);
