import type { Line, TalkDef, TalkNode, TalkOption } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';

type Node = TalkNode<HouseFlags>;
type Option = TalkOption<HouseFlags>;

const hester = (text: string): Line => ({ speaker: 'Hester', text });
const says = (...lines: (string | Line)[]): Line[] =>
  lines.map((line) => (typeof line === 'string' ? { text: line } : line));

const aboutBasin: Option[] = [
  { text: '\u201cThere are rings in it.\u201d', next: 'rings' },
  { text: '\u201cWhat is it for?\u201d', next: 'siege' },
  { text: '\u201cWhat is down there?\u201d', next: 'key' },
  { text: '\u201cI shall go down and look.\u201d', next: 'leave' },
];

/** The basin, before he has been down. */
const basin: TalkDef<HouseFlags> = {
  start: 'start',
  nodes: {
    start: {
      lines: says(
        hester('Do not step in it.'),
        'She has turned her chair, so as not to see it.',
        hester('Tell me what it is doing. I have had enough of looking at it.'),
      ),
      options: aboutBasin,
    },
    rings: {
      lines: says(
        hester('Yes. And nobody has touched it. It has done that since the night before last.'),
        '\u201cIt will be the pipes,\u201d I say.',
        hester('We have no pipes.'),
      ),
      options: aboutBasin,
    },
    siege: {
      lines: says(
        hester(
          'There is a siege in my book. It is about who should have the bridge. They stood bowls of water in the cellars, to see if anybody was digging underneath.',
        ),
        hester('I thought that I would begin with the kitchen.'),
      ),
      options: aboutBasin,
    },
    key: {
      lines: says(
        hester('The cellar. You have the key. You have always had the key.'),
        'I take my hand out of my waistcoat pocket.',
      ),
      options: aboutBasin,
    },
    leave: { lines: says(hester('Take a light. And come back up, if it is all the same to you.')) },
  },
};

/** He comes up, and it has not stopped. Both answers lead on, and she remembers which it was. */
function stillThere(turn: HouseTurn): void {
  turn.cue('knock-below');
  turn.tell('It knocks. The rings run out to the edge, and the next ones run after them.');
  turn.say(
    hester('It has not stopped, then.'),
    hester(
      'It only does it when you sit up there in your chair with your eyes open. I have been up and looked. It knocks, and you sit.',
    ),
    hester('And now you are down here, and it has found out how to do it by itself.'),
  );
}

const opened: TalkDef<HouseFlags> = {
  start: 'start',
  nodes: {
    start: {
      lines: says(
        'There is water on the flags, all round the basin. It went over the edge by itself, she says.',
        hester('You opened it.'),
      ),
      options: [
        {
          text: '\u201cYes.\u201d',
          run: (turn) => {
            turn.set({ confessed: 'told' });
            turn.say(
              hester('And what was in it?'),
              '\u201cIt laughed,\u201d I say.',
              hester('Then it knows that there is somebody at home.'),
              'I tell her about the two stones. She nods, as if I had told her the price of coal.',
            );
            stillThere(turn);
          },
        },
        {
          text: '\u201cI was looking at the wine.\u201d',
          run: (turn) => {
            turn.set({ confessed: 'hid' });
            turn.say(
              hester('Did you bring any?'),
              'She turns her head, for once, and looks at my knees. They are grey with dust. She turns it back again.',
            );
            stillThere(turn);
          },
        },
      ],
    },
  },
};

const knowsGap = ({ flags }: State) => flags.placeSeen || flags.chalk;

const questions: Option[] = [
  {
    text: '\u201cThere were three stones by the wall.\u201d',
    when: (s) => knowsGap(s) && s.flags.confessed === 'told',
    run: (turn) => turn.set({ thirdKnown: true }),
    next: 'third',
  },
  {
    text: '\u201cThere were three stones by the wall.\u201d',
    when: (s) => knowsGap(s) && s.flags.confessed === 'hid',
    run: (turn) => turn.set({ thirdKnown: true }),
    next: 'third-wine',
  },
  { text: '\u201cHave you ever been down there?\u201d', next: 'once' },
  { text: '\u201cWhen does it begin?\u201d', next: 'when' },
  { text: '\u201cI shall see to it.\u201d', next: 'leave' },
];

const THIRD = hester(
  'One of them is up in your study, behind the garden door. I have scrubbed round it for eleven years. There is a ring cut in the side of it, on the side by the door. One has to be on one\u2019s knees to see it. You would not know.',
);

const again: Record<string, Node> = {
  third: { lines: [THIRD], options: questions },
  'third-wine': {
    lines: says(hester('Next to the wine, I suppose.'), 'She lets me stand there for a moment.', THIRD),
    options: questions,
  },
  once: {
    lines: says(
      hester(
        'Once, the first winter. I went down for the wine, for Christmas. You had left the key in your other waistcoat.',
      ),
      hester(
        'I went as far as the arch. There was a candle burning on the bottom step. I thought that you were in there, and that you would not care to be asked.',
      ),
      'I have not told her where I left my candle.',
    ),
    options: questions,
  },
  when: {
    lines: says(
      hester('When you sit up there with your eyes open. You can sit through a whole kettle like that.'),
      hester('It is worst when you wake up. Then it knocks as if it had been let off a lead.'),
    ),
    options: questions,
  },
  leave: { lines: says(hester('You said that about the window.'), hester('And you did. So go on.')) },
};

const still: TalkDef<HouseFlags> = {
  start: 'start',
  nodes: { start: { lines: says(hester('It is still at it.')), options: questions }, ...again },
};

export const talks: Record<string, TalkDef<HouseFlags>> = { basin, opened, still };
