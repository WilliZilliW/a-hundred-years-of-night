import type { Choice, Cmd, Cond, EventRule } from '@quest-n-click/engine/content';
import { all, any, is, not, VIEWS } from './kit';

/**
 * The diary: a page that grows with what he has found out, and hints in the margin, in another hand.
 * The page is one text with switches in it. A switch reads one fact, so facts that begin with `page.`
 * are set where the story turns.
 */

const paragraph = (flag: string, value: string | boolean, text: string) => `{${flag}?${value}=\n\n${text}|*=}`;

const PAGE = [
  'The clock ran away last night. I can find no better words for it. The hands went round until they were a grey disc, and when it stopped, two new candles had burnt out. My watch said a quarter of an hour.',
  '\n\nThe garden door is bolted. It is the newest door in this house, and the only one I am ashamed of.',
  paragraph('bent', true, 'Ten past two. The door is bending inwards. The clock stopped as it began.'),
  paragraph(
    'page.marks',
    'one',
    'The clock ran on, and I stood in this room a hundred years from now. The garden door was lying on the floor. There are two marks on the dial besides that one.',
  ),
  paragraph(
    'page.marks',
    'three',
    'The clock goes to three marks. A ring: a hundred years from now. A flame: tonight. A stone on a stone: the summer the builders were here.',
  ),
  paragraph('page.key', 'seen', 'A key, in the wall beside the door, behind a stone with a flame cut in it.'),
  paragraph('page.key', 'have', 'I have the key to the cabinet. It was wrapped in paper ruled like this.'),
  paragraph('page.boards', true, 'The builders\u2019 boards and props were in the cabinet the whole time.'),
  paragraph(
    'page.stop',
    true,
    'There is a stone in the floor behind the garden door. I put it there. It has always been there.',
  ),
  paragraph('braced', '3', 'It holds.'),
].join('');

const LAST_PAGE = [
  'Something leaned on the garden door tonight, and the door held. I have braced it with the builders\u2019 own props, against a stone that I once told them to leave out.',
  'I do not know what stood at the small window. I know that it was there before I lit the candles.',
  'The clock is ticking. I have lost nothing that I know of.',
].join('\n\n');

interface Topic {
  id: string;
  title: string;
  open: Cond;
  solved: Cond;
  /** From a gentle nudge to the exact answer. */
  lines: string[];
}

const TOPICS: Topic[] = [
  {
    id: 'clock',
    title: 'The clock has stopped',
    open: 'bent',
    solved: 'ran',
    lines: [
      'It stopped when the door moved. It did not break.',
      'Leave the hands. The weights are wound. It only wants a push.',
      'Open the clock and set the pendulum swinging.',
    ],
  },
  {
    id: 'door',
    title: 'The garden door is giving way',
    open: 'bent',
    solved: is('braced', 3),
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
    open: 'cabinetMet',
    solved: 'cabinetOpen',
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
    open: 'floorMet',
    solved: is('stop', 'set'),
    lines: [
      'It is not the chair. It is the floor.',
      'Look behind the old door. That one has never given way.',
      'The builders had a stone for this door too. You told them you did not want it.',
      'Turn the clock to the builders. Set the dressed stone in the wet mortar inside the opening.',
    ],
  },
];

export const hintCounts = Object.fromEntries(TOPICS.map(({ id }) => [`hint.${id}`, 0]));

/** All the lines so far stay in the margin, under their problem. Nothing but this text reads how many there are. */
function margin({ id, title, lines }: Topic): string {
  const upTo = (n: number) =>
    lines
      .slice(0, n)
      .map((line) => `\n${line}`)
      .join('');
  const some = lines.slice(0, -1).map((_, n) => `${n}=${upTo(n)}`);
  return `${title}{hint.${id}?${some.join('|')}|*=${upTo(lines.length)}}`;
}

/**
 * The diary closes with every choice, and this opens it again. It is a command of its own and not `emit`, because
 * the solver would follow a choice that leads back to itself for ever.
 */
const REOPEN: Cmd = { custom: 'open-diary' };

const ask = (topic: Topic): Choice => ({
  id: `diary.${topic.id}`,
  text: margin(topic),
  if: all(topic.open, not(topic.solved)),
  do: [{ inc: `hint.${topic.id}` }, REOPEN],
});

const tonightOnly = any(...VIEWS.map((view): Cond => ({ room: `${view}-now` })));
const BACK = 'decor/room-now';

const write: Cmd[] = [
  { set: 'written' },
  { goto: 'room-now' },
  { sfx: 'pen', caption: 'A pen scratches on paper' },
  { wait: 2300 },
  {
    choice: [{ id: 'diary.end', text: 'Close the diary', do: [{ end: true, credits: true, title: true }] }],
    screen: { decor: BACK, title: `The same night, later\n\n${LAST_PAGE}\n\nThat was the easy door.` },
  },
];

export const diary: EventRule[] = [
  {
    id: 'diary.open',
    on: 'diary',
    do: [
      {
        choice: [
          ...TOPICS.map(ask),
          { id: 'diary.write', text: 'Write the page', if: all(is('braced', 3), tonightOnly), do: write },
          {
            id: 'diary.softer',
            text: 'Gentler scares: off',
            if: '!soft',
            do: [{ set: 'soft' }, REOPEN],
          },
          {
            id: 'diary.harder',
            text: 'Gentler scares: on',
            if: 'soft',
            do: [{ set: ['soft', false] }, REOPEN],
          },
          { id: 'diary.close', text: 'Close the diary', do: [] },
        ],
        screen: { decor: BACK, title: `Tonight\n\n${PAGE}` },
      },
    ],
  },
];

const WARNING = [
  'Before you open it',
  'This is a horror game. It has dread, darkness, sudden sounds and one sudden sight. There are no bright flashes.',
  'If you would rather not be startled, choose the gentler scares. You lose nothing of the story, and you can change your mind in the diary.',
  'Somebody has been writing in the margin of this diary. The hand is not his. Ask there if you are stuck, and there is a little more of it.',
].join('\n\n');

export const opening: Cmd[] = [
  {
    choice: [
      { id: 'opening.open', text: 'Open the diary', do: [] },
      { id: 'opening.soft', text: 'Open it, with gentler scares', do: [{ set: 'soft' }] },
    ],
    screen: { decor: BACK, title: WARNING },
  },
  'Ten past two in the morning. The house is quiet, in the way that somebody is quiet who is listening.',
  { sfx: 'latch', caption: 'The latch of the garden door lifts, and drops' },
  { wait: 1100 },
  'That was the garden door.',
];
