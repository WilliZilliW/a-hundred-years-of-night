import type { HintTopic } from '../../engine/core/types';
import type { HouseFlags, State } from '../state';
import { marginFull, sheIsUpstairs } from './state';

const given = ({ flags }: State): boolean => flags.last === 'given';
const past = ({ flags }: State): boolean => ['page', 'ruin', 'end'].includes(flags.last);

/** Before the first page. */
export const findHints: HintTopic<HouseFlags>[] = [
  {
    id: 'find',
    title: 'A ruin',
    open: (s) => s.view === 'ruin',
    // It is not one of his, and does not stand in his margin afterwards.
    solved: () => false,
    lines: [
      'There is nothing here that I would have to do. I can look at it for as long as I like.',
      'The stones have all fallen one way. Two of them have not.',
      'Lift the stone that lies on a stone, and then the other one. Open what is under it.',
    ],
  },
];

/** This time he answers, in his own hand, and the one who holds the pen asks. The last line is always the answer. */
const topics: HintTopic<HouseFlags>[] = [
  {
    id: 'pen',
    title: 'He wants to say something',
    open: ({ flags }) => flags.last === 'evening',
    solved: ({ flags }) => flags.last !== 'evening',
    lines: [
      'You may ask me what you like. It comes to the same thing.',
      'I can not hold it any more.',
      'Hold out a hand, if you have one.',
    ],
  },
  {
    id: 'lid',
    title: 'It is coming up from below',
    open: given,
    solved: (s) => past(s) || s.flags.lock === 'fell',
    lines: [
      'I should go down and listen at the cellar door. I have done that often enough, and never with profit.',
      'It has my key, and the key is in the lock, on the other side. A key that is pushed falls out.',
      'One wants something thin for that, and hard. My sister has four of them, and she always leaves them on her chair.',
      'Take a needle from the knitting in the kitchen. Use it on the keyhole of the cellar door.',
    ],
  },
  {
    id: 'olddoor',
    title: 'The door behind his back',
    open: (s) => given(s) && s.flags.lock === 'fell',
    solved: (s) => past(s) || s.flags.oldDoor === 2,
    lines: [
      'I have written about that stone on my first evening. I thought it was a whim of theirs.',
      'It wants something to stand against it, as long as a man. There is no more timber in this house than what I put up myself.',
      'I have been defending the wrong door since the first week of November. You may say so.',
      'Take the props from the garden door, one after the other, and set them against the old one.',
    ],
  },
  {
    id: 'upstairs',
    title: 'She will not come down',
    open: (s) =>
      given(s) && s.flags.lock === 'fell' && (sheIsUpstairs(s.flags) || s.flags.herPlace === 'fire'),
    solved: (s) => past(s) || s.flags.herPlace === 'fire',
    lines: [
      'She has heard me call her last night, and it was not I. She will not be taken in twice.',
      'It said what I would say if I wanted to have her here. So it is no good to say that.',
      'I have never yet told her that she need not.',
      'Talk to me about my sister, and have me call that she need not come.',
    ],
  },
  {
    id: 'margin',
    title: 'The first page',
    open: given,
    solved: (s) => past(s) || marginFull(s.flags),
    lines: [
      'I can not tell you what to write. I can only tell you what I have read.',
      'It was never a warning. I should have been grateful for one. They were short, and true, and no use at all until afterwards.',
      'The clock had stopped, and I was told that it lacked very little. The door had been seen on the floor, in a hundred years, and I was told why. And about the key I was told how far I should have to go.',
      '\u201cIt only wants a push.\u201d \u201cIt fell because nothing held it.\u201d \u201cThe key was never far away.\u201d',
    ],
  },
  {
    id: 'wall',
    title: 'The key in the wall',
    open: given,
    solved: (s) => past(s) || s.flags.keyHidden,
    lines: [
      'I found it in the first week, with the builders, behind a stone beside the opening. You were there.',
      'It was wrapped in a leaf of this book. There are some at the end that I shall not want. And the clock can wait until that door is shut.',
      'There was a mark on the stone. I should never have looked at it otherwise. The mark was a small flame, and that is the one for tonight. They keep their tools in the kitchen.',
      'Take a blank leaf from the diary, and turn the clock to the builders. Wrap up the key that lies on the trestle. Pull out the blank stone by the opening, put the packet in, and put the stone back. Cut a flame in it with the point from the kitchen. Then come back to tonight.',
    ],
  },
  {
    id: 'lastpage',
    title: 'Half a page',
    open: ({ flags }) => flags.last === 'page',
    solved: ({ flags }) => flags.last === 'ruin' || flags.last === 'end',
    lines: [
      'There is no wrong word for it. I have looked.',
      'Somebody has to write it. I have got as far as \u201cand\u201d.',
      'The diary, on the table. Write on the right-hand page.',
    ],
  },
];

/** In the very end there is room in the margin. */
const before =
  (when: HintTopic<HouseFlags>['open']) =>
  (s: State): boolean =>
    s.flags.last !== 'end' && when(s);
export const hints = topics.map((topic) => ({
  ...topic,
  open: before(topic.open),
  solved: before(topic.solved),
}));
