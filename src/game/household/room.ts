import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { areaOf } from './layout';
import { comeUp, goBelow, putToBed, rise } from './night';
import { answer, ask, question, type Word } from './questions';

type Spot = HotspotDef<HouseFlags>;
type Watch = HouseFlags['watch'];

const on =
  (...nights: Watch[]) =>
  ({ flags }: State) =>
    nights.includes(flags.watch);
const going = on('first', 'second', 'third');
const answered = ({ flags }: State) => question(flags.asked) === undefined;

/** One reply for each of her nights. In the second she is asleep, and only knows what she found in the morning. */
function byNight(turn: HouseTurn, id: string, lines: { first: string[]; second: string[]; third: string[] }) {
  const { watch } = turn.state.flags;
  if (watch === 'over' || watch === 'none') return;
  if (watch === 'first') rise(turn);
  turn.vary(`${id}-${watch}`, lines[watch]);
}

/** Where she is, and what she calls herself. */
const ME: Record<string, { place: Parameters<typeof areaOf>[1]; label: string }> = {
  chair: { place: 'chair', label: 'Me' },
  window: { place: 'atWindow', label: 'Me, at the window' },
  door: { place: 'farChair', label: 'Me. I was asleep' },
  table: { place: 'acrossTable', label: 'Me' },
};

const me = Object.entries(ME).map(
  ([where, { place, label }]): Spot => ({
    id: `me-${where}`,
    view: 'hers',
    when: (s) => going(s) && s.flags.hester === where,
    area: areaOf('hers', place, 0),
    label,
    kind: 'look',
    click: (turn) => {
      if (where === 'window') turn.say('He looked at my back. One feels that.');
      else
        byNight(turn, 'me', {
          first: [
            'He looked at me for some time, in the way that one looks at a chair to see whether anybody is sitting on it.',
            'He stood before me. I went on sewing. I had sewn the sleeve shut before I noticed.',
          ],
          second: [
            'He must have stood in front of me. There was candle wax on my shoe in the morning.',
            'I am told that I snore. Nobody has told me what I look like when I do.',
          ],
          third: [
            'He looked at me, and I looked at it. I said good evening. One has to begin somewhere.',
            'I had put on my good collar. I do not know why I write that down.',
          ],
        });
    },
  }),
);

