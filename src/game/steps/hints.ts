import type { HintTopic } from '../../engine/core/types';
import type { HouseFlags } from '../state';
import { allReady, tied } from './state';

const day = ({ steps }: HouseFlags): boolean => steps === 'day';
const later = ({ steps }: HouseFlags): boolean => steps === 'after';

/** In the margin, in the other hand. The last line is always the answer. */
export const hints: HintTopic<HouseFlags>[] = [
  {
    id: 'evening',
    title: 'Something walks on the path',
    open: ({ flags }) => flags.steps === 'evening',
    solved: ({ flags }) => flags.steps !== 'evening',
    lines: [
      'There is nothing to be done tonight. I have looked for it.',
      'He may listen at the door, and he may wind the clock. Then he will be tired.',
      'The chair. He only means to shut his eyes.',
    ],
  },
  {
    id: 'undone',
    title: 'The door is open, nearly',
    open: ({ flags }) => flags.steps === 'standing',
    solved: ({ flags }) => flags.steps !== 'standing',
    lines: [
      'I pulled the other way. It was not enough. It was not for nothing either.',
      'It wants shutting, and in the right order.',
      'The bolts, and then the boards and props that stand against the wall.',
    ],
  },
  {
    id: 'hands',
    title: 'Whatever I do, I can undo',
    open: ({ flags }) => day(flags),
    solved: ({ flags }) => later(flags) || tied(flags),
    lines: [
      'He thinks of the door. It is not the door that got up in the night.',
      'Somebody has had this trouble before him. He wanted to go, and knew it beforehand. It is in the book that stands out on the shelf.',
      'So it is his hands that want tying, and in a knot that he can not open and that somebody else can. Look at how the parcel in the kitchen is done up. There is a line in the basket.',
      'And in the morning somebody must open it. Somebody whom he can not talk round, and who comes down by a hand\u2019s breadth every night.',
      'Open the parcel, and take the clothes-line. Use the line on the chair, and then on the clock.',
    ],
  },
  {
    id: 'trial',
    title: 'What else it might try',
    open: ({ flags }) => day(flags) && tied(flags) && !allReady(flags),
    solved: ({ flags }) => later(flags) || allReady(flags) || flags.sawChair || flags.sawCall,
    lines: [
      'His hands are seen to. I do not think that it will leave it at that.',
      'He can find out. It costs him half a page, and I have read it, and it is crossed out.',
      'He should sit down in the chair, and see what comes.',
    ],
  },
  {
    id: 'chair',
    title: 'A chair that walks',
    open: ({ flags }) => day(flags) && flags.sawChair,
    solved: ({ flags }) => later(flags) || flags.chairNails,
    lines: [
      'His hands are tied to the chair. And what is the chair tied to?',
      'There were two things on his list, and he has thought of a use for them, and it was the wrong one.',
      'Use the hammer on the chair.',
    ],
  },
  {
    id: 'hester',
    title: 'She always comes',
    open: ({ flags }) => day(flags) && (flags.askedHer || flags.sawCall || (tied(flags) && flags.chairNails)),
    solved: ({ flags }) => later(flags) || flags.herWay !== 'none',
    lines: [
      'She does not go by what he says any more. She has good reason.',
      'She would do it for me. But she has to know that it is I who ask.',
      'We have a sign. It is of no use to anybody like that. It is standing on the kitchen table.',
      'Turn over her cup. Then answer her as you did before, left for yes and right for no.',
    ],
  },
  {
    id: 'wool',
    title: 'What she asks over his head',
    open: ({ flags }) => day(flags) && flags.herCup === 'over',
    solved: ({ flags }) => later(flags) || flags.herWay !== 'none',
    lines: [
      'It is to be tonight, and it will call her. She knows both already, and wants to hear it from somebody else.',
      'Whether she goes or stays is for you to say. I have thought about it for a long time, and I do not know which of them is better. Neither is wrong.',
      'If she stays, she must not hear him. In the book with the mast the others had something in their ears. It is running down the side of a candle.',
      'Left, left, and then left if she is to go. If she is to stay, right, and then either of the candles once more.',
    ],
  },
  {
    id: 'sit',
    title: 'Everything is ready',
    open: ({ flags }) => day(flags) && allReady(flags),
    solved: ({ flags }) => later(flags),
    lines: [
      'His hands, and his chair, and his sister. I can not think of anything else that it could try.',
      'He should sit down.',
      'The chair in the study.',
    ],
  },
  {
    id: 'morning-of-the-21st',
    title: 'The morning after',
    open: ({ flags }) => later(flags) && !flags.twentiethWritten,
    solved: ({ flags }) => flags.twentiethWritten,
    lines: [
      'There is something written on the arm of the chair. It is not meant for me.',
      'He should write it down.',
      'The diary, on the table.',
    ],
  },
];
