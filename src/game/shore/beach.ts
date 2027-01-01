import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn } from '../state';
import { areaOf } from './layout';
import { sheTells } from './night';
import { pinned } from './state';

type Spot = HotspotDef<HouseFlags>;

/** What he says to her, and she to him. She is a voice. */
function her(turn: HouseTurn): void {
  const { her: where, pin } = turn.state.flags;
  if (where === 'none') {
    turn.set({ her: 'seen' });
    turn.say('It is a little foam, a long way out. It does not move with the rest.');
    turn.cue('she-speaks');
    turn.say({ speaker: 'Out on the water', text: 'You have grown old.' });
    turn.say('I have thought for forty years about what I should say first. I say: \u201cYes.\u201d');
  } else if (where === 'seen') {
    turn.set({ her: 'asked' });
    turn.cue('she-speaks');
    turn.say(
      { speaker: 'Out on the water', text: 'And how did it end?' },
      '\u201cHow did what end?\u201d',
      { speaker: 'Out on the water', text: 'The book.' },
      '\u201cI do not know. I have not read on.\u201d',
      { speaker: 'Out on the water', text: 'In forty years?' },
      '\u201cYou were not there.\u201d',
    );
    turn.cue('she-speaks');
    turn.say({
      speaker: 'Out on the water',
      text: 'And you have kept my place. All that time. One can not get past a thing like that, you know.',
    });
  } else if (where === 'asked')
    turn.vary('her-asked', [
      [
        'I ask whether she can not come a little nearer.',
        { speaker: 'Out on the water', text: 'I am in the middle of something.' },
      ],
      [
        'I begin to tell her about the house, and the bolts.',
        { speaker: 'Out on the water', text: 'Later. I want to know about the uncle.' },
      ],
    ]);
  else if (where === 'near') {
    if (pin === 'hand')
      turn.vary('her-pin', [
        [
          'She has come in as far as the foam goes. I can not see who it is. It is too bright round her, and I can see the sand through it. I do not need to.',
          { speaker: 'Close by', text: 'Have you got my pin?' },
        ],
        { speaker: 'Close by', text: 'It was my good one. You had better give it back.' },
      ]);
  }
}

function wade(turn: HouseTurn): void {
  turn.cue('wades-out');
  turn.vary('wade', [
    'I walk out to her. The water is neither cold nor wet. I take nine steps, and stand where I was standing.',
    'I take nine steps again. I have counted them, and I have counted my footprints. There are none.',
    'It does not hold me back. It only does not let me get any further than I am.',
  ]);
  const { her: where } = turn.state.flags;
  if (where === 'seen' || where === 'asked')
    turn.vary('wade-her', [
      { speaker: 'Out on the water', text: 'You can not. You are still in the middle.' },
      { speaker: 'Out on the water', text: 'Nobody gets any further than they have read.' },
    ]);
}

