import type { HintTopic } from '../../engine/core/types';
import type { HouseFlags } from '../state';

/** Written in the margin of the diary, in the other hand. The last line is always the answer. */
export const hints: HintTopic<HouseFlags>[] = [
  {
    id: 'below',
    title: 'Something knocks under the floor',
    open: () => true,
    solved: ({ flags }) => flags.confessed !== 'no',
    lines: [
      'It is not at any of the doors that you have shut. The key to the one that is left is in your waistcoat pocket.',
      'Go past the wine. Walk out over the floor.',
      'What has no bolt wants a weight. Something heavy has been lying by the wall for a long time.',
      'Go through the cellar door in the kitchen, walk out over the floor and lift the iron ring. Then take the stones by the wall, lay them on the lid, and go up again.',
    ],
  },
  {
    id: 'goes-back',
    title: 'It has not stopped',
    open: ({ flags }) => flags.confessed !== 'no',
    solved: ({ flags }) => flags.pair === 'held',
    lines: [
      'Go down again, and count the stones. One has gone back, and one has stayed. They are not the same.',
      'There is a mark cut in each. You have had your finger on those marks.',
      'The flame is tonight, and it was tonight when you laid it there.',
      'A stone laid on a stone is the summer of the builders.',
      'Turn the clock to the builders, go down, and lay the stone with that mark on the trapdoor once more.',
    ],
  },
  {
    id: 'leans',
    title: 'It still finds a way up',
    open: ({ flags }) => flags.leanSeen || flags.pair === 'held',
    solved: ({ flags }) => flags.ring,
    lines: [
      'The clock has three marks. Count the stones. Then look at the candle down there in each of the three times.',
      'There was a third stone. You have set it in a floor yourself, and something is standing against it.',
      'It cannot be in two places. A mark can. The builders have left a point and a mallet on the boards in the kitchen.',
      'A mark only takes in its own time, and this one has to be a true ring. There is one lying on the lid.',
      'Turn the clock to the builders, and take the point and the mallet from the kitchen table. Then turn it to the empty ring, go down, and use them on the iron ring of the trapdoor.',
    ],
  },
];
