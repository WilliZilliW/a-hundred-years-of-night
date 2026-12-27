import type { Cmd, Cond, EventRule } from '@quest-n-click/engine/content';
import { all, change, heard, is, vary, when } from './kit';
import { tonight } from './rooms/now';

/**
 * Things that happen by themselves tonight. They follow what the player does and never a clock.
 * Every action of the player ends with one of these events:
 *
 * - `acted`: a click on something
 * - `glanced`: a look at something carried, a step back, or a click on the old door itself
 * - `used`: something carried was used, which matters more than steps in the passage
 * - `arrived`: he has just come back from another time
 */
const EVENTS = ['acted', 'glanced', 'used', 'arrived'] as const;

const latch: Cmd[] = [
  when(
    is('restless', 2),
    [
      { set: ['restless', 0] },
      { emit: 'latch' },
    ],
    [{ inc: 'restless' }],
  ),
];

const stepsCome: [Cond, Cmd[]] = [
  all(is('alarm', 'due'), is('planks', 'inside')),
  [
    ...heard('steps', 'Steps come along the passage, and stop. A handle turns', { wait: 5000 }),
    ...change({ alarm: 'here' }),
    'Steps, in the passage. They stop behind the old door. The handle turns a little way, and turns back.',
  ],
];
const stepsWait: [Cond, Cmd[]] = [is('alarm', 'here'), change({ alarm: 'still' })];
const stepsGo: [Cond, Cmd[]] = [
  is('alarm', 'still'),
  [
    ...change({ alarm: 'gone' }),
    ...heard('steps-away', 'Steps go away up the stairs', { wait: 1500 }),
    'The steps go away again, up the stairs, one at a time.',
  ],
];

const HAPPENS: Record<(typeof EVENTS)[number], [Cond, Cmd[]][]> = {
  acted: [stepsCome, stepsWait, stepsGo],
  glanced: [stepsCome, stepsGo],
  used: [stepsGo],
  arrived: [stepsWait, stepsGo],
};

const firstOf = (list: [Cond, Cmd[]][]): Cmd[] => {
  const [head, ...rest] = list;
  return head ? [when(head[0], head[1], rest.length ? firstOf(rest) : undefined)] : [];
};

const saying = (on: string, ...lines: string[]): EventRule => ({ id: `night.${on}`, on, do: [vary(on, ...lines)] });

export const night: EventRule[] = [
  ...EVENTS.map((on) => ({ id: `night.${on}`, on, do: [when('!bent', latch, firstOf(HAPPENS[on]))] })),
  ...Object.entries(tonight).map(([on, commands]) => ({ id: `night.${on}`, on, do: commands })),
  // Lines that are said in more than one place, and have to remember how often.
  saying('arrive-now', 'Tonight. The candles have not burnt down by a hair.', 'Tonight, still.'),
  saying('arrive-before', 'Noon again. The same noon.'),
  saying('arrive-later', 'The grey again. Nothing has changed here that I have not changed myself.'),
  saying(
    'arrive-held',
    'The same dust, the same grey. But the door is in the wall. It is standing.',
    'Still standing.',
  ),
  saying(
    'empty-hands',
    'My hands are empty here. Nothing I carry has lasted this long.',
    'Not here. Here I can only look.',
  ),
  {
    id: 'night.latch',
    on: 'latch',
    do: [
      ...heard('latch', 'The latch of the garden door lifts, and drops', { wait: 1100 }),
      vary('latch', 'The latch again. It lifts, and drops.', 'The latch. It is in no hurry.'),
    ],
  },
];
