import type { HotspotDef, Line, TalkDef, TalkOption } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { areaOf, STRIPS as STRIPS_AT } from './layout';
import { readsIt } from './night';
import { missing, WHOLE } from './state';
import texts from './strips.json';

type Spot = HotspotDef<HouseFlags>;
type Lost = 'must' | 'trust' | 'again';

/** What is said about each strip of the torn leaf. What is written on it is in `strips.json`, which the picture is made from too. */
const STRIPS: Record<string, { ink: string; begins: string }> = {
  a: {
    begins: '11 December, five in the morning \u2026',
    ink: 'It begins quite black, and ends pale.',
  },
  b: {
    begins: 'I must \u2026, before the year is out \u2026',
    ink: 'It begins pale. In the middle he has dipped his pen, and it is still dark where it ends.',
  },
  c: {
    begins: 'I had always been good at doors \u2026',
    ink: 'It begins dark, and ends so pale that one has to guess at the last word.',
  },
  d: {
    begins: '\u2026, who has never asked me for anything \u2026',
    ink: 'It begins so pale that it is hardly there. Then a new dip, and it ends black.',
  },
  e: {
    begins: 'I should see her again \u2026',
    ink: 'It begins black, and ends pale.',
  },
  f: {
    begins: '\u2026. And the clock struck five \u2026',
    ink: 'It begins pale, and ends as if he had written it with water.',
  },
};
const written = (letter: string): string =>
  (texts as unknown as Record<string, { lines: string[] }>)[letter]?.lines.join(' ') ?? '';

const PLACES = [0, 1, 2, 3, 4, 5] as const;
const placed = ({ strips }: HouseFlags) => strips === WHOLE;

/** The strip that is not on the stone. */
export const inHand = ({ strips }: HouseFlags): string | undefined =>
  strips.includes('-') ? [...WHOLE].find((letter) => !strips.includes(letter)) : undefined;

const margin = (text: string): Line => ({ speaker: 'In the margin', text });
const read = (letter: string): Line => ({
  speaker: 'In his hand',
  text: `\u201c${written(letter)}\u201d`,
});

/** He can look at it again while it is in the hand. */
export function lookAtLeaf(turn: HouseTurn): void {
  const letter = inHand(turn.state.flags);
  if (letter) turn.say(read(letter), margin(STRIPS[letter]?.ink ?? ''));
}
export const leafName = ({ flags }: State): string =>
  `torn strip: \u201c${STRIPS[inHand(flags) ?? '']?.begins ?? ''}\u201d`;

function touch(turn: HouseTurn, place: number): void {
  const { strips } = turn.state.flags;
  const hand = inHand(turn.state.flags);
  const here = strips[place] ?? '-';
  const now = [...strips];
  now[place] = hand ?? '-';
  turn.cue('strip');
  turn.set({ strips: now.join('') });
  if (here === '-') turn.drop('leaf');
  else if (!hand) turn.give('leaf');
  if (here !== '-') turn.say(read(here), margin(STRIPS[here]?.ink ?? ''));
  if (!placed(turn.state.flags)) {
    if (here === '-' && !now.includes('-'))
      turn.vary('not-yet', [
        margin('Not like that. It does not answer itself, or the ink does not.'),
        margin('He dips his pen, and it is black, and then it gets paler until he dips it again.'),
        margin('Not yet.'),
      ]);
    return;
  }
  turn.cue('leaf-whole');
  turn.tell('They fit. The tears run into one another, and the ink goes on from strip to strip.');
  turn.say(
    margin(
      'Three words are gone. The rain has had them. They are the only three that matter, as far as I can see, and he will want to read this in the morning.',
    ),
    margin('I have a pen.'),
  );
}

const slot = (place: number): Spot => ({
  id: `strip-${place + 1}`,
  view: 'leaves',
  when: ({ flags }) => !placed(flags),
  area: {
    x: STRIPS_AT.left,
    y: STRIPS_AT.top + place * STRIPS_AT.pitch,
    w: STRIPS_AT.right - STRIPS_AT.left,
    h: STRIPS_AT.height,
  },
  label: ({ flags }) => {
    const letter = flags.strips[place] ?? '-';
    return letter === '-' ? 'An empty place' : `\u201c${STRIPS[letter]?.begins}\u201d`;
  },
  kind: 'act',
  click: (turn) => touch(turn, place),
  use: { leaf: (turn) => touch(turn, place) },
});

