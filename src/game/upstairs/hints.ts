import type { HintTopic } from '../../engine/core/types';
import type { HouseFlags } from '../state';
import { crept, grown } from './state';

/** Written in the margin of the diary, in the other hand. The last line is always the answer. */
export const hints: HintTopic<HouseFlags>[] = [
  {
    id: 'tonight',
    title: 'It will try everything tonight',
    open: () => true,
    solved: ({ flags }) => flags.night !== 'none',
    lines: [
      'You have a clock that knows how tonight went.',
      'Turn it to the empty ring, and go through the house. Three places are broken that were whole yesterday.',
      'The garden door, the window of the empty bedroom, and the back door. Each of them was lost by something that could have been done eleven years ago. There is no hurry. It does not begin until you sit down.',
      'When all three are whole a hundred years on, sit down in your chair in the study.',
    ],
  },
  {
    id: 'top',
    title: 'The garden door gives at the top',
    open: ({ flags }) => flags.doorSeen,
    solved: ({ flags }) => crept(flags),
    lines: [
      'You have no more boards. But whoever pushes at the top of that door has to stand on the step.',
      'Go up on the roof and look at the coping. One stone has moved, and the others have not. Ask yourself what is under it.',
      'It was the foreman who decided which stone should lie on lead. They do what is written in chalk.',
      'In the time of the builders, take the lump of chalk on the roof, and use it on the parapet over the garden door.',
    ],
  },
  {
    id: 'window',
    title: 'The window of the empty bedroom',
    open: ({ flags }) => flags.glassSeen,
    solved: ({ flags }) => grown(flags),
    lines: [
      'All the glass is on the inside. Lean out, and look what they came up by.',
      'The pipe is too firm for you. It is not too firm for something that gets in behind it and has eleven years.',
      'There is a sack in that room that should have gone in the ground at once.',
      'In the time of the builders, take the wet sack in the empty bedroom, lean out of the window, and let it down into the open trench.',
    ],
  },
  {
    id: 'bell-inside',
    title: 'The back door was opened from inside',
    open: ({ flags }) => flags.openSeen,
    solved: ({ flags }) => flags.agreed,
    lines: [
      'Nobody broke it. Ask Hester whom she would open it to.',
      'It can call in any voice, and it can knock. She needs a sign that it cannot make.',
      'There is a crank by the grate in the empty bedroom, and the end of a wire over the back door. Something is missing in between.',
      'In the time of the builders, take the bell out of the box in the empty bedroom, and hang it on the wire in the kitchen. Then come home, and tell Hester that if it rings, it is you.',
    ],
  },
  {
    id: 'night',
    title: 'It is here',
    open: ({ flags }) => flags.night !== 'none' && flags.night !== 'over',
    solved: ({ flags }) => flags.night === 'over',
    lines: [
      'Everything that you need is ready. It waits for you, and so does everything else.',
      'First the stone on the roof. Then the pipe outside the window. Then the crank by the grate.',
      'Go up to the roof and lean on the stone over the garden door. Go down through the hatch and push the pipe. Ring. Then go down to Hester.',
    ],
  },
];
