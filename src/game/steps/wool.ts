import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { tableArea } from './layout';

type Spot = HotspotDef<HouseFlags>;
/** The things on her table. They are all the words that the reader has, as they were in the sixth chapter. */
type Word = 'left' | 'right' | 'glass' | 'waistcoat' | 'cup';

const hester = (text: string) => ({ speaker: 'Hester', text });

interface Question {
  ask: string[];
  heard: Partial<Record<Word, (turn: HouseTurn) => boolean>>;
}

/** He sits opposite her, with his eyes shut, and holds out his hands. What he writes down is only what he has heard. */
const QUESTIONS: Question[] = [
  {
    ask: ['Left is yes, and right is no. It is to be tonight, is it not?'],
    heard: {
      left: (turn) => {
        turn.say(
          'There is a small puff, as when somebody blows out a candle. A match is struck.',
          hester('I thought so. Two pounds of nails.'),
          '\u201cWhat is to be tonight?\u201d I say.',
          hester('I was not talking to you. Keep your hands up.'),
        );
        return true;
      },
      right: (turn) => {
        turn.say(
          'There is a small puff, as when somebody blows out a candle. A match is struck.',
          hester('Do not be kind. I have seen what was in the parcel. I shall ask that again.'),
        );
        return false;
      },
    },
  },
  {
    ask: ['Will it call me? In his voice?'],
    heard: {
      left: (turn) => {
        turn.say(
          'A puff, and a match.',
          hester('Yes. And it will say please, I suppose. He never does.'),
          '\u201cI say please,\u201d I say.',
          hester('When?'),
        );
        return true;
      },
      right: (turn) => {
        turn.say(
          'A puff, and a match.',
          hester('It has done so twice. I was there. Once more, and think about it.'),
        );
        return false;
      },
    },
  },
  {
    ask: [
      'He has asked me to go away. He has asked me that before, and it was not he. But if you were to ask me, I should think about it.',
      'The carrier comes back at two. Shall I go with him?',
    ],
    heard: {
      left: (turn) => {
        turn.set({ herWay: 'cart' });
        turn.say(
          'A puff, and a match. This time she is a good while in finding the match.',
          hester(
            'Then I shall go, and tomorrow I shall come back with somebody. I ought to have done it in October.',
          ),
        );
        return true;
      },
      right: (turn) => {
        turn.set({ wool: 3 });
        turn.say(
          'A puff, and a match. This time she is a good while in finding the match.',
          hester('No. Good. I should not have liked it.'),
          hester(
            'But I can not hear him call, and not come. I know that, and it knows it as well. So how am I not to hear him? Show me.',
          ),
        );
        return false;
      },
    },
  },
];

/** She has asked for something that is neither yes nor no, and there are two candles on the table. */
const wax = (turn: HouseTurn): void => {
  turn.set({ herWay: 'wax' });
  turn.say(
    'A puff. No match.',
    hester('That was not a yes or a no that I was asking for.'),
    'It is quiet for as long as it takes to look at something for a long time.',
    hester(
      'Oh. It is running down the side of it. Yes. That was in his book, with the singing. I have read that one as well.',
    ),
    '\u201cWhat is running down the side of what?\u201d',
    hester('The wool.'),
  );
};

const INSTEAD: Record<Word, string> = {
  left: 'A puff, and a match.',
  right: 'A puff, and a match.',
  glass: 'Somebody drinks a mouthful of water. I am nearly sure that it is I.',
  waistcoat: 'There is a button under my thumb. I do not know whose.',
  cup: 'China grates on china.',
};
const INSTEAD_HER: Record<Exclude<Word, 'left' | 'right'>, [string, string]> = {
  glass: [
    'That is no answer. But drink it, by all means.',
    'Water? In my ears? No. Something that stays where it is.',
  ],
  waistcoat: [
    'That is no answer.',
    'I could put that over my head. I should hear him all the same. I have the ears for it.',
  ],
  cup: [
    'Yes. I know that it is you. Go on.',
    'I could hold that to my ear. Then I should hear the sea, and him.',
  ],
};