const sea: Spot[] = [
  {
    id: 'globe',
    view: 'sea',
    area: areaOf('sea', 'globe', 20),
    label: 'A round light',
    kind: 'look',
    click: (turn) =>
      turn.vary('globe', [
        'It is larger than a moon ought to be, and lower, and it gives no warmth. It has neither risen nor set while I have been looking.',
        'One can look straight into it. It does not mind.',
      ]),
  },
  {
    id: 'sleeping-sea',
    view: 'sea',
    area: { x: 420, y: 500, w: 1480, h: 180 },
    label: 'The sea',
    kind: 'act',
    click: wade,
    use: {
      novel: (turn) => {
        turn.cue('wades-out');
        turn.vary('novel-sea', [
          'I throw it out to her, as far as I can. It is lying at my feet again, and it is dry.',
          'It is no use to throw it. She has asked to have it read, not to have it.',
        ]);
      },
    },
  },
  {
    id: 'foam',
    view: 'sea',
    when: ({ flags }) => flags.her !== 'near',
    area: areaOf('sea', 'farFoam', 26),
    label: ({ flags }) => (flags.her === 'none' ? 'Something white, far out' : 'She'),
    kind: 'act',
    click: her,
    use: {
      novel: (turn) => {
        turn.cue('she-speaks');
        turn.vary('novel-her', [
          [
            'I hold it up, so that she can see it.',
            {
              speaker: 'Out on the water',
              text: 'Read it to me. And sit down. You were always so tall when you read.',
            },
          ],
          { speaker: 'Out on the water', text: 'Sit down with it. There is a stone.' },
        ]);
      },
    },
  },
  {
    id: 'foam-near',
    view: 'sea',
    when: ({ flags }) => flags.her === 'near',
    area: areaOf('sea', 'nearFoam', 20),
    label: 'She',
    kind: 'act',
    click: her,
    use: {
      hairpin: (turn) => {
        turn.say(
          'I hold it out. Something takes it from between my fingers, as lightly as one takes a thing from a child.',
          'She was always losing them. I went on finding them for years afterwards, in places where she had never been.',
        );
        turn.drop('hairpin');
        turn.set({ pin: 'hers' });
        sheTells(turn);
      },
    },
  },
  {
    id: 'shore-clock',
    view: 'sea',
    area: areaOf('sea', 'clock'),
    label: 'The clock. It has come along',
    kind: 'look',
    click: (turn) =>
      turn.vary('shore-clock', [
        'I did not ask it to. It stands up to its feet in the wet sand, and goes.',
        'I do not touch it. For once there is nothing that I want otherwise.',
      ]),
  },
  {
    id: 'flat-stone',
    view: 'sea',
    area: areaOf('sea', 'flatStone'),
    label: ({ flags }) => (flags.novel === 'finished' ? 'Her book, on the stone' : 'A flat stone'),
    kind: 'act',
    click: (turn) => {
      const { novel, her: where } = turn.state.flags;
      if (novel === 'finished') {
        turn.say('I leave it there. It is finished.');
        return;
      }
      if (where === 'asked') sitDown(turn);
      else
        turn.vary('flat-stone', [
          'It is dry, and of the right height. Somebody might sit here and read, if he had anybody to read to.',
          'I am not going to sit down. I have only just come.',
        ]);
    },
    use: {
      novel: (turn) => {
        if (turn.state.flags.her === 'asked') sitDown(turn);
        else
          turn.say(
            'I might sit here and read. But there is nobody who has asked me to, and I have had forty years to do it in by myself.',
          );
      },
    },
  },
  {
    id: 'behind-me',
    view: 'sea',
    area: { x: 520, y: 950, w: 760, h: 130 },
    label: 'Behind me',
    kind: 'go',
    click: (turn) => turn.go({ view: 'strand' }),
  },
];

function sitDown(turn: HouseTurn): void {
  turn.cue('sits-down');
  turn.go({ view: 'novel' });
  turn.vary('sits-down', [
    'I sit down, and lay it on my knees. It opens by itself. It always opens at the pin.',
    'I sit down again, and it opens at the pin.',
  ]);
}

const strand: Spot[] = [
  {
    id: 'cliffs',
    view: 'strand',
    area: areaOf('strand', 'cliffs'),
    label: 'Cliffs',
    kind: 'look',
    click: (turn) =>
      turn.vary('cliffs', [
        'They are black, and so high that my hat would fall off, if I had it on. There is a light at the very top of them, or a star. It is about where Hester\u2019s window would be.',
        'There is no way up. I had not thought of looking for one.',
      ]),
  },
  {
    id: 'my-door',
    view: 'strand',
    area: areaOf('strand', 'door', 16),
    label: 'My garden door, from outside',
    kind: 'look',
    click: (turn) =>
      turn.vary('my-door', [
        'It stands on the sand with nothing round it. I have never seen it from this side. My nails have come right through, and the points are bright.',
        'From here it does not look like something that keeps anybody out. It looks like something that keeps somebody in.',
        'I walk round it. On the other side it is the same side.',
      ]),
  },
  {
    id: 'footprints',
    view: 'strand',
    area: areaOf('strand', 'prints'),
    label: 'Footprints',
    kind: 'look',
    click: (turn) =>
      turn.say('They are mine, from the door to the water. There are no others. I had looked for some.'),
  },
  {
    id: 'argus-strand',
    view: 'strand',
    area: areaOf('strand', 'argus'),
    label: 'Argus',
    kind: 'look',
    click: (turn) =>
      turn.vary('argus-strand', [
        'He has sat down before the door. He is not coming any further, and he does not call me back either. He waits.',
        'He is named after one who was good at it.',
      ]),
  },
];

