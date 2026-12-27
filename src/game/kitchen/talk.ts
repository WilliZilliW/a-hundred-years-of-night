import type { Line, TalkDef, TalkNode, TalkOption } from '../../engine/core/types';
import type { HouseFlags, State } from '../state';
import { leaded } from './state';

type Node = TalkNode<HouseFlags>;
type Option = TalkOption<HouseFlags>;

const hester = (text: string): Line => ({ speaker: 'Hester', text });
const says = (...lines: (string | Line)[]): Line[] =>
  lines.map((line) => (typeof line === 'string' ? { text: line } : line));

const barLoose = ({ flags }: State) => !leaded(flags);

/** What he can ask through the door. The same questions are there until she has come out. */
const questions: Option[] = [
  {
    text: '\u201cWhat have you got hold of in there?\u201d',
    when: barLoose,
    run: (turn) => turn.set({ barMet: true }),
    next: 'bar',
  },
  { text: '\u201cIs the window sound?\u201d', when: ({ flags }) => leaded(flags), next: 'sound' },
  {
    text: '\u201cIt is your birthday.\u201d',
    when: ({ flags }) => flags.dayKnown && !flags.told,
    run: (turn) => turn.set({ told: true, dayMet: true }),
    next: 'birthday',
  },
  {
    text: '\u201cOpen the door, Hester.\u201d',
    when: ({ flags }) => !flags.told,
    run: (turn) => turn.set({ dayMet: true }),
    next: 'day',
  },
  { text: '\u201cOpen the door, Hester.\u201d', when: ({ flags }) => flags.told, next: 'late' },
  { text: '\u201cWhat other one?\u201d', next: 'other' },
  { text: '\u201cI shall see to it.\u201d', next: 'leave' },
];

const shared: Record<string, Node> = {
  bar: {
    lines: says(
      hester(
        'A bar. There are three in this window, and the middle one goes round in its hole like a spoon in a cup. Something is trying which way it goes.',
      ),
      hester(
        'If I let go it comes out, and then there is a hole in this house the size of a child. I have had time to think about it.',
      ),
    ),
    options: questions,
  },
  sound: {
    lines: says(
      hester('It is the one thing in this house that is. Somebody has put lead round every bar.'),
      hester('Nothing is wrong with the window. I came in here because I heard you on the stairs.'),
    ),
    options: questions,
  },
  day: {
    lines: says(hester('To which of you? If you are my brother, you can tell me what day it is.')),
    options: [
      { text: '\u201cThe ninth of November.\u201d', next: 'ninth' },
      { text: '\u201cWhat does it matter what day it is?\u201d', next: 'matter' },
      {
        text: '\u201cIt is your birthday.\u201d',
        when: ({ flags }) => flags.dayKnown,
        run: (turn) => turn.set({ told: true }),
        next: 'birthday',
      },
    ],
  },
  ninth: {
    lines: says(hester('It is. And?'), 'I have nothing to put after the \u201cand\u201d.'),
    options: questions,
  },
  matter: {
    lines: says(hester('That does sound like him. He would have to do better than that, all the same.')),
    options: questions,
  },
  other: {
    lines: says(
      hester(
        'He goes about at night in your coat. He takes up everything he sees, once, and puts it down again. He tries all the doors.',
      ),
      hester(
        'On Tuesday he stood in my room and looked at the lamp. He looked at it for longer than he looked at me.',
      ),
      '\u201cThat was not I,\u201d I say.',
      hester('No. That is what I am telling you.'),
    ),
    options: questions,
  },
  birthday: {
    lines: says(
      'She is quiet for so long that I look to see if her light is still there.',
      hester('You have been reading my wall. I took some trouble over covering that.'),
      hester(
        'It is eleven years late. If you had said it once, the first year, I should have known you anywhere.',
      ),
    ),
    options: questions,
  },
  late: {
    lines: says(
      hester('It was kindly said. But he could have read that wall as well as you. He reads everything.'),
      hester('If it had been there from the first year, now. He was not here the first year.'),
    ),
    options: questions,
  },
  leave: { lines: says(hester('That will be a change.')) },
};

const start = (...lines: Line[]): TalkDef<HouseFlags> => ({
  start: 'start',
  nodes: { start: { lines, options: questions }, ...shared },
});