export const roomSpots: Spot[] = [
  // From far to near. What stands in front is listed last.
  {
    id: 'bag-and-coat',
    view: 'hers',
    when: on('first', 'third'),
    area: areaOf('hers', ['bag', 'coat'], 0),
    label: 'My coat, and my bag',
    kind: 'look',
    click: (turn) =>
      byNight(turn, 'bag', {
        first: [
          'He lifted my bag, to feel what was in it. It is packed. It has been packed since October. He put it down very gently.',
          'I do not know why I should be ashamed of a bag.',
        ],
        second: [],
        third: [
          'I have not unpacked it. I said so, when I saw what it was looking at. I said: That is not on your account.',
        ],
      }),
  },
  {
    id: 'her-door',
    view: 'hers',
    when: on('first', 'third'),
    area: areaOf('hers', 'door', 0),
    label: ({ flags }) => (flags.watch === 'first' ? 'The door. I have the key' : 'The door'),
    kind: 'act',
    click: (turn) => {
      const { watch, hester } = turn.state.flags;
      if (watch === 'first' && hester === 'below') {
        turn.cue('locked');
        turn.say('He was standing behind the door when I unlocked it. I nearly dropped the basket.');
        comeUp(turn);
        return;
      }
      if (watch === 'first') {
        rise(turn);
        turn.cue('locked');
      }
      byNight(turn, 'door', {
        first: [
          'He tried the door. I had locked it, and I had the key in my pocket, and my hand on the key.',
          'He tried it again. He turned the handle once, and waited, as one does when one has knocked. I thought: It is not he who wants something down there.',
          'I said that I should have to go down for wood before morning, and that I should go alone.',
        ],
        second: [],
        third: [
          'It is not locked. I thought that one ought not to ask somebody questions behind a locked door.',
        ],
      });
    },
  },
  {
    id: 'her-door-out',
    view: 'hers',
    when: on('second'),
    area: areaOf('hers', 'door', 0),
    label: 'The door. I had not locked it',
    kind: 'go',
    click: (turn) => {
      turn.cue('door-past-her');
      turn.go({ view: 'kitchen' });
      turn.vary('past-me', [
        'He went out past me. My coat had been lying over my knees, and in the morning it was round my shoulders.',
        'He went down again.',
      ]);
      if (turn.state.flags.backDoor === 'ajar') turn.cue('stands-ajar');
    },
  },
  {
    id: 'sampler',
    view: 'hers',
    when: going,
    area: areaOf('hers', 'sampler', 0),
    label: 'A sampler. I was nine',
    kind: 'look',
    click: (turn) =>
      byNight(turn, 'sampler', {
        first: [
          'He read my sampler. It says THOU GOD SEEST ME, in red, with a border of strawberries. I had never minded it before.',
          'He read it again. It is not a long text.',
        ],
        second: ['The sampler hung straight in the morning. It has hung crooked since we moved in.'],
        third: [
          'I asked whether it could read. It looked at the sampler, and then at me. I had that coming.',
        ],
      }),
  },
  {
    id: 'wardrobe',
    view: 'hers',
    when: going,
    area: { x: 520, y: 268, w: 210, h: 436 },
    label: 'My wardrobe',
    kind: 'act',
    click: (turn) =>
      byNight(turn, 'wardrobe', {
        first: [
          'He opened my wardrobe, and looked into it, and shut it again. He has been opening things for a month. I had put it down to age.',
          'He opened it once more. There was nothing else in it than the last time. That did not seem to discourage him.',
        ],
        second: ['My summer hat was on the wrong peg.'],
        third: ['I said: There is nothing in there. It looked anyway. I think that it can not help it.'],
      }),
  },
  {
    id: 'her-blind',
    view: 'hers',
    when: (s) => going(s) && s.flags.hester !== 'window' && !s.flags.yard,
    area: areaOf('hers', 'blind', 0),
    label: 'The blind',
    kind: 'act',
    click: (turn) => {
      const { watch, hester } = turn.state.flags;
      if (watch !== 'first') {
        byNight(turn, 'blind', {
          first: [],
          second: [
            'The blind was up in the morning. I had not left it so. I have not left it so since October.',
          ],
          third: [
            'He ran it up. I said that I was not going to sit with that at my back, and drew it down again. He let me.',
            'It has a great liking for that blind. So have I, when he sits in his chair with his eyes open and I want to see his face.',
          ],
        });
        return;
      }
      rise(turn);
      turn.cue('blind-up');
      turn.set({ yard: true });
      if (hester === 'below') {
        turn.tell('From there one can see the grass, and the light on it. It grew narrow, and went out.');
        turn.say(
          'He was standing at the window when I came up again, like somebody who is waiting for news.',
        );
        comeUp(turn);
        return;
      }
      turn.set({ hester: 'window' });
      turn.tell('He ran my blind up to the top. I had to get up, and go over, and see to it.');
      turn.vary('yard', [
        [
          'There was light on the grass outside, long and narrow, in the shape of a door. I saw it out of the corner of my eye.',
          'I have a rule not to look out of a window at night, and I kept to it.',
        ],
        'The light was still there on the grass, in the shape of a door. I looked at the cord.',
      ]);
    },
  },
  {
    id: 'washstand',
    view: 'hers',
    when: going,
    area: areaOf('hers', 'washstand', 0),
    label: 'The washstand',
    kind: 'look',
    click: (turn) =>
      byNight(turn, 'washstand', {
        first: ['He washed his hands. Twice. He is not so particular when he is well.'],
        second: [
          'There was goose fat on the towel in the morning. I knew it by the smell.',
          'The soap was on the floor.',
        ],
        third: ['I have washed the towel. Some things one need not keep.'],
      }),
  },
  {
    id: 'ewer',
    view: 'hers',
    when: (s) => going(s) && s.flags.ewer === 'stand',
    area: areaOf('hers', 'ewer', 0),
    label: 'The big ewer. It is full',
    kind: 'take',
    click: (turn) => {
      const { watch, hester } = turn.state.flags;
      if (watch !== 'first') {
        byNight(turn, 'ewer', {
          first: [],
          second: [
            'The ewer had been moved in the morning, a little further away from the fire. I do not say by whom.',
          ],
          third: ['I had carried the ewer out. One learns.'],
        });
        return;
      }
      rise(turn);
      if (hester === 'window') {
        turn.set({ ewer: 'carried' });
        turn.give('ewer');
        turn.cue('take-ewer');
        turn.say(
          'When I turned round he was standing there with my ewer in his arms, like a man at a christening. I let him keep it. It seemed to quiet him.',
        );
        return;
      }
      turn.vary('ewer-first', [
        'He had the ewer by the handle. I was nearer to it than he was, and I took it out of his hands, and put it back.',
        'He went for the ewer again. I only had to put out my arm. I can not be in two places, but I can be in that one.',
      ]);
    },
  },
  {
    id: 'her-fire',
    view: 'hers',
    when: (s) => going(s) && s.flags.hester !== 'below',
    area: areaOf('hers', 'hearth', 0),
    label: 'The fire',
    kind: 'act',
    click: (turn) =>
      byNight(turn, 'fire', {
        first: [
          'He stood and looked at the fire, and then he looked at the door. I had coal up here for the night, and not a stick for lighting it. If it went out I should have to go down.',
          'He put out his hand to it. I said: Hot. One does.',
        ],
        second: ['The fire had gone out by itself when I woke.'],
        third: ['It has burnt well since I had the chimney to myself.'],
      }),
    use: { ewer: goBelow },
  },
  {
    id: 'black-fire',
    view: 'hers',
    when: (s) => going(s) && s.flags.hester === 'below',
    area: areaOf('hers', 'hearth', 0),
    label: 'The fire. It is out',
    kind: 'look',
    click: (turn) => turn.say('It hissed for a long time. I could hear it all the way down the stairs.'),
  },
  {
    id: 'mantel-candle',
    view: 'hers',
    when: going,
    area: areaOf('hers', 'mantelCandle', 0),
    label: 'The candle on the mantelpiece',
    kind: 'look',
    click: (turn) =>
      byNight(turn, 'mantel', {
        first: [
          'He looked at the flame, and I looked at what he was looking at. It leaned away from the door. There was a draught up the stairs that I did not know.',
          'It leaned, and stood up, and leaned. That is how a flame stands when there is a door open somewhere.',
        ],
        second: ['It had burnt right down. He had not blown it out, and it might have set fire to us all.'],
        third: [
          'It stood quite straight. I have been through the house with a candle, and it stands straight everywhere.',
        ],
      }),
  },
  {
    id: 'her-book',
    view: 'hers',
    when: ({ flags }) => flags.watch === 'first' && flags.hester === 'below',
    area: areaOf('hers', 'chair', 0),
    label: 'My chair, and my book',
    kind: 'look',
    click: (turn) => {
      turn.say(
        'My book lay on the other side when I came up, and it was open. I do not know that he can have read it. I only know what stood there:',
        '\u201c30 October. Somebody has been about the house in his coat. It opens all the cupboards. It is kinder than he is.\u201d',
        '\u201c9 November. It put down a cup of tea before me. He has not done that in eleven years.\u201d',
        '\u201c12 November. Goose fat, for the bolts of his garden door. They scream otherwise. I leave the pot standing there, by the door.\u201d',
      );
      comeUp(turn);
    },
  },
  ...me,
  {
    id: 'yard-light',
    view: 'hers',
    when: (s) => going(s) && s.flags.yard && s.flags.hester === 'window',
    area: { x: 905, y: 300, w: 110, h: 240 },
    label: 'The grass outside. There is light on it',
    kind: 'look',
    click: (turn) =>
      turn.vary('yard-light', [
        'He looked out past me. I asked what there was to look at. I did not turn my head.',
        'He looked out there, and then at the floor, as if one could see down through it.',
      ]),
  },
  {
    id: 'argus-basket',
    view: 'hers',
    when: on('first', 'third'),
    area: areaOf('hers', 'basket', 0),
    label: 'Argus. He has my second-best blanket',
    kind: 'look',
    click: (turn) =>
      byNight(turn, 'argus', {
        first: [
          'Argus beat his tail on the basket when he came. He has never been wrong about people, and I did not know what to make of it.',
          'He scratched Argus behind the left ear. That is the right one. My brother always takes the other.',
        ],
        second: [],
        third: ['Argus lay with his chin on its foot. I thought: Well. There is a second opinion.'],
      }),
  },
  {
    id: 'empty-basket',
    view: 'hers',
    when: on('second'),
    area: areaOf('hers', 'basket', 0),
    label: 'The basket. Argus had gone down',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'The blanket was cold. He can open my door with his nose, if it is not locked. It was not locked.',
      ),
  },
  {
    id: 'her-table',
    view: 'hers',
    when: on('third'),
    area: areaOf('hers', ['table', 'candleLeft', 'candleRight'], 0),
    label: (s) => (answered(s) ? 'The table' : 'The table, and my book open on it'),
    kind: 'go',
    click: (turn) => {
      if (answered(turn.state)) {
        turn.say('I had shut the book. There are only so many questions that one should ask in one night.');
        return;
      }
      turn.go({ view: 'hertable' });
      ask(turn);
    },
  },
  {
    id: 'her-water',
    view: 'hers',
    when: on('first', 'second'),
    area: areaOf('hers', ['glass', 'candleLeft'], 0),
    label: 'His glass of water',
    kind: 'act',
    click: (turn) =>
      byNight(turn, 'water', {
        first: [
          'He drank the water, and put the glass back where it had stood. That is more than he does when he is well.',
          'I filled it up again from the jug. He drank that as well. I was glad, and he had no idea of it.',
        ],
        second: ['The glass was empty in the morning.'],
        third: [],
      }),
    use: {
      ewer: (turn) =>
        turn.say(
          'He filled up the glass, to the brim, and did not spill a drop. There was a great deal left.',
        ),
    },
  },
  {
    id: 'her-book-open',
    view: 'hers',
    when: on('second'),
    area: areaOf('hers', 'book', 20),
    label: 'My book',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It lay open in the morning at the 12th of November. \u201cGoose fat, for the bolts of his garden door. They scream otherwise. I leave the pot standing there, by the door.\u201d',
      ),
  },
  {
    id: 'her-bed',
    view: 'hers',
    when: going,
    area: { x: 690, y: 745, w: 540, h: 335 },
    label: 'My bed. He is in it, as a rule',
    kind: 'act',
    click: (turn) => {
      if (turn.state.flags.watch === 'third' && answered(turn.state)) putToBed(turn);
      else if (turn.state.flags.hester === 'below') {
        turn.say(
          'When I came up he was sitting on the edge of the bed, with his hands on his knees, like a child at a party.',
        );
        comeUp(turn);
      } else
        byNight(turn, 'bed', {
          first: [
            'He lay down. I drew the quilt up. He got out again on the other side.',
            'I said: Lie down. I may as well have said it to the bed.',
          ],
          second: ['The bed was cold when I felt it. He had been up for hours.'],
          third: ['He sat down on the bed, and looked at the table. I thought: It is not he who is tired.'],
        });
    },
  },
  {
    id: 'page-stops',
    view: 'hers',
    when: on('over'),
    area: { x: 260, y: 200, w: 1400, h: 640 },
    label: 'Her book is shut',
    kind: 'look',
    click: (turn) => turn.cue('journal'),
  },
];

