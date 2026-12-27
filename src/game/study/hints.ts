import type { HintTopic } from '../../engine/core/types';
import type { HouseFlags } from '../state';

/** Written in the margin of the diary, in another hand. The last line is always the answer. */
export const hints: HintTopic<HouseFlags>[] = [
  {
    id: 'clock',
    title: 'The clock has stopped',
    open: (s) => s.flags.bent,
    solved: (s) => s.flags.ran,
    lines: [
      'It stopped when the door moved. It did not break.',
      'Leave the hands. The weights are wound. It only wants a push.',
      'Open the clock and set the pendulum swinging.',
    ],
  },
  {
    id: 'door',
    title: 'The garden door is giving way',
    open: (s) => s.flags.bent,
    solved: (s) => s.flags.braced === 3,
    lines: [
      'You have a clock that can show you how this ends. Look.',
      'It fell because nothing held it.',
      'It needs something across it, and something in the floor to stand against.',
      'The boards and props from the cabinet, against a stone set in the floor behind the door.',
    ],
  },
  {
    id: 'cabinet',
    title: 'The cabinet is locked',
    open: (s) => s.flags.cabinetMet,
    solved: (s) => s.flags.cabinetOpen,
    lines: [
      'The key was never far away.',
      'A wall keeps things until it falls. Look at the wall beside the door when it has.',
      'The stone that fell has a mark on it. The mark was there from the beginning.',
      'Turn the clock to the builders. Pull out the stone with the flame on it, beside the opening. Bring the key back to tonight.',
    ],
  },
  {
    id: 'floor',
    title: 'Everything slides on the floor',
    open: (s) => s.flags.floorMet,
    solved: (s) => s.flags.stop === 'set',
    lines: [
      'It is not the chair. It is the floor.',
      'Look behind the old door. That one has never given way.',
      'The builders had a stone for this door too. You told them you did not want it.',
      'Turn the clock to the builders. Set the dressed stone in the wet mortar inside the opening.',
    ],
  },
];
