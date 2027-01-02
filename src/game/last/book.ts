import type { HotspotDef, TalkDef, TalkOption } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { hints as firstHints } from '../study/hints';
import { he, perhapsReady } from './evening';
import { pageArea } from './layout';
import pages from './pages.json';
import { marginFull } from './state';

type Spot = HotspotDef<HouseFlags>;

// The first page

const MARGIN = { clock: 'noteClock', door: 'noteDoor', cabinet: 'noteCabinet' } as const;
type Gap = keyof typeof MARGIN;
type What = 'right' | 'warning' | 'wrong';

/** Whether anybody asked for hints on the first evening. They were these three lines, and a few more. */
const askedThen = ({ hints }: State): boolean => firstHints.some(({ id }) => (hints[id] ?? 0) > 0);

/** What has always stood there stays. Everything else is gone while one still looks at it. */
function writeNote(turn: HouseTurn, gap: Gap, what: What): void {
  turn.cue(`margin-${gap}-${what}`);
  if (what === 'warning') {
    turn.vary('margin-warning', [
      [
        'It stands there for as long as it takes to read it. Then it is white paper again.',
        he('I should have remembered that.'),
      ],
      [
        'I press so hard that one ought to feel it on the next page. It goes again, and there is nothing to be felt.',
        he('It is good of you.'),
      ],
      'That does not stay either. I can only tell him what I have told him.',
    ]);
    return;
  }
  if (what === 'wrong') {
    turn.vary('margin-wrong', [
      ['It goes again while I look at it.', he('No. I never read that.')],
      'That does not stay. It never stood there.',
    ]);
    return;
  }
  turn.set({ [MARGIN[gap]]: true } as Partial<HouseFlags>);
  if (!marginFull(turn.state.flags)) {
    turn.vary('margin-right', [
      [
        'It stays. It is a good plain hand. I know it, and it takes me a moment to think where from.',
        he('Yes. That is it.'),
      ],
      ['That stays, too.', he('I was so angry about that one.')],
    ]);
    return;
  }
  turn.say(
    'That is all three.',
    askedThen(turn.state)
      ? 'I have read them before. I had asked for them, on the first evening, and had wondered who it was.'
      : 'I never asked for them, on the first evening. He had them all the same.',
    he('You might have put it more plainly.'),
    'I might. I have tried. It did not stay.',
  );
  turn.go({ view: 'room' });
  perhapsReady(turn);
}

const ABOUT: Record<Gap, { place: 'gapClock' | 'gapDoor' | 'gapCabinet'; label: string; line: string }> = {
  clock: {
    place: 'gapClock',
    label: 'The margin, beside the clock',
    line: 'Here he has written that the clock has stopped. There was a line beside it. It was a short one.',
  },
  door: {
    place: 'gapDoor',
    label: 'The margin, beside the door',
    line: 'Here the door is bending, and there is nothing to hold it with. There was a line beside that as well.',
  },
  cabinet: {
    place: 'gapCabinet',
    label: 'The margin, beside the cabinet',
    line: 'The cabinet, and no key. He read what stood there, and looked into the flour, and then he stopped looking.',
  },
};

const marginSpot = (gap: Gap): Spot => ({
  id: `gap-${gap}`,
  view: 'first',
  when: (s) => s.flags.last === 'given' && !s.flags[MARGIN[gap]],
  area: pageArea('first', ABOUT[gap].place, 8),
  label: ABOUT[gap].label,
  kind: 'act',
  click: (turn) => turn.talk(`margin-${gap}`),
});

/** In no order that would give anything away. */
const LINES: Record<Gap, What[]> = {
  clock: ['warning', 'wrong', 'right'],
  door: ['right', 'warning', 'wrong'],
  cabinet: ['wrong', 'right', 'warning'],
};
const LATER: TalkOption<HouseFlags> = { text: 'Think about it first.' };

const marginTalk = (gap: Gap): TalkDef<HouseFlags> => ({
  start: 'line',
  nodes: {
    line: {
      lines: [{ text: ABOUT[gap].line }],
      options: [
        ...LINES[gap].map((what) => ({
          text: `Write: \u201c${pages.margin[gap][what]}\u201d`,
          run: (turn: HouseTurn) => writeNote(turn, gap, what),
        })),
        LATER,
      ],
    },
  },
});

const firstPage: Spot[] = [
  {
    id: 'first-left',
    view: 'first',
    area: pageArea('first', 'leftPage', -30),
    label: 'The first page',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'The clock ran away last night. I know it by heart. I read it with my coat on, beside a river, and had meant to read one page.',
      ),
  },
  {
    id: 'first-right',
    view: 'first',
    area: pageArea('first', 'rightPage', -30),
    label: 'The garden door, and a cabinet',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'He can spell, and he can not draw. There is a door in the corner that he has crossed out. It looks like a boat.',
      ),
  },
];

// The last page

const isPage = ({ flags }: State): boolean => flags.last === 'page';

/** There is somebody whom he would open the door to, and she has told him whether he will see her. */
const HEARS: Record<HouseFlags['again'], string> = {
  yes: 'That is a light step. I was told that I should see somebody again. I was not told where.',
  no: 'It walks as somebody used to walk whom I knew. But it is not she. I have asked her, and she has never told me anything that was not so.',
  torn: 'It walks as somebody used to walk whom I knew. I was told once whether it would be she, and I have lost the word.',
  none: 'It walks as somebody used to walk whom I knew.',
};

/** One sentence after the other, and between them the door gives way. */
function goOnWriting(turn: HouseTurn): void {
  const { lastPage } = turn.state.flags;
  if (lastPage === 0) {
    turn.cue('writes-start');
    turn.set({ lastPage: 1 });
    turn.say(he('You write a good plain hand. I have said so somewhere.'));
  }
  turn.talk(turn.state.flags.like === 'none' ? 'what-he-was-like' : 'one-more-sentence');
}