/** Where the lost words are on the whole leaf, and the sentence round each. */
const HOLES: Record<Lost, { area: { x: number; y: number; w: number; h: number }; line: string }> = {
  must: { area: areaOf('leaves', 'must', 0), line: 'I must \u2026, before the year is out.' },
  trust: {
    area: areaOf('leaves', 'trust', 0),
    line: 'I had better trust \u2026, who has never asked me for anything.',
  },
  again: {
    area: areaOf('leaves', 'again', 0),
    line: 'Whether I should see her again. And then, quite quietly, she said \u2026.',
  },
};

const hole = (lost: Lost): Spot => ({
  id: `lost-${lost}`,
  view: 'leaves',
  when: ({ flags }) => placed(flags) && flags[lost] === 'none',
  area: HOLES[lost].area,
  label: 'A word that the rain has had',
  kind: 'act',
  click: (turn) => turn.talk(`lost-${lost}`),
});

/** What is written in, and what whoever writes it thinks of that. */
const write = (lost: Lost, value: string, text: string, thought: string): TalkOption<HouseFlags> => ({
  text,
  run: (turn) => {
    turn.cue(value === 'torn' ? 'lets-be' : 'writes-in');
    turn.set({ [lost]: value } as Partial<HouseFlags>);
    turn.say(margin(thought));
    if (!missing(turn.state.flags)) readsIt(turn);
  },
});
const LATER: TalkOption<HouseFlags> = { text: 'Think about it first.' };

const lostTalk = (lost: Lost, options: TalkOption<HouseFlags>[]): TalkDef<HouseFlags> => ({
  start: 'word',
  nodes: { word: { lines: [margin(`\u201c${HOLES[lost].line}\u201d`)], options: [...options, LATER] } },
});

export const talks: Record<string, TalkDef<HouseFlags>> = {
  'lost-must': lostTalk('must', [
    write(
      'must',
      'go',
      'Write: \u201cgo from here\u201d',
      'He will read it in the morning, and he will think that she said it. I hope that she did.',
    ),
    write(
      'must',
      'stay',
      'Write: \u201cstay where I am\u201d',
      'He will read it in the morning, and he will be relieved. I am not sure that I am.',
    ),
    write('must', 'torn', 'Leave it as it is', 'Then he will have to do without it. So do I.'),
  ]),
  'lost-trust': lostTalk('trust', [
    write(
      'trust',
      'hester',
      'Write: \u201cHester\u201d',
      'It is true, whoever said it. She has never asked him for anything, and it has not been because she wanted nothing.',
    ),
    write(
      'trust',
      'hand',
      'Write: \u201cthe hand in the margin\u201d',
      'It is a strange thing to write about oneself. I have looked at it for some time. It is not even a lie.',
    ),
    write('trust', 'torn', 'Leave it as it is', 'He had somebody in mind. I have nobody to suggest.'),
  ]),
  'lost-again': lostTalk('again', [
    write(
      'again',
      'yes',
      'Write: \u201cYes\u201d',
      'I do not know if it is so. It is three letters. I have made them as like his as I can.',
    ),
    write(
      'again',
      'no',
      'Write: \u201cNo\u201d',
      'I do not know if it is so. But he has asked, and one ought to be able to stop asking.',
    ),
    write(
      'again',
      'torn',
      'Leave it as it is',
      'I was not there. There are things that one has no business to fill in.',
    ),
  ]),
};

export const leafSpots: Spot[] = [
  {
    id: 'hairpin-in-fold',
    view: 'leaves',
    area: areaOf('leaves', 'foldPin'),
    label: 'A hairpin, in the fold of the book',
    kind: 'look',
    click: (turn) =>
      turn.vary('hairpin-in-fold', [
        margin(
          'A hairpin, rusted to the paper. It lies between this leaf and the next. Somebody has wanted to keep the place.',
        ),
        margin('He does not write anything about it. I do not think that he ever found it.'),
      ]),
  },
  {
    id: 'the-stone',
    view: 'leaves',
    area: areaOf('leaves', 'slab'),
    label: 'Stone, and wet grass',
    kind: 'look',
    click: (turn) =>
      turn.say(
        margin(
          'It is a good dry stone to lay paper on. It has been part of a window, I think. There is not much left to tell by.',
        ),
      ),
  },
  ...PLACES.map(slot),
  ...(['must', 'trust', 'again'] as const).map(hole),
];