export function answer(turn: HouseTurn, word: Word): void {
  const { wool } = turn.state.flags;
  if (word === 'left' || word === 'right') turn.cue(`candle-out-${word}`);
  if (wool === 3) {
    if (word === 'left' || word === 'right') {
      wax(turn);
      done(turn);
    } else turn.say(INSTEAD[word], hester(INSTEAD_HER[word][1]));
    return;
  }
  const heard = QUESTIONS[wool]?.heard[word];
  if (!heard) {
    if (word !== 'left' && word !== 'right') turn.say(INSTEAD[word], hester(INSTEAD_HER[word][0]));
    return;
  }
  if (!heard(turn)) return;
  if (wool === 2) {
    done(turn);
    return;
  }
  turn.set({ wool: (wool + 1) as 1 | 2 });
  ask(turn);
}

function ask(turn: HouseTurn): void {
  const { wool } = turn.state.flags;
  const lines = wool === 3 ? ['How am I not to hear him? Show me.'] : (QUESTIONS[wool]?.ask ?? []);
  turn.say(...lines.map(hester));
}

/** She has fetched him up here, and has set him on the other side of her table. */
export function holdWool(turn: HouseTurn): void {
  turn.cue('up-to-hers');
  turn.go({ view: 'wool' });
  turn.say(
    hester('Sit down there. Hold out your hands. And shut your eyes.'),
    '\u201cWhy should I shut my eyes?\u201d',
    hester('Because it is a blue that you can not bear.'),
    'I shut my eyes, and hold out my hands. It is some time before I notice that there is no wool on them.',
  );
  ask(turn);
}

function done(turn: HouseTurn): void {
  const { advice, herWay } = turn.state.flags;
  turn.set({ wool: 4 });
  if (advice === 'tell')
    turn.say(
      hester('And you still think that he ought to be told. I still say no.'),
      '\u201cTold what?\u201d',
      hester('That it is blue.'),
    );
  else if (advice === 'keep')
    turn.say(hester('And we do not tell him. No.'), '\u201cTell me what?\u201d', hester('That it is blue.'));
  turn.say('\u201cMay I open my eyes now?\u201d', hester('In a moment. There. I have got it all.'));
  turn.cue('down-stairs');
  turn.go({ view: 'daykitchen' });
  turn.say(
    herWay === 'cart'
      ? 'Ten minutes later her bag is standing at the back door, and she has her hat on. She is going with the carrier, she says, to see about some wool. I have been asking her to do that for eleven years.'
      : 'She is going to sit in her room tonight, she says, and lock the door, and read. And I am to call her if I want anything. She says it with her hand in the pocket of her apron, and there is something in it that she is kneading.',
    'I do not ask. I have noticed that in this house one gets on better if one leaves the two of them to it, whoever it is that I mean by that.',
  );
}

const WORDS: { id: Word; label: string }[] = [
  { id: 'left', label: 'The left candle. Yes' },
  { id: 'right', label: 'The right candle. No' },
  { id: 'glass', label: 'A glass of water' },
  { id: 'waistcoat', label: 'His waistcoat' },
  { id: 'cup', label: 'A cup' },
];
const PLACES = {
  left: 'candleLeft',
  right: 'candleRight',
  glass: 'glass',
  waistcoat: 'waistcoat',
  cup: 'cup',
} as const;

const asking = ({ flags }: State): boolean => flags.steps === 'day' && flags.wool < 4;

const spots: Omit<Spot, 'view'>[] = [
  ...WORDS.map(({ id, label }) => ({
    id: `wool-${id}`,
    area: tableArea('hertable', PLACES[id], 6),
    label,
    kind: 'act' as const,
    click: (turn: HouseTurn) => answer(turn, id),
  })),
  {
    id: 'wool-question',
    area: tableArea('hertable', 'book', 6),
    label: 'Her household book, open',
    kind: 'look',
    click: ask,
  },
  {
    id: 'wool-hands',
    area: tableArea('hertable', 'hands', 10),
    label: 'Hester\u2019s hands. There is no wool in them',
    kind: 'look',
    click: (turn) =>
      turn.vary('wool-hands', [
        [
          hester('You need not look at me like that. I know that there is none.'),
          '\u201cMy eyes are shut,\u201d I say.',
        ],
        hester('Well?'),
      ]),
  },
];

export const woolSpots: Spot[] = spots.map((spot) => ({ ...spot, view: 'wool', when: asking }));
