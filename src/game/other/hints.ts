import type { HintTopic } from '../../engine/core/types';
import type { HouseFlags } from '../state';
import { below } from './state';

const inside = ({ other }: HouseFlags): boolean => other === 'inside';

/** In the margin, in the other hand. The last line is always the answer. */
export const hints: HintTopic<HouseFlags>[] = [
  {
    id: 'front',
    title: 'A house with its doors shut',
    open: ({ flags }) => flags.other === 'front',
    solved: ({ flags }) => flags.other !== 'front',
    lines: [
      'The great entrance is not for opening. It opens when it likes.',
      'He should do what has been done to him. There is a door that somebody knocked at, and a window that somebody looked in at.',
      'The garden door, and then the small window to the right of it.',
    ],
  },
  {
    id: 'wake',
    title: 'The man in the chair',
    open: ({ flags }) => inside(flags) && flags.metHimself,
    solved: ({ flags }) => below(flags) || flags.other === 'home',
    lines: [
      'He can not do it. It has to be done at home, and somebody there has to do it.',
      'What happens in this house happens in that one. There is one light here that is not green.',
      'She sleeps, and she wakes only for what she can not mend from upstairs. Look at what keeps her warm.',
      'In her room: take the ewer, and pour it over her fire. She goes down to the kitchen for wood, and that is where the bell hangs.',
    ],
  },
  {
    id: 'bell',
    title: 'A bell that nobody hears',
    open: ({ flags }) => inside(flags) && flags.metHimself,
    solved: ({ flags }) => flags.blamedWind || flags.asksWhere || flags.other === 'home',
    lines: [
      'The crank is in the empty bedroom. The bell is in the kitchen.',
      'It is of no use to ring for somebody who is asleep at the other end of the house.',
      'Ring when her light is in the kitchen.',
    ],
  },
  {
    id: 'wind',
    title: 'She takes it for the wind',
    open: ({ flags }) => inside(flags) && flags.blamedWind,
    solved: ({ flags }) => flags.asksWhere || flags.other === 'home',
    lines: [
      'She and I have agreed on something. He was there, and does not know it. His hands do.',
      'It was the last thing that she asked, at her table, in the third night. It is of no use to anybody like that.',
      'In the kitchen: her cup, upside down on its saucer.',
    ],
  },
  {
    id: 'where',
    title: 'Where is he?',
    open: ({ flags }) => inside(flags) && flags.asksWhere,
    solved: ({ flags }) => flags.wentPast || flags.other === 'home',
    lines: [
      'She has asked somebody whom she can not see. He has only one way to answer her.',
      'The bell fetches her upstairs. It does not say where she should look.',
      'Open the door of the study, and then ring, in the empty bedroom.',
    ],
  },
  {
    id: 'shut',
    title: 'She goes past the door',
    open: ({ flags }) => inside(flags) && flags.wentPast,
    solved: ({ flags }) => flags.other === 'home',
    lines: [
      'She does what he has asked of her. She has done it for eleven years.',
      'He has asked her never to come in when it is shut.',
      'Open the door of the study, and then ring.',
    ],
  },
  {
    id: 'morning',
    title: 'The seventeenth of December',
    open: ({ flags }) => flags.other === 'home' && !flags.seventeenthWritten,
    solved: ({ flags }) => flags.seventeenthWritten,
    lines: [
      'There is no puzzle in this. There is only a morning.',
      'He should see to his dog. Then there is somebody at the door.',
      'Argus, on the left, by the hearth. Talk with Hester, and ask her in. Then the diary.',
    ],
  },
];