function writeLike(turn: HouseTurn, like: Exclude<HouseFlags['like'], 'none'>): void {
  turn.cue(`writes-like-${like}`);
  turn.set({ like });
  turn.say(
    he(
      like === 'polite'
        ? 'I was brought up like that. And one never knows.'
        : like === 'mended'
          ? 'Not the gutter. You might put in that I never got round to the gutter.'
          : 'Is it as plain as that? Well. Leave it in.',
    ),
  );
  turn.go({ view: 'olddoor' });
  turn.cue('first-prop-goes');
  turn.set({ lastPage: 2 });
  turn.tell('Iron shrieks on stone. One of the two props lies on the floor. The other one holds.');
  turn.say(he('That stone was worn before I came. Somebody has sat here before us, and it held then.'));
  turn.go({ view: 'page' });
  turn.cue('writes-holds');
  turn.set({ lastPage: 3 });
  turn.cue('second-prop-stirs');
  turn.tell('Behind me wood begins to creak. It is in no hurry, and it does not stop.');
  turn.say(he(HEARS[turn.state.flags.again]));
  turn.go({ view: 'olddoor' });
  turn.cue('second-prop-goes');
  turn.set({ lastPage: 4 });
  turn.tell(
    'The second one. It hardly makes a noise. It lies down, as if somebody had told it that it might.',
  );
  turn.say(
    he('I have written there that I do not know to whom one says it.'),
    he('Thank you.'),
    'I nod. Then it occurs to me that he can not see that.',
  );
  turn.go({ view: 'page' });
  turn.talk('one-more-sentence');
}

/** It breaks off in the middle of a word, and it is this hand in which it does. */
function lastSentence(turn: HouseTurn, word: Exclude<HouseFlags['lastWord'], 'none'>): void {
  turn.cue(`writes-last-${word}`);
  turn.go({ view: 'olddoor' });
  turn.cue('old-door-opens');
  turn.set({ lastWord: word });
  turn.tell('The old door is open. It is dark behind it.');
  turn.cue('house-falls');
  turn.set({ last: 'ruin' });
  turn.go({ view: 'ruinafter' });
  turn.cue('water-again');
  turn.tell('Water. It had been there all the time.');
  turn.tell('The sun is still above the hills. By my watch it has been a quarter of an hour.');
}

const write = <T extends string>(
  text: string,
  value: T,
  run: (turn: HouseTurn, value: T) => void,
  when?: (s: State) => boolean,
): TalkOption<HouseFlags> => ({
  text: `Write: \u201c${text}\u201d`,
  run: (turn) => run(turn, value),
  ...(when && { when }),
});

const lastPage: Spot[] = [
  {
    id: 'his-half',
    view: 'page',
    when: isPage,
    area: pageArea('page', 'leftPage', -30),
    label: 'What he has written today',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Large letters, and they lean on each other. He has written them with the pen between his wrists. The last one is an \u201cand\u201d.',
      ),
  },
  {
    id: 'my-half',
    view: 'page',
    when: isPage,
    area: pageArea('page', 'rightPage', -30),
    label: 'The rest of the page',
    kind: 'act',
    click: goOnWriting,
  },
];

export const bookSpots: Spot[] = [
  ...firstPage,
  ...(['clock', 'door', 'cabinet'] as const).map(marginSpot),
  ...lastPage,
];

/** Takes a leaf from the end, where there is nothing yet. */
function takeLeaf(turn: HouseTurn): void {
  turn.cue('leaf-comes-out');
  turn.set({ leaf: 'carried' });
  turn.give('blank-leaf');
  turn.say(
    'There are eleven leaves left. I take the last of them, along the fold. It makes less noise than I had expected.',
    he('It is ruled. Yes. I remember that I thought so.'),
  );
}

export const talks: Record<string, TalkDef<HouseFlags>> = {
  'margin-clock': marginTalk('clock'),
  'margin-door': marginTalk('door'),
  'margin-cabinet': marginTalk('cabinet'),
  diary: {
    start: 'open',
    nodes: {
      open: {
        lines: [
          { text: 'It lies open at today. He has put his sleeve on the blot, so that I should not see it.' },
        ],
        options: [
          {
            text: 'Turn back to the first page.',
            when: (s) => !marginFull(s.flags),
            run: (turn) => {
              turn.cue('pages-turn');
              turn.go({ view: 'first' });
            },
          },
          {
            text: 'Turn to the end of it, where there is nothing yet.',
            when: (s) => s.flags.leaf === 'book',
            run: takeLeaf,
          },
          { text: 'Read what I know so far.', run: (turn) => turn.cue('journal') },
          { text: 'Leave it.' },
        ],
      },
    },
  },
  'what-he-was-like': {
    start: 'like',
    nodes: {
      like: {
        lines: [{ text: 'One ought to say what he was like. There is room for one sentence.' }],
        options: [
          write(pages.page.like.polite, 'polite', writeLike),
          write(pages.page.like.mended, 'mended', writeLike),
          write(pages.page.like.afraid, 'afraid', writeLike),
          LATER,
        ],
      },
    },
  },
  'one-more-sentence': {
    start: 'last',
    nodes: {
      last: {
        lines: [{ text: 'There is room for one more.' }],
        options: [
          write('Do not come here.', 'open', lastSentence),
          write('He is not afraid any more.', 'afraid', lastSentence),
          // She wants to be back tonight, and she has a key of her own. It might be.
          write('It is only Hester.', 'hester', lastSentence, (s) => s.flags.herWay !== 'wax'),
          write('It has my hand.', 'hand', lastSentence),
        ],
      },
    },
  },
};
