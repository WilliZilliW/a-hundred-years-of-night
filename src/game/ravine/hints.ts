import type { HintTopic } from '../../engine/core/types';
import type { HouseFlags } from '../state';

/** Written in the margin of the diary, in the other hand. The last line is always the answer. */
export const hints: HintTopic<HouseFlags>[] = [
  {
    id: 'down',
    title: 'The hole in the cleft',
    open: () => true,
    solved: ({ flags }) => flags.echo !== 'none',
    lines: [
      'You brought a rope. It has two ends, and it is the upper one that matters.',
      'The ash is near, and it is hanging on by its fingers. Something else up there has stood for longer.',
      'Then there is Argus. He does not listen to reasons today, because his are better.',
      'Use the rope on the old oak. Then go to the hole, and when he has you by the sleeve, say to him what you have never said to him before.',
    ],
  },
  {
    id: 'breath',
    title: 'Something breathes in the dark',
    open: ({ flags }) => flags.echo !== 'none',
    solved: ({ flags }) => flags.echo === 'known',
    lines: [
      'Listen to it. Listen to it again, and notice what you are doing with your own breath.',
      'You have been visited four times this month. Each time something in the room knew it before you did.',
      'A flame goes down when somebody is there. Use the candles on the dark.',
    ],
  },
  {
    id: 'inside',
    title: 'The passage',
    open: ({ flags }) => flags.echo === 'known',
    solved: ({ flags }) => flags.fathom || flags.lights > 0,
    lines: [
      'It goes to the left for a while, and then straight on. Follow it, and keep your candle.',
      'If you hear something behind you, do as you did at the mouth of it. Look at what the flame does.',
      'Turn round, and look at the two lights. Then go on, as far as there is a floor, and throw a stone.',
    ],
  },
  {
    id: 'over',
    title: 'What is over the pit',
    open: ({ flags }) => flags.fathom || flags.lights > 0,
    solved: ({ flags }) => flags.squareSeen,
    lines: [
      'Throw a stone, and you know how deep it is. To know how high it is, you need light.',
      'There are niches round the edge, with soot over them. You are not the first who has stood here with fifteen candles.',
      'Begin with the two beside the passage. Then the ledge: first its niche, and then sideways past the narrow place.',
      'When fourteen are burning and you still see nothing, ask yourself which of the fifteen you are looking at.',
      'Go back into the passage and put the candle from your hand in the empty niche. Then go back to the pit and look up.',
    ],
  },
  {
    id: 'hums',
    title: 'The passage is humming',
    open: ({ flags }) => flags.river === 'comes',
    solved: ({ flags }) => flags.river === 'in',
    lines: [
      'Argus has known it for an hour. Look at what he has been doing.',
      'It is the lake. There is one way out, and it is the way that it comes in by. Go back to the passage.',
    ],
  },
  {
    id: 'dark',
    title: 'Out, without a light',
    open: ({ flags }) => flags.river === 'in',
    solved: ({ flags }) => flags.way === 4,
    lines: [
      'Go into the water. You can not see anything there, so do not try. Stand still and listen, as often as you like.',
      'Everything in the hill is said a dozen times over. You found that out this afternoon, when you coughed. The real one comes first.',
      'And somebody who is said only once is not in the hill at all. Hester does not know where you are.',
      'The bark on the right. Then the bark a long way ahead. Then whoever has you by the sleeve. You have felt those teeth before today.',
    ],
  },
  {
    id: 'up',
    title: 'Twenty feet of wet rock',
    open: ({ flags }) => flags.way === 4,
    solved: ({ flags }) => flags.nineteenthWritten,
    lines: [
      'You can climb a rope, and Argus can not. You can tie a knot, and Argus can not.',
      'Use the end of the rope on him, before you go up yourself.',
      'You are not strong enough to hold him with your arms. Something up there is.',
      'Take a turn of the rope round the old oak. Then pull, until he is up.',
    ],
  },
];