const words: { id: Word; label: string }[] = [
  { id: 'left', label: 'The left candle. Yes' },
  { id: 'right', label: 'The right candle. No' },
  { id: 'glass', label: 'A glass of water' },
  { id: 'waistcoat', label: 'His waistcoat, with a torn pocket' },
  { id: 'cup', label: 'A cup' },
];
const PLACES = {
  left: 'candleLeft',
  right: 'candleRight',
  glass: 'glass',
  waistcoat: 'waistcoat',
  cup: 'cup',
} as const;

export const tableSpots: Spot[] = [
  ...words.map(
    ({ id, label }): Spot => ({
      id: `word-${id}`,
      view: 'hertable',
      when: on('third'),
      area: areaOf('hertable', PLACES[id], 6),
      label,
      kind: 'act',
      click: (turn) => answer(turn, id),
    }),
  ),
  {
    id: 'question',
    view: 'hertable',
    when: on('third'),
    area: areaOf('hertable', 'book', 6),
    label: 'My book, and what I have asked',
    kind: 'look',
    click: ask,
  },
  {
    id: 'hands',
    view: 'hertable',
    when: on('third'),
    area: areaOf('hertable', 'hands', 10),
    label: 'My hands',
    kind: 'look',
    click: (turn) =>
      turn.vary('hands', [
        'It looked at my hands. I had them folded. They were quite still, and I was rather proud of them.',
        'I said: They have scrubbed every floor in this house. You may look at them as much as you like.',
      ]),
  },
];