/** He is on the wall, and she knows him. Only the bar keeps her. */
const known: TalkDef<HouseFlags> = {
  start: 'start',
  nodes: {
    start: {
      lines: says(hester('You took your time.'), 'She does not ask who it is.'),
      options: [
        {
          text: '\u201cYou know that it is I?\u201d',
          next: 'known',
        },
        {
          text: '\u201cThen come out of there.\u201d',
          run: (turn) => turn.set({ barMet: true }),
          next: 'hands',
        },
        { text: '\u201cI shall see to it.\u201d', next: 'leave' },
      ],
    },
    known: {
      lines: says(
        hester('You are on the wall. You were on the wall before I had so much as a chair in this kitchen.'),
        hester('The other one has read it, I dare say. He could not have written it.'),
      ),
      options: [
        {
          text: '\u201cThen come out of there.\u201d',
          run: (turn) => turn.set({ barMet: true }),
          next: 'hands',
        },
        { text: '\u201cI shall see to it.\u201d', next: 'leave' },
      ],
    },
    hands: {
      lines: says(
        hester(
          'I should like to. The middle bar goes round in its hole like a spoon in a cup, and I am what is holding it.',
        ),
        hester('If I let go there will be a hole in this house the size of a child.'),
      ),
      options: [
        {
          text: '\u201cYou know that it is I?\u201d',
          next: 'known',
        },
        { text: '\u201cI shall see to it.\u201d', next: 'leave' },
      ],
    },
    leave: { lines: says(hester('Do. My arms are sixty-eight.')) },
  },
};

const teaQuestions: Option[] = [
  { text: '\u201cYou were leaving.\u201d', next: 'leaving' },
  { text: '\u201cWhat is it, out there?\u201d', next: 'wind' },
  { text: '\u201cIt is your birthday.\u201d', next: 'birthday' },
  {
    text: '\u201cI must go up and write this down.\u201d',
    when: ({ flags }) => !flags.barred,
    next: 'write',
  },
  {
    text: '\u201cI must go up and write this down.\u201d',
    when: ({ flags }) => flags.barred,
    next: 'barred',
  },
];

/** Two cups. The first evening for years that they have sat in one room. */
const tea: TalkDef<HouseFlags> = {
  start: 'start',
  nodes: {
    start: {
      lines: says(
        hester(
          'You were asleep in your chair when I looked in. Your eyes were open. I made up your fire and shut the door.',
        ),
        hester(
          'And the other one was on the stairs again on Tuesday, in your coat. He looked at my lamp as if it might be of use to him.',
        ),
        'I drink my tea. I was in bed by ten on Tuesday. I had mud on my slippers the next morning.',
      ),
      options: teaQuestions.map((option) => ({ ...option, run: (turn) => turn.set({ tea: true }) })),
    },
    leaving: {
      lines: says(
        hester('I was. I had my hat on. The middle bolt sticks, and then I heard you on the stairs.'),
        'She pours. Neither of us looks at the bag.',
      ),
      options: teaQuestions,
    },
    wind: {
      lines: says(
        hester('The wind.'),
        '\u201cThe wind does not turn iron bars.\u201d',
        hester(
          'It is an old house. We get an old sort of wind. I do not mind it at the windows. It is the floor that I do not like.',
        ),
      ),
      options: teaQuestions,
    },
    birthday: {
      lines: says(
        hester('So it says on the wall.'),
        'She looks over at it. So do I.',
        hester(
          'I found it the first November. I never asked you how. I thought that you would explain it, and spoil it.',
        ),
      ),
      options: teaQuestions,
    },
    write: { lines: says(hester('Of course you must. Bar that door first.')) },
    barred: { lines: says(hester('Of course you must. Mind the third step.')) },
  },
};

/** The one choice of the chapter. Both ways lead on, and it is remembered. */
const voice: TalkDef<HouseFlags> = {
  start: 'start',
  nodes: {
    start: {
      lines: says('Hester shakes her head at me, very slowly.'),
      options: [
        {
          text: 'Say nothing.',
          run: (turn) => {
            turn.say('I say nothing. I had not known that it could be so much work.');
            turn.cue('bar-lifts');
            turn.tell(
              'The bar lifts in its hooks, by the width of a finger, and is laid down again. With care.',
            );
            turn.set({ voice: 'silent' });
            turn.cue('voice-goes');
            turn.tell('The candles come up again, one after the other.');
          },
        },
        {
          text: '\u201cYes.\u201d',
          run: (turn) => {
            turn.say('\u201cYes,\u201d I say. It is out before I have thought about it.', hester('Good.'));
            turn.cue('voice-goes');
            turn.set({ voice: 'answered' });
            turn.tell('It says it from behind the bar, and it is pleased. Then the candles come up again.');
            turn.say('My sister looks at me as one looks at a man who has left a gate open.');
          },
        },
      ],
    },
  },
};

export const talks: Record<string, TalkDef<HouseFlags>> = {
  stranger: start(
    hester('Who is that?'),
    { text: '\u201cIt is I.\u201d' },
    hester('Yes. The other one said that as well. You will have to excuse me. I have both hands full.'),
  ),
  'stranger-sound': start(
    hester('Who is that?'),
    { text: '\u201cIt is I.\u201d' },
    hester('Yes. The other one said that as well. I shall stay where I am, thank you.'),
  ),
  again: start(hester('Are you still there? So am I.')),
  'again-sound': start(hester('Are you still there? So am I. I have found something to sit on.')),
  known,
  tea,
  voice,
};
