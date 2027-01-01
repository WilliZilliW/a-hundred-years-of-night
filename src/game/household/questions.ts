import type { HouseTurn } from '../state';

/** The things on her table. They are all the words that the reader has. */
export type Word = 'left' | 'right' | 'glass' | 'waistcoat' | 'cup';

interface Question {
  ask: string;
  /** What she writes down for an answer. `true` at the end: she goes on to the next question. */
  heard: Partial<Record<Word, [lines: string[], on: boolean]>>;
  settle?: (turn: HouseTurn, word: Word) => void;
}

/** Nine questions. The first of them have an answer that she knows, as any sensible person would begin. */
export const QUESTIONS: Question[] = [
  {
    ask: 'The left one is yes, and the right one is no. If you have understood that, put out the one that says so.',
    heard: {
      left: [
        ['The left one. I sat for a while after that. Then I lit it again, and my hand was quite steady.'],
        true,
      ],
      right: [
        ['The right one. I said: Left is yes. I have taught children. I lit it again, and waited.'],
        false,
      ],
    },
  },
  {
    ask: 'Are you my brother?',
    heard: {
      right: [['The right one. I had known that. It is another thing to see it go out.'], true],
      left: [
        ['The left one. I said: No. My brother would have found something to correct in the question.'],
        false,
      ],
    },
  },
  {
    ask: 'Is he still in there?',
    heard: {
      left: [['The left one, and at once. I lit it again. That took me three matches.'], true],
      right: [
        [
          'The right one. I did not care for that answer. I felt his pulse, and it was his, and I asked again.',
        ],
        false,
      ],
    },
  },
  {
    ask: 'Was it you who shut my back door on the 27th?',
    heard: {
      left: [
        ['The left one. I said: Then I have to thank you for it. It was not easy to know where to look.'],
        true,
      ],
      right: [
        [
          'The right one. I said that there was goose fat on his cuff, and that I had washed it. I asked again.',
        ],
        false,
      ],
    },
  },
  {
    ask: 'Does he know of you?',
    heard: {
      right: [['The right one. So there are two of us in this house who keep something from him.'], true],
      left: [
        ['The left one. I do not think so. He would have written about nothing else. I asked again.'],
        false,
      ],
    },
  },
  {
    ask: 'There is a hand in the margins of his book that is better than his. Is that you?',
    heard: {
      left: [
        [
          'The left one. I had thought so. I said that it was a good plain hand, and that I had read all of it.',
        ],
        true,
      ],
      right: [
        ['The right one. Then there are three of you, I said, and I shall want more candles. I asked again.'],
        false,
      ],
    },
  },
  {
    ask: 'He went out with the key of the great cellar, and came home without it. Where is it?',
    heard: {
      waistcoat: [
        [
          'The pocket. Yes, I said, there is a hole in it that I can put three fingers through. I can sew. I was not asking where it had been. I was asking where it is.',
        ],
        false,
      ],
      glass: [
        [
          'He laid one finger in the water. So it is under the lake. I said that I was sorry, and that I was not sorry at all.',
        ],
        true,
      ],
      left: [['That was yes. I had not asked a yes or a no. I said: Show me.'], false],
      right: [['That was no. I had not asked a yes or a no. I said: Show me.'], false],
    },
  },
  {
    ask: 'Then there is nobody who can get at it?',
    heard: {
      left: [
        [
          'The left one. Nobody. I was glad, and I write down here that I was glad, in case it should turn out to have been foolish.',
        ],
        true,
      ],
      right: [
        ['The right one. I did not ask who. There are things that one can very well ask by daylight.'],
        true,
      ],
    },
    settle: (turn, word) => turn.set({ keySafe: word === 'left' ? 'yes' : 'no' }),
  },
  {
    ask: 'You know him, by this time. Ought he to be told?',
    heard: {
      left: [
        [
          'The left one. I thought it over. Then I said no. A man who knows that there is somebody else\u2019s hand on his arm will never do anything with that arm again.',
          'I said that I was sorry to ask for advice and not take it. It is a thing that I have from him.',
        ],
        true,
      ],
      right: [
        [
          'The right one. I think so too. A man who knows that there is somebody else\u2019s hand on his arm will never do anything with that arm again.',
          'So he will not hear it from me. And I do not think that he will hear it from you.',
        ],
        true,
      ],
    },
    settle: (turn, word) => turn.set({ advice: word === 'left' ? 'tell' : 'keep' }),
  },
  {
    ask: 'The wind can do his voice, and it puts out candles without being asked. Do something that it would never think of, so that I know you from it.',
    heard: {
      left: [['A candle went out. I said: No. That it can do.'], false],
      right: [['A candle went out. I said: No. That it can do.'], false],
      glass: [['He drank it. I said: Everybody drinks.'], false],
      waistcoat: [
        [
          'He folded the waistcoat. That is so unlike him that I nearly took it. But it might happen by itself, one day.',
        ],
        false,
      ],
      cup: [
        [
          'He took the cup, and turned it upside down on its saucer, and took his hand away.',
          'It is of no use to anybody like that. Nobody does it, and nobody would think of it, and one sees it from the door. I said that it would do very well.',
        ],
        true,
      ],
    },
    settle: (turn) => turn.set({ sign: true }),
  },
];

/** What she writes when a thing has nothing to do with what she asked. */
const BESIDE: Record<Word, string> = {
  left: 'The left one. I lit it again.',
  right: 'The right one. I lit it again.',
  glass: 'He drank a little of the water. That was no answer, and I said so, but I was glad that he drank.',
  waistcoat: 'He laid his hand on the waistcoat. That was no answer to what I had asked, and I said so.',
  cup: 'He turned the cup round by its ear, half a turn. I do not know what that should mean, and I do not think that it did.',
};

export const question = (asked: number): Question | undefined => QUESTIONS[asked];

/** One of the things on the table, as an answer. */
export function answer(turn: HouseTurn, word: Word): void {
  const { asked } = turn.state.flags;
  const now = question(asked);
  if (word === 'left' || word === 'right') turn.cue(`candle-out-${word}`);
  const [lines, on] = now?.heard[word] ?? [[BESIDE[word]], false];
  if (on && word === 'cup') turn.cue('cup-turned');
  turn.say(...lines);
  if (word === 'waistcoat' && now?.heard.waistcoat && asked === 6) turn.set({ pocket: true });
  if (!on) return;
  now?.settle?.(turn, word);
  turn.set({ asked: asked + 1 });
  const next = question(asked + 1);
  if (next) ask(turn);
  else
    turn.say(
      'So that is agreed. I shut the book, and blew out the candles myself.',
      'I said: Now put him to bed. He has a chest.',
    );
  if (!next) turn.go({ view: 'hers' });
}

export function ask(turn: HouseTurn): void {
  const now = question(turn.state.flags.asked);
  if (now) turn.say({ speaker: 'I asked', text: now.ask });
}
