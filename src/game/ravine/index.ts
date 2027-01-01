import type { HotspotDef, ItemDef } from '../../engine/core/types';
import { type HouseFlags, type HouseTurn, inChapter, type State } from '../state';
import { darkSpots } from './dark';
import { edgeSpots } from './edge';
import { mouthSpots } from './mouth';
import { passageSpots } from './passage';
import { pitSpots } from './pit';

export { openFifth } from './edge';
export { hints } from './hints';
export { talks } from './talk';

const here = inChapter(5);

/** The way in, step by step. There is no way back in the dark, and none for somebody who has just heard feet behind him. */
const BACK: Record<string, string> = {
  mouth: 'edge',
  passage: 'mouth',
  pit: 'passage',
  narrow: 'pit',
  above: 'pit',
};

export const backFrom = ({ view, flags }: State): string | undefined =>
  view === 'mouth' && flags.river === 'in' ? undefined : BACK[view];

export function goBack(turn: HouseTurn): void {
  const view = backFrom(turn.state);
  if (view === undefined) return;
  if (view === 'edge') turn.cue('climb-up');
  turn.go({ view });
}

export const items: Record<string, ItemDef<HouseFlags>> = {
  rope: {
    name: 'rope',
    look: (turn) =>
      turn.say(
        'Forty feet of good hemp, out of the coach-house. I have tested it all along with my knee. It is older than Argus, and in better condition.',
      ),
  },
  candles: {
    name: 'bundle of candles',
    look: (turn) =>
      turn.vary('candles-look', [
        turn.state.flags.echo === 'known'
          ? 'Fourteen, tied up with kitchen string, and the one that is burning. I asked Hester for a few. She has counted them, she says, so that I shall know what it cost.'
          : 'Fifteen, tied up with kitchen string. I asked Hester for a few. She has counted them, she says, so that I shall know what it cost.',
        'Good ones, for Sundays. The matches are in my waistcoat pocket, with the key of the cellar.',
      ]),
  },
  candle: {
    name: 'burning candle',
    look: (turn) =>
      turn.vary('candle-look', [
        'It burns quite straight. I look at the flame, and when I look away from it I see nothing at all for a while.',
        'It is a good light to see one\u2019s hand by.',
      ]),
  },
  'rope-end': {
    name: 'end of the rope',
    look: (turn) =>
      turn.say(
        'The lower end of it, and the water is pulling at it. The other end is round an oak. It is long enough for one.',
      ),
  },
};

/** What he says when something of this chapter is tried on a thing that has no answer of its own. */
export function useAnything(turn: HouseTurn, item: string): boolean {
  if (item === 'rope')
    turn.vary('rope-anything', [
      'I could tie it to that. I should not like to hang on the other end of it.',
      'Not that. Something that has been standing for a while, and means to go on.',
    ]);
  else if (item === 'candles')
    turn.vary('candles-anything', [
      'A candle there would only blow over, or fall in.',
      'They want a place to stand in, out of the draught.',
    ]);
  else if (item === 'candle') turn.say('I hold it up to that. It looks the same, and a little yellower.');
  else if (item === 'rope-end') turn.say('There is nothing there that I want to take up with me.');
  else return false;
  return true;
}

/** All of it is now, and all of it is only on this page. */
export const hotspots: HotspotDef<HouseFlags>[] = [
  ...edgeSpots,
  ...mouthSpots,
  ...passageSpots,
  ...pitSpots,
  ...darkSpots,
].map((spot) => ({ ...spot, variants: ['now'], when: (s) => here(s) && (spot.when?.(s) ?? true) }));
