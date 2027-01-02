import type { HintTopic } from '../../engine/core/types';
import type { HouseFlags } from '../state';
import { knows } from './state';

const runs = ({ run }: HouseFlags): boolean => run === 'runs';

/** In the margin, in the other hand. The last line is always the answer. */
export const hints: HintTopic<HouseFlags>[] = [
  {
    id: 'years',
    title: 'The years that run away',
    open: ({ flags }) => runs(flags),
    solved: ({ flags }) => knows(flags),
    lines: [
      'It makes no difference where he begins. At the clock, at the window, at the old door.',
      'To look costs nothing. Everything that he does costs a year, and there are thirteen of them. If he falls asleep, he wakes at eleven, and nothing is lost but the time.',
      'Look at the weights, in the clock. Then go on, until something breaks. One has to have seen it break once.',
    ],
  },
  {
    id: 'hold',
    title: 'What the weights were for',
    open: ({ flags }) => runs(flags) && knows(flags),
    solved: ({ flags }) => flags.run === 'held',
    lines: [
      'It went fast before. It was when the chains broke that it ran away.',
      'The weights do not drive this clock. They hold it. Somebody has to hang one of them up again, and one is enough.',
      'Iron is gone after a few years, if he lets go of it. Brass and copper only turn green.',
      'The bell wire over the wheel. The ring from the dog\u2019s collar on the wire. And the weight on the ring.',
    ],
  },
  {
    id: 'wire',
    title: 'The green wire in the wall',
    open: ({ flags }) => runs(flags) && knows(flags),
    solved: ({ flags }) => flags.bellWire === 'taken' || flags.run === 'held',
    lines: [
      'When the chains break, the plaster comes down beside the old door. Look there.',
      'It is the bell wire, and it is fast at the other end. It has to be let go of there, or else it has to be cut.',
      'Both can be done with what there is in the kitchen, and one only gets to the kitchen in the first years.',
      'In the kitchen, before the fifth year: take Hester\u2019s scissors from the table, or take the bell off its wire. Either of them will do.',
    ],
  },
  {
    id: 'ring',
    title: 'The weight slides off the wire',
    open: ({ flags }) => runs(flags) && flags.hung === 'wire',
    solved: ({ flags }) => flags.hung === 'ring' || flags.hung === 'weight',
    lines: [
      'There is a slit in the eye of it. The wire is thinner than the slit.',
      'Something round, and thicker than a wire, and not of iron. Somebody in this room has worn it for nine years.',
      'The brass ring from Argus\u2019s collar. He gives it up while he is alive. After that it lies in the little heap on the hearth side.',
    ],
  },
  {
    id: 'early',
    title: 'There is not enough time',
    open: ({ flags }) => runs(flags) && flags.slept > 0,
    solved: ({ flags }) => flags.run === 'held',
    lines: [
      'It is the same night every time. The room has forgotten it, and he has not.',
      'What can only be done early comes first, and that is the kitchen. He should be back in the study when the chains break.',
      'The kitchen, the scissors, and back. Wait at the window until the chains break. Then one of the weights, the wire, the wire over the wheel, the ring from the dog\u2019s place, the ring on the wire, and the weight on the ring.',
    ],
  },
  {
    id: 'still',
    title: 'Everything stands still',
    open: ({ flags }) => flags.run === 'held' && !flags.sixteenthWritten,
    solved: ({ flags }) => flags.sixteenthWritten,
    lines: [
      'The diary lies open on the dust. He can write as soon as he knows who is writing.',
      'He has left no tracks. There is only one place in the dust that is not smooth.',
      'Look at what lies where his chair was. Then write.',
    ],
  },
];