const novel: Spot[] = [
  {
    id: 'left-page',
    view: 'novel',
    area: areaOf('novel', 'leftPage', 0),
    label: ({ flags }) => (flags.novel === 'open' ? 'The last page but one' : 'Page 210'),
    kind: 'look',
    click: (turn) =>
      turn.say(
        turn.state.flags.novel === 'open'
          ? 'The rain has stopped. It has taken two hundred pages over it.'
          : 'It is raining, and the uncle has come about the will. I know this page by heart. I have never understood why he does not take off his coat.',
      ),
  },
  {
    id: 'right-page',
    view: 'novel',
    when: ({ flags }) => pinned(flags),
    area: areaOf('novel', 'rightPage', 0),
    label: 'Page 211',
    kind: 'look',
    click: (turn) =>
      turn.say(
        '\u201cI shall never,\u201d says Arabella, at the very foot of the page. And there one has to turn over.',
      ),
  },
  {
    id: 'pages-unread',
    view: 'novel',
    when: ({ flags }) => pinned(flags),
    area: areaOf('novel', 'unread', 0),
    label: 'The rest of it',
    kind: 'act',
    click: (turn) =>
      turn.vary('pages-unread', [
        'I take hold of the rest of it, and turn over. It falls open at the pin.',
        'I hold it open with both hands, further on. I look away for a moment to find my place, and it is page 211.',
        'One can not get past a thing like that.',
      ]),
  },
  {
    id: 'pin',
    view: 'novel',
    when: ({ flags }) => pinned(flags),
    area: areaOf('novel', 'pin', 0),
    label: 'Her hairpin',
    kind: 'take',
    click: (turn) => {
      if (turn.state.flags.pin === 'book') {
        turn.set({ pin: 'touched' });
        turn.say(
          'I have never moved it. I have dusted round it.',
          'As long as it is there, somebody has only put the book down for a moment.',
        );
        return;
      }
      turn.cue('pin-out');
      turn.set({ pin: 'hand' });
      turn.give('hairpin');
      turn.tell('It comes out as easily as anything. Behind me the sea holds its breath.');
      turn.say(
        'There is a line of rust in the paper, in the shape of it. Now there is nobody left who knows how far she had got.',
      );
    },
  },
  {
    id: 'read-on',
    view: 'novel',
    when: ({ flags }) => !pinned(flags) && flags.novel === 'carried',
    area: areaOf('novel', ['rightPage', 'unread'], 0),
    label: 'The rest of it',
    kind: 'act',
    click: (turn) => {
      turn.cue('leafs-on');
      turn.set({ novel: 'open' });
      turn.say(
        'It turns over like any other book. I had not expected that.',
        'I do not read what comes between. She never did. I go on until there is nothing more to turn.',
      );
    },
  },
  {
    id: 'last-page',
    view: 'novel',
    when: ({ flags }) => flags.novel === 'open',
    area: areaOf('novel', 'rightPage', 0),
    label: 'The last page',
    kind: 'act',
    click: (turn) => {
      turn.say(
        'I read it to her. I have not got the voice for it, and I do it quickly.',
        'They marry. The uncle had had the money the whole time.',
      );
      turn.cue('she-laughs');
      turn.say({ speaker: 'Out on the water', text: 'I thought so.' });
      turn.say('And then we laugh, both of us, at an uncle. I did not know that I could still do it.');
      turn.drop('novel');
      turn.set({ novel: 'finished', her: 'near' });
      turn.cue('she-comes');
      turn.go({ view: 'sea' });
      turn.tell('And the foam has come in.');
    },
  },
];

export const beachSpots: Spot[] = [...sea, ...strand, ...novel];
