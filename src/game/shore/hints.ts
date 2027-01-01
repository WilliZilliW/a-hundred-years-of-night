import type { HintTopic } from '../../engine/core/types';
import type { HouseFlags } from '../state';
import { bare, missing, WHOLE } from './state';

/** In the margin, in the other hand. The last line is always the answer. */
export const hints: HintTopic<HouseFlags>[] = [
  {
    id: 'mist',
    title: 'The sea behind the wall',
    open: ({ flags }) => flags.mist === 'rising',
    solved: ({ flags }) => flags.mist !== 'rising' || (bare(flags) && flags.well !== 'none'),
    lines: [
      'He wants to hear what breathes there. It is the room that is in the way.',
      'The mist takes nothing that he still holds on to. Go to the things, one after another, and let him say goodbye to them.',
      'The clock will not go, and the dog is not a thing. The garden door he keeps for the last. And one book stays behind when the others have gone: take it.',
      'The mirror, the fire, the old door, the books, the window, the cabinet, the chair. Then the candles, when he is sure of the side window. And when nothing else is left, the garden door.',
    ],
  },
  {
    id: 'two-lights',
    title: 'Two lights in the side window',
    open: ({ flags }) => flags.mist === 'rising' && flags.pane !== 'none',
    solved: ({ flags }) => flags.pane === 'gone',
    lines: [
      'The candles stand straight. Look at the two lights once more, and count.',
      'When he has made up his mind what they are, he can let the candles go.',
      'And if they are still there after that: everything else in this room goes while he looks at it. They do not.',
      'Look at something else. The dog will do.',
    ],
  },
  {
    id: 'well',
    title: 'Somebody behind the garden door',
    open: ({ flags }) => flags.mist === 'rising' && flags.well !== 'none',
    solved: ({ flags }) => flags.mist !== 'rising',
    lines: [
      'He can not hear the difference. He never could. But it says something else than it has ever said before.',
      'There is somebody in the room who has never been wrong about what stands at that door.',
      'Ask Argus. Then the door.',
    ],
  },
  {
    id: 'voice',
    title: 'Somebody out there in the sea',
    open: ({ flags }) => flags.mist === 'shore' && flags.her === 'none',
    solved: ({ flags }) => flags.mist !== 'shore' || flags.her !== 'none',
    lines: [
      'There is no sun here and no lamp, and yet something out there is white that was not white before.',
      'He has to speak to her first. He has had forty years to think of something.',
      'Talk to the white in the foam, and then once more.',
    ],
  },
  {
    id: 'book',
    title: 'How the book ends',
    open: ({ flags }) => flags.mist === 'shore' && flags.her !== 'none',
    solved: ({ flags }) => flags.novel === 'finished',
    lines: [
      'He can not get to her. She has told him why, and he took it for a joke. Talk to her until she asks for something.',
      'She wants to know how it ended. There is a flat stone to sit on, and light enough to read by.',
      'He never gets past page 211. Something keeps the place.',
      'Sit down with the book, take out the hairpin, and read her the last page.',
    ],
  },
  {
    id: 'pin',
    title: 'She has come in with the foam',
    open: ({ flags }) => flags.mist === 'shore' && flags.her === 'near',
    solved: ({ flags }) => flags.pin === 'hers',
    lines: ['She has asked for something again. It is hers.', 'Give her the hairpin.'],
  },
  {
    id: 'strips',
    title: 'The torn leaf',
    open: ({ flags }) => flags.mist === 'home' && flags.strips !== WHOLE,
    solved: ({ flags }) => flags.strips === WHOLE,
    lines: [
      'Six strips, and each of them stops in the middle of a sentence. Take one up, and lay it down where another lies.',
      'The one with the date is the first. A question wants its own answer, and not only one that is good grammar.',
      'There is more than one way to read it that makes sense. But he writes with a pen that has to be dipped. Where one strip ends pale, the next one begins pale.',
      'The tears run into one another as well.',
      'From the top: 11 December. I must. I had always been good at doors. Who has never asked me for anything. I should see her again. And the clock struck five.',
    ],
  },
  {
    id: 'words',
    title: 'Three words that are gone',
    open: ({ flags }) => flags.mist === 'home' && flags.strips === WHOLE,
    solved: ({ flags }) => missing(flags) === undefined,
    lines: [
      'Nobody knows what stood there. There is no clue, and I have looked for one.',
      'He will believe whatever he finds there in the morning. You may also leave it as it is.',
      'Each of the three stains, and then whatever you think that he ought to have.',
    ],
  },
];
