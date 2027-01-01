import type { Line, TalkDef, TalkNode, TalkOption } from '../../engine/core/types';
import type { HouseFlags, State } from '../state';
import { waitForIt } from './night';
import { crept, grown } from './state';

type Node = TalkNode<HouseFlags>;
type Option = TalkOption<HouseFlags>;

const hester = (text: string): Line => ({ speaker: 'Hester', text });
const says = (...lines: (string | Line)[]): Line[] =>
  lines.map((line) => (typeof line === 'string' ? { text: line } : line));

const open = ({ flags }: State) => flags.openSeen;

const questions: Option[] = [
  { text: '\u201cYou will keep it shut?\u201d', when: (s) => !open(s), next: 'shut' },
  { text: '\u201cI have seen that door standing open.\u201d', when: open, next: 'seen' },
  { text: '\u201cI shall call down to you, so that you know where I am.\u201d', when: open, next: 'call' },
  {
    text: '\u201cHow did they keep them off the bridge?\u201d',
    when: (s) => !crept(s.flags),
    next: 'bridge',
  },
  {
    text: '\u201cHow would one get up to the empty bedroom?\u201d',
    when: (s) => s.flags.glassSeen && !grown(s.flags),
    next: 'pipe',
  },
];
const leave: Option = { text: '\u201cI shall go round the house.\u201d', next: 'leave' };

const nodes = (options: Option[]): Record<string, Node> => ({
  shut: {
    lines: says(
      hester('Of course I shall. Who would I open it to?'),
      'I do not say anything.',
      hester('Well, to you. If you were lying out there.'),
    ),
    options,
  },
  seen: {
    lines: says(
      '\u201cNobody had broken it. The bolts were drawn.\u201d',
      hester('Then I drew them. There is nobody else down here.'),
      'She thinks it over, as she would a stain.',
      hester(
        'It would have to be you. I should have to hear you, out there, and believe it. It does me very well. I dare say that it has been practising you.',
      ),
    ),
    options,
  },
  call: {
    lines: says(
      hester('It can call.'),
      '\u201cThen I shall knock on the floor.\u201d',
      hester('It can knock. We have had a good deal of that.'),
      hester('It would have to be something in the house, that it has never had its hands on.'),
    ),
    options,
  },
  bridge: {
    lines: says(
      hester('They dropped things on them. From the top of the gate. It was stones, mostly.'),
      hester('It does not say who had to carry them up. It never does.'),
    ),
    options,
  },
  pipe: {
    lines: says(
      hester('Up the pipe. I have thought so ever since you had it put there.'),
      '\u201cYou told me that we had no pipes.\u201d',
      hester('In the house. That one is on the house. I wanted a rose on that wall.'),
    ),
    options,
  },
  leave: { lines: says(hester('Do. And put something on your head.')) },
});

const plain = [...questions, leave];

/** Before there is a bell. */
const watch: TalkDef<HouseFlags> = {
  start: 'start',
  nodes: {
    start: {
      lines: says(
        hester(
          'The fire stays in all night. That chimney is a way in too, and I have known that longer than you have.',
        ),
      ),
      options: plain,
    },
    ...nodes(plain),
  },
};

const withBell: Option[] = [
  { text: '\u201cThat bell.\u201d', next: 'bell' },
  { text: '\u201cIf it rings tonight, it is I.\u201d', next: 'ring' },
  ...questions.filter(({ next }) => next !== 'call'),
  leave,
];

/** When it hangs over the back door, and always has. */
const bell: TalkDef<HouseFlags> = {
  start: 'start',
  nodes: {
    start: {
      lines: says('She is looking at the bell over the back door. It is trembling a little on its spring.'),
      options: withBell,
    },
    ...nodes(withBell),
    bell: {
      lines: says(
        hester(
          'It rings when it blows from the north. I go up with a candle and look. There is never anybody there.',
        ),
        '\u201cThen why do you go up?\u201d',
        hester('Because it rang.'),
      ),
      options: withBell,
    },
    ring: {
      lines: says(
        hester('It rings by itself.'),
        '\u201cOnce. The wind rings it once, and lets go. I shall ring three times.\u201d',
        hester('And then you are upstairs.'),
        '\u201cThen I am upstairs. Whoever is outside, and whatever he says.\u201d',
        hester('Even if it is you.'),
        '\u201cEven if it is I.\u201d',
      ),
      options: [
        {
          text: '\u201cThree times.\u201d',
          run: (turn) => {
            turn.set({ agreed: true, openSeen: true });
            turn.cue('chair-carried');
            turn.say(
              'She gets up, and carries her chair across the kitchen, and sits down with her back against the door. Then she holds out her hand, and I give her the poker.',
              hester(
                'You had better go up and sit down yourself. You look as if you were waiting for something.',
              ),
            );
          },
        },
      ],
    },
  },
};

/** In his own chair, by himself. */
const sit: TalkDef<HouseFlags> = {
  start: 'start',
  nodes: {
    start: {
      lines: says(
        'My chair. When I sit down in it I shall not get up again before it comes. It knows when I sit down.',
      ),
      options: [
        {
          text: 'Sit down, and wait for it.',
          run: waitForIt,
        },
        { text: 'Go round the house first.', next: 'not-yet' },
      ],
    },
    'not-yet': { lines: says('Not yet. I go round once more, and try the handles.') },
  },
};

export const talks: Record<string, TalkDef<HouseFlags>> = { watch, bell, sit };
