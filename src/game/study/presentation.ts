import type { Presentation } from '../../engine/play';
import { plainLook } from '../../engine/view/picture';
import { cues } from './cues';
import { journal } from './journal';
import { placeholder } from './placeholder';
import { sightOf } from './sight';
import type { StudyFlags } from './state';

const icon = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke="#e6dcc8" stroke-width="4" stroke-linejoin="round">${shapes}</svg>`,
  )}`;

export const presentation: Presentation<StudyFlags> = {
  title: 'A Hundred Years of Night',
  tagline: 'A diary, a house, and one long night. First scene: the study.',
  warnings: [
    'This is a horror game. It has dread, darkness, sudden sounds and one sudden sight. There are no bright flashes.',
    'If you would rather not be startled, turn on \u201cGentler scares\u201d. You lose nothing of the story.',
  ],
  startLabel: 'Open the diary',
  continueLabel: 'Go on reading',
  arts: [
    {
      look: { ...plainLook(), id: 'placeholder', name: 'Placeholder' },
      load: async () => {},
      paint: (state) => placeholder(sightOf(state)),
    },
  ],
  icons: {
    key: icon('<circle cx="20" cy="24" r="10"/><path d="M28 30l24 22M44 45l6-7M37 39l5-6"/>'),
    stop: icon('<path d="M8 28l16-10 32 8v18L40 52 8 44zM8 28l32 8v16M40 36l16-10"/>'),
    planks: icon('<path d="M8 50L44 8l8 6-36 42zM24 56L56 20M10 28l36 26 6-6"/>'),
  },
  sounds: {},
  loops: () => ({}),
  cues,
  journal,
  hintsTitle: 'In the margin',
  hintsIntro: 'Somebody has been writing here. The hand is not his. Ask, and there is a little more of it.',
};
