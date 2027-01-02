import type { Line, TalkDef, TalkOption } from '../../engine/core/types';
import type { HouseFlags, State } from '../state';
import { talks as stoneTalks } from './before';
import { talks as bookTalks } from './book';
import { callHer, he, takePen } from './evening';
import { allDone, sheIsUpstairs } from './state';

type Option = TalkOption<HouseFlags>;

const says = (...lines: (string | Line)[]): Line[] =>
  lines.map((line) => (typeof line === 'string' ? { text: line } : line));

/** Before he has given it away. Whatever is asked, it comes to the same thing. */
const atFirst: Option[] = [
  { text: 'Say that I am only reading.', next: 'reading' },
  { text: 'Ask him who he thinks that I am.', next: 'who' },
  { text: 'Hold out a hand.', run: takePen },
];

const turning = ({ flags }: State): boolean => flags.lock === 'turns';

const options: Option[] = [
  { text: 'Ask him about the cellar door.', when: turning, next: 'key' },
  { text: 'Ask him about his sister.', when: (s) => sheIsUpstairs(s.flags), next: 'sister' },
  { text: 'Ask him about his sister.', when: (s) => s.flags.herWay === 'cart', next: 'away' },
  { text: 'Ask him about the old door.', when: (s) => s.flags.oldDoor < 2, next: 'door' },
  { text: 'Ask him about the key that was in his wall.', when: (s) => !s.flags.keyHidden, next: 'wall' },
  { text: 'Give him back the pen.', when: (s) => !allDone(s.flags), next: 'pen' },
  { text: 'Leave him in peace.' },
];

/** What is said across the table, by one of them aloud. */
export const talks: Record<string, TalkDef<HouseFlags>> = {
  ...bookTalks,
  ...stoneTalks,
  pen: {
    start: 'start',
    nodes: {
      start: {
        lines: says(
          'His hands lie on either side of the book. They do not close any more. He has held the pen between his wrists, and now it lies across the page.',
          he('You are here, are you not?'),
          'He looks a little to one side of me, as one looks at a draught.',
        ),
        options: atFirst,
      },
      reading: {
        lines: says(he('Yes. I told the clock that I was only listening.')),
        options: atFirst,
      },
      who: {
        lines: says(
          he(
            'Somebody who writes a good plain hand, and does not waste words. I asked you things, and you answered me beside the lines. I was rather short with you, in November.',
          ),
          he('For a time I thought that you were my sister. But you have never told me to sit up.'),
        ),
        options: atFirst,
      },
    },
  },
  him: {
    start: 'start',
    nodes: {
      start: { lines: says(he('I am listening. I do hardly anything else now.')), options },
      key: {
        lines: says(
          he(
            'With my key. I lost it under the hill, and there were a hundred fathoms of water on top of it. But it can wait, and water goes down.',
          ),
          he(
            'I was locked into the linen room when I was nine, for something that Hester had done. The key was in the door, outside. One pushes it out with anything that is thin enough. It falls down on the other side, and somebody has to come and look for it.',
          ),
        ),
        options,
      },
      sister: {
        lines: says(
          he('She has locked her door. I asked her to. She will not open it for my voice.'),
          he(
            'It had my voice, last night. It said please with it, and that it had fallen, and could not get up. I have never in my life said please to her. I do not know what is left that I could call.',
          ),
        ),
        options: [
          { text: 'Tell him to say please.', next: 'please' },
          { text: 'Tell him to say that he has fallen.', next: 'fallen' },
          { text: 'Tell him to call that she need not come.', run: callHer },
          { text: 'Leave her where she is.' },
        ],
      },
      please: {
        lines: says(
          he('Hester! Please.'),
          'There is nothing. After a while one hears that upstairs a chest is pushed in front of a door.',
          he('There. That is what it said.'),
        ),
        options,
      },
      fallen: {
        lines: says(
          he('Hester! I have fallen!'),
          'Upstairs a page is turned over.',
          he('That was the other thing that it said. She has a good memory.'),
        ),
        options,
      },
      away: {
        lines: says(
          he('She went with the carrier. She wants to be back tonight, and to bring somebody who is large.'),
          he(
            'If she comes, you will know it. She has never tried a handle twice in her life. She knocks, and then she says what she thinks.',
          ),
        ),
        options,
      },
      door: {
        lines: says(
          he(
            'I have had three bolts put on the one that leads to the garden, and boards, and props. And the one behind my back has a latch.',
          ),
          he('There is that stone, of course. I have never known what it is for.'),
        ),
        options,
      },
      wall: {
        lines: says(
          he('It was in a twist of ruled paper. I buy it in town, for this book. I had not bought it yet.'),
          he(
            'I have carried a good many things out of that noon, and never once anything into it. So I thought that nobody could. But somebody did.',
          ),
          he('I would not go there as long as that door is as it is. I can not hold it for you.'),
        ),
        options,
      },
      pen: {
        lines: says(
          'I lay it into his hand. His fingers do not close on it. It rolls over the table, and I catch it at the edge.',
          he('You see. It likes you better.'),
        ),
        options,
      },
    },
  },
};
