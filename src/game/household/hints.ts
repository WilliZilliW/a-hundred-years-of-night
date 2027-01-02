import type { HintTopic } from '../../engine/core/types';
import type { HouseFlags } from '../state';

/** In her book as well there is a margin, and somebody who writes in it. The last line is always the answer. */
export const hints: HintTopic<HouseFlags>[] = [
  {
    id: 'back-door-below',
    title: 'Something knocks, downstairs',
    open: ({ flags }) => flags.watch === 'first',
    solved: ({ flags }) => flags.watch !== 'first' || flags.hester === 'below',
    lines: [
      'She has heard it, and she has seen the flame on the mantelpiece lean. She calls it the wind. Look out under the blind.',
      'You can not go down. The door is locked, and he can not ask. But there is somebody in this room who has the key.',
      'She goes only if she has to. What does a sick man need at night, that she would have to fetch from the kitchen?',
      'The fire. And there is a whole ewer of water. Only, she sits nearer to it than you stand, and she is quick. She can not be in two places.',
      'Run up the blind. While she is at the window, take the ewer, and then use it on the fire.',
    ],
  },
  {
    id: 'alone',
    title: 'She has gone down',
    open: ({ flags }) => flags.watch === 'first' && flags.hester === 'below',
    solved: ({ flags }) => flags.watch !== 'first',
    lines: [
      'She has left her book on the chair. You may not have another chance to read it.',
      'Read her book. Then she comes up again.',
    ],
  },
  {
    id: 'back-door',
    title: 'The back door',
    open: ({ flags }) => flags.watch === 'second',
    solved: ({ flags }) => flags.backDoor === 'home',
    lines: [
      'She is asleep by the door, and it is not locked. This time it is you who have to go down.',
      'The door does not shut because something stands in it. It is hers.',
      'Pull in the bag. Then the bolts. Two of them will go. The third has not moved for eleven years.',
      'It wants grease, and she has written in her book where she keeps it: by another door that screams.',
      'The pot of goose fat is on the floor in the study, by the garden door. Use it on the back door when two of the bolts are home.',
    ],
  },
  {
    id: 'poker',
    title: 'She has a poker',
    open: ({ flags }) => flags.hester === 'stairs',
    solved: ({ flags }) => flags.hester !== 'stairs' && flags.watch !== 'second',
    lines: [
      'You know what you have done to that door. She can not see it from where she is standing.',
      'She is not afraid of his face. She is afraid of where he stands.',
      'Let her come to the door herself. Go and stand by the hearth.',
    ],
  },
  {
    id: 'questions',
    title: 'What she asks',
    open: ({ flags }) => flags.watch === 'third' && flags.asked < 9,
    solved: ({ flags }) => flags.asked >= 9,
    lines: [
      'Go to her table. The left candle is yes, and the right one is no. Her book tells you what she last asked.',
      'You know all of it. You were there. Answer what is true, and she will believe you.',
      'You are not her brother, and he is still in there. It was you who shut the door. He does not know about you. The hand in the margin is yours.',
      'The key fell out of a torn pocket, and then it went on falling, and then the lake came. There is a pocket on the table, and there is water. She wants to know where it is now.',
      'Left, right, left, left, right, left. Then the glass of water. The two after that are for you to say.',
    ],
  },
  {
    id: 'sign',
    title: 'How she shall know you',
    open: ({ flags }) => flags.watch === 'third' && flags.asked >= 9,
    solved: ({ flags }) => flags.sixthWritten,
    lines: [
      'What is out there can blow out a candle, and speak, and open a door. It does only what is of use to it.',
      'So do something that is of no use to anybody. There is one thing on the table that you have not been able to say anything with.',
      'Turn the cup over. Then put him to bed.',
    ],
  },
];
