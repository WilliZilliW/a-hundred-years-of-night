import type { Line, TalkDef, TalkOption } from '../../engine/core/types';
import type { HouseFlags, State } from '../state';

type Option = TalkOption<HouseFlags>;

const hester = (text: string): Line => ({ speaker: 'Hester', text });
const says = (...lines: (string | Line)[]): Line[] =>
  lines.map((line) => (typeof line === 'string' ? { text: line } : line));

const settled = ({ flags }: State): boolean => flags.herWay !== 'none';
const open = (s: State): boolean => !settled(s);

const options: Option[] = [
  {
    text: '\u201cI want you to go away. Only for tonight.\u201d',
    when: open,
    next: 'go',
    run: (turn) => turn.set({ askedHer: true }),
  },
  { text: '\u201cIf I call you tonight, do not come.\u201d', when: open, next: 'call' },
  { text: '\u201cWho has done up this parcel?\u201d', next: 'knot' },
  { text: '\u201cHow was the wool?\u201d', when: settled, next: 'wool' },
  { text: 'Leave her to her fire.' },
];

/** She sits at her fire, and does not turn round. She has been waiting for him to begin. */
export const talks: Record<string, TalkDef<HouseFlags>> = {
  'at-the-fire': {
    start: 'start',
    nodes: {
      start: {
        lines: says(hester('You have not been to bed.')),
        options,
      },
      go: {
        lines: says(
          hester('No.'),
          '\u201cThe carrier goes at two. You could be at the inn by four.\u201d',
          hester(
            'It was you who sent me away in November. And it was you out on the grass, and it was you at the back door, and only one of those was you. I have left off going by what you say.',
          ),
          hester('If it were somebody else who asked me, I might think about it.'),
          '\u201cThere is nobody else in this house.\u201d',
          'She says nothing to that. She looks at the table, where her cup is.',
        ),
        options,
      },
      call: {
        lines: says(
          hester('I can promise you that. I shall promise it, and then you will call, and I shall come.'),
          hester(
            'I have never yet been able to hear you call, and not come. I tried it once. You were six. I got as far as the landing.',
          ),
        ),
        options,
      },
      knot: {
        lines: says(
          hester('The carrier. He ties up everything like that. Dogs too.'),
          hester(
            'It is no good pulling at it. That only makes it worse. You have to take hold of the short end, and then it lets go by itself. It only works from outside.',
          ),
        ),
        options,
      },
      wool: {
        lines: says(
          hester('Blue.'),
          'She has said it into the fire, and I think that she is laughing. I have not heard that since the summer. It is a pity that I can not ask what about.',
        ),
        options,
      },
    },
  },
};
