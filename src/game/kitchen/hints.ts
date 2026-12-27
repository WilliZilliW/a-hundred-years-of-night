import type { HintTopic } from '../../engine/core/types';
import type { HouseFlags } from '../state';
import { leaded, wished } from './state';

/** Written in the margin of the diary, in the other hand. The last line is always the answer. */
export const hints: HintTopic<HouseFlags>[] = [
  {
    id: 'bar',
    title: 'The bar turns in its hole',
    open: ({ flags }) => flags.barMet || flags.barSeen,
    solved: ({ flags }) => leaded(flags),
    lines: [
      'She cannot let go until it holds without her.',
      'Not from this side of the door, and not tonight. See which bar gives in the end, and what it stood in.',
      'The two that stay are set in lead. The builders ran out of it.',
      'There is lead in the old window by the back door. The builders have a ladle in the buttery, and a fire.',
      'Turn the clock to the builders. Take the lead from the old window and the ladle from the slab, melt the one in the other on the brazier, and pour it round the middle bar.',
    ],
  },
  {
    id: 'day',
    title: 'She will not open to me',
    open: ({ flags }) => flags.dayMet,
    solved: ({ flags }) => wished(flags),
    lines: [
      'She asked what day it is. She was not making conversation.',
      'A pencil hangs by the hearth, and nothing is written there. Whitewash hides things until it falls.',
      'It is her birthday. To say so tonight is eleven years late.',
      'The wall was bare when the builders were here, and they had a pencil.',
      'Read the wall by the hearth a hundred years from now. Then turn the clock to the builders, take the flat pencil and write on the same wall.',
    ],
  },
];
