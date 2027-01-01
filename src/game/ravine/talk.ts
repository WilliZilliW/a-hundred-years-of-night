import type { TalkDef, TalkOption } from '../../engine/core/types';
import type { HouseFlags } from '../state';

const tries: TalkOption<HouseFlags>[] = [
  {
    text: '\u201cLet go, old man.\u201d',
    run: (turn) =>
      turn.vary('let-go', [
        'He has not often been asked so politely. He does not let go.',
        'He shuts his eyes, and goes on holding.',
      ]),
    next: 'holds',
  },
  {
    text: '\u201cThere is nothing down there.\u201d',
    run: (turn) =>
      turn.vary('nothing-there', [
        'He looks at me. He has lived with me for eleven years, and he knows when I am reading aloud.',
        'I say it once more, for my own sake. It is no truer.',
      ]),
    next: 'holds',
  },
  {
    text: '\u201cI shall be back for my tea.\u201d',
    run: (turn) =>
      turn.vary('tea-again', [
        'He knows that word. He looks towards the house, and back at me, and takes a better hold.',
        'He thinks that we might as well go and have it now.',
      ]),
    next: 'holds',
  },
  {
    text: 'Say a word to him that he has never heard from me.',
    run: (turn) => {
      turn.set({ sleeve: 'let-go' });
      turn.say('I say it. It is not a long word.');
      turn.cue('dog-lets-go');
      turn.tell('He lets go at once, and lies down flat, and looks at the grass.');
      turn.say('I should like to have it back. I tell myself that there will be time for that this evening.');
    },
  },
  { text: 'Stay up here a little longer.' },
];

export const talks: Record<string, TalkDef<HouseFlags>> = {
  sleeve: { start: 'holds', nodes: { holds: { lines: [], options: tries } } },
};
