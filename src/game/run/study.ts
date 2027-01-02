import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { areaOf } from './layout';
import { aYear, dogIsDust } from './night';
import { ageOf, BREAKS, evening, running } from './state';

type Spot = HotspotDef<HouseFlags>;
type Here = Omit<Spot, 'view'>;

const years = ({ flags }: State) => flags.years;
const between = (from: number, to: number) => (s: State) => years(s) >= from && years(s) <= to;

/** He tries to take the ring. The dog is asleep, and is still a dog. */
function takeRing(turn: HouseTurn): void {
  turn.set({ collar: 'alive' });
  turn.give('dog-ring');
  turn.cue('ring-off');
  turn.say(
    'I undo the strap, and take the ring off it. He does not wake. He only lifts his chin, so that I can get at the buckle.',
    'It is brass. It has hung round his neck for nine years, and is worn thin on one side.',
  );
  aYear(turn);
}

/** In the evening and for as long as he is there, Argus lies on the hearthrug. */
const dog: Here[] = [
  {
    id: 'run-argus',
    when: (s) => !dogIsDust(s.flags),
    area: { x: 272, y: 812, w: 124, h: 112 },
    label: 'Argus, asleep',
    kind: 'look',
    click: (turn) =>
      turn.vary('run-argus', [
        'He sleeps. He has slept through everything that has happened in here since October, unless it came from the garden.',
        'I say his name. One of his ears goes round by itself, and comes back.',
        'He breathes, and I count it. I have got into the way of counting things.',
      ]),
  },
  {
    id: 'run-collar',
    when: (s) => !dogIsDust(s.flags) && s.flags.collar === 'on',
    area: { x: 396, y: 812, w: 124, h: 112 },
    label: 'The brass ring on his collar',
    kind: 'take',
    click: takeRing,
  },
];

const down = (turn: HouseTurn) => {
  turn.cue('down-the-passage');
  turn.say(
    'I go down to the kitchen, along the passage, and down the stairs. I have one hand on the wall the whole way.',
  );
  aYear(turn, 'runkitchen');
};

/** At eleven o'clock. The candles burn, and nothing has happened yet but a noise. */
const atEleven: Here[] = [
  {
    id: 'eleven-clock',
    area: areaOf('run', 'clock', 0),
    label: 'The clock. It is running away',
    kind: 'act',
    click: (turn) => {
      turn.vary('eleven-clock', [
        [
          'The minute hand goes round as I have seen the hand go that counts the seconds. The other one comes after it at a walk.',
          'I open the case, and take hold of the pendulum. It swings my arm from side to side, like a dog with the end of a rope, and has not noticed that I am there.',
        ],
        'I take hold of the pendulum, as one takes hold of a horse that has been gone for some time.',
      ]);
      aYear(turn);
    },
  },
  {
    id: 'eleven-shelf',
    area: areaOf('run', 'shelf', 0),
    label: 'My books',
    kind: 'look',
    click: (turn) =>
      turn.vary('eleven-shelf', [
        'There is a good deal in them about time. None of it is of any use to a man who has a clock that does this.',
        'Four hundred volumes, if nobody has borrowed one.',
      ]),
  },
  {
    id: 'eleven-window',
    area: areaOf('run', 'endWindow', 0),
    label: 'The end window. Put the blind up',
    kind: 'act',
    click: (turn) => {
      turn.vary('eleven-window', [
        'I let the blind up. Over the trees it is getting light. It is not yet five minutes past eleven.',
        'I let the blind up, and wait for it.',
      ]);
      aYear(turn);
    },
  },
  {
    id: 'eleven-inner',
    area: areaOf('run', 'innerDoor', 0),
    label: 'The old door, and the kitchen below',
    kind: 'go',
    click: down,
  },
  {
    id: 'eleven-cabinet',
    area: areaOf('run', 'cabinet', 0),
    label: 'Cabinet',
    kind: 'look',
    click: (turn) => turn.say('There is nothing in it. I have never been so sure of anything in this room.'),
  },
  {
    id: 'eleven-mirror',
    area: areaOf('run', 'mirror', 0),
    label: 'The mirror',
    kind: 'look',
    click: (turn) =>
      turn.vary('eleven-mirror', [
        'The room, and two candles, and my chair by the table. I stand a little too far to one side to be in it.',
        'I take a step to the left. It is a very old glass.',
      ]),
  },
  {
    id: 'eleven-hearth',
    area: areaOf('run', 'hearth'),
    label: 'The fire',
    kind: 'look',
    click: (turn) =>
      turn.vary('eleven-hearth', [
        'Hester banked it up before she went to bed. It is meant to last until the morning. I believe that it was a fair estimate.',
        'It burns very straight. There is no draught at all. Whatever it is, it has not come in by a door.',
      ]),
  },
  {
    id: 'eleven-side-window',
    area: areaOf('run', 'sideWindow', 20),
    label: 'My candles, in the new pane',
    kind: 'look',
    click: (turn) => turn.say('Two and two. It is not that, this time.'),
  },
  {
    id: 'eleven-garden-door',
    area: areaOf('run', 'gardenDoor'),
    label: 'The garden door',
    kind: 'look',
    click: (turn) =>
      turn.vary('eleven-garden-door', [
        'Shut, and shored up, and bolted. I have not forgotten anything. It did not want to come in by the door.',
        'Three bolts, three boards, two props, one stone. I shall miss it, I think.',
      ]),
  },
  ...dog,
  {
    id: 'eleven-table',
    area: areaOf('run', 'table', 0),
    label: 'The candles, and the table under them',
    kind: 'look',
    click: (turn) =>
      turn.vary('eleven-table', [
        'They stand as straight as if they had been ruled. There is nobody here but me.',
        'Two new candles. I should have said that they would last until four.',
      ]),
  },
  {
    id: 'eleven-diary',
    area: areaOf('run', 'diary', 0),
    label: 'My diary',
    kind: 'look',
    click: (turn) => turn.cue('journal'),
  },
  {
    id: 'eleven-chair',
    area: areaOf('run', 'armchair', 0),
    label: 'My chair',
    kind: 'look',
    click: (turn) =>
      turn.vary('eleven-chair', [
        'I have just got up out of it. From behind it looks as if somebody were still sitting there. It is the cushion.',
        'I have the feeling that I have forgotten something in it. It will be my spectacles.',
      ]),
  },
];

const window = (turn: HouseTurn): void => {
  const { flags } = turn.state;
  turn.vary(
    `run-window-${ageOf(flags)}`,
    {
      1: [
        'I stand at the window. The sun comes up between the trees like a ball that somebody has thrown, and the shadows of the trees go round them, as the hands do round the clock.',
        'The moon comes after it, as if it wanted to ask it something.',
      ],
      2: [
        'I stand at the window. The sun has a tail now. The stars are not dots any more, but scratches. The trees breathe in, and are green, and breathe out.',
        'Down in the garden a wall falls over, and there is a path, and then there is no path.',
      ],
      3: [
        'I stand at the window. There are no trees. I did not see them being cut down. There is a stripe of fire from one side of the sky to the other, and it trembles.',
        'I look for the village. I was never fond of it. I look for it for a good while.',
      ],
      4: [
        'I stand at the window. The river of fire swings out to the south, and comes back, like something on the end of a string. Each time is a year.',
        'The ground has come nearer. It lies just under the sill, and it is the colour of a lion.',
      ],
      5: [
        'I stand where the window was. There is ground, and there is sky, and there is a light that goes to and fro. Nobody has had any use for any of it for a long time.',
        'I try to think who was the last one. I do not mean in this house.',
      ],
    }[ageOf(flags)],
  );
  aYear(turn);
};

const SHUT =
  'It is shut, and behind it the passage is full of stones. What I have not fetched from down there by now, I shall not fetch.';

/** While the years run. Everything that he does in here costs one of them, and everything that he looks at is free. */
const inTheRun: Here[] = [
  {
    id: 'run-wire',
    when: ({ flags }) => flags.years >= BREAKS && flags.bellWire !== 'taken',
    area: areaOf('run', 'wire', 0),
    label: 'A green wire, where the plaster was',
    kind: 'take',
    click: (turn) => {
      const { bellWire, wireEnd } = turn.state.flags;
      if (wireEnd === 'free') {
        turn.cue('wire-out');
        takeWire(
          turn,
          'It is the bell wire. It was copper once, and as bright as hair. I pull, and it comes, and goes on coming, yard after yard, out of the whole house.',
        );
      } else if (bellWire === 'pulled')
        turn.say(
          'It is fast at the other end, down in the kitchen, and there is no way to the kitchen any more. It would have to have been let go of there. Or cut here.',
        );
      else {
        turn.set({ bellWire: 'pulled' });
        turn.say('It is the bell wire. It is green all over, and quite sound. I take hold of it, and pull.');
        turn.cue('bell-in-the-dead-house');
        turn.tell('Somewhere under the stones, where the kitchen was, a bell rings.');
        turn.say(
          'It sounds just as it did. I stand and listen. Nobody comes. It is the bell that one rings when one wants somebody to come.',
          'And it holds on to the wire. It was I who hung it there, and I did it properly.',
        );
        aYear(turn);
      }
    },
    use: {
      scissors: (turn) => {
        turn.cue('snip');
        takeWire(
          turn,
          'I cut it under the ceiling, and again by the door. Hester\u2019s scissors go through copper as if it were thread. There are three yards of it, and it is as soft as string.',
        );
      },
      'dog-ring': (turn) =>
        turn.say(
          'That would be a good thing to hang on a wire. First I want the wire, and then something to hang it from.',
        ),
      weight: (turn) => turn.say('There is nothing up there that I want to knock down.'),
    },
  },
  {
    id: 'run-clock',
    area: areaOf('run', 'clock', 0),
    label: 'The clock',
    kind: 'look',
    click: (turn) => turn.go({ view: 'runclock' }),
    use: Object.fromEntries(
      ['scissors', 'bell-wire', 'dog-ring', 'weight'].map((item) => [
        item,
        (turn: HouseTurn) => {
          turn.go({ view: 'runclock' });
          turn.say('I go up to it first, and look where it ought to go.');
        },
      ]),
    ),
  },
  {
    id: 'run-shelf',
    when: between(1, 6),
    area: areaOf('run', 'shelf', 0),
    label: 'My books',
    kind: 'look',
    click: (turn) =>
      turn.vary(years(turn.state) < 3 ? 'run-shelf' : 'run-shelf-old', [
        years(turn.state) < 3
          ? 'The backs of them get paler while I look. The red ones are first.'
          : 'They lean on one another. I take one down, and have only the covers in my hand, and then not those. It was about the soul.',
        years(turn.state) < 3
          ? 'I can read the titles as long as it is day. That is not long enough for some of them.'
          : 'The worms have been through them, from the first volume to the last. They are better read than I.',
      ]),
  },
  {
    id: 'run-shelf-fallen',
    when: between(7, 8),
    area: areaOf('run', 'ruinedShelf', 0),
    label: 'What is left of my books',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Boards, and a little leather. One of them has kept its clasp. I put it straight, for the sake of order.',
      ),
  },
  {
    id: 'run-window',
    area: areaOf('run', 'endWindow', 0),
    label: 'The end window. Stand there, and let it go by',
    kind: 'act',
    click: window,
  },
  {
    id: 'run-inner',
    when: between(1, BREAKS - 1),
    area: areaOf('run', 'innerDoor', 0),
    label: 'The old door, and the kitchen below',
    kind: 'go',
    click: down,
  },
  {
    id: 'run-inner-shut',
    when: between(BREAKS, 8),
    area: areaOf('run', 'innerDoor', 0),
    label: 'The old door',
    kind: 'look',
    click: (turn) =>
      turn.vary('run-inner-shut', [
        years(turn.state) < 6
          ? 'I can hear it behind there. The passage is coming down, one stone at a time. I shall not go that way again.'
          : SHUT,
        SHUT,
      ]),
  },
  {
    id: 'run-inner-gone',
    when: ({ flags }) => flags.years >= 9,
    area: areaOf('run', 'innerDoor', 0),
    label: 'Where the old door was',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Stones, up to the lintel. Behind them there was a passage, and stairs, and somebody asleep at the top of them.',
      ),
  },
  {
    id: 'run-cabinet',
    area: areaOf('run', 'cabinet', 0),
    label: ({ flags }) => (flags.years < 9 ? 'Cabinet' : 'Where the cabinet was'),
    kind: 'look',
    click: (turn) => {
      if (years(turn.state) >= 9)
        turn.say('A hollow in the wall, as the builders left it. Somebody will have to put a cabinet in.');
      else
        turn.vary('run-cabinet', [
          'The door of it has swung open. There is still nothing in it, and more of it every year.',
          'It opens and shuts a little, with the seasons.',
        ]);
    },
  },
  {
    id: 'run-mirror',
    when: between(1, 2),
    area: areaOf('run', 'mirror', 0),
    label: 'The mirror',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'The whole sky goes through it, from the right to the left. I can not look into it. It is like looking into a lamp.',
      ),
  },
  {
    id: 'run-mirror-grey',
    when: (s) => between(3, 8)(s) && s.flags.glass === 'dusty',
    area: areaOf('run', 'mirror', 0),
    label: 'The mirror, grey with dust. Wipe it',
    kind: 'act',
    click: wipe,
  },
  {
    id: 'run-mirror-wiped',
    when: (s) => between(3, 8)(s) && s.flags.glass === 'wiped',
    area: areaOf('run', 'mirror', 0),
    label: 'The mirror',
    kind: 'look',
    click: (turn) =>
      turn.vary('run-mirror-wiped', [
        'The room is in it, and the light goes to and fro in the room. I stand right in front of it. I have a good mind to knock.',
        'It is the dust, I dare say. There is some left in the corners.',
      ]),
  },
  {
    id: 'run-mirror-gone',
    when: ({ flags }) => flags.years >= 9,
    area: areaOf('run', 'mirror', 0),
    label: 'Where the mirror was',
    kind: 'look',
    click: (turn) =>
      turn.say('A paler place on the stones, and then not that either. I was never in it very much.'),
  },
  {
    id: 'run-hearth',
    area: areaOf('run', 'hearth'),
    label: 'The hearth',
    kind: 'look',
    click: (turn) =>
      turn.vary(years(turn.state) < 5 ? 'run-hearth' : 'run-hearth-old', [
        years(turn.state) < 5
          ? 'It has gone out. It went out in the first night, and nobody has raked it since.'
          : 'The fender is a red line on the floor. I push it with my foot, and my foot goes through it. It was good iron.',
        years(turn.state) < 5
          ? 'There is a swallow\u2019s nest in the chimney. There was one. There is one again.'
          : 'Stone keeps, and brass keeps, after a fashion. Iron goes like sugar.',
      ]),
  },
  {
    id: 'run-side-window',
    area: areaOf('run', 'sideWindow', 20),
    label: 'The side window',
    kind: 'look',
    click: (turn) =>
      turn.vary('run-side-window', [
        'Nothing looks in. It is the first time since October. I suppose that it has had to go as well, in the end, or that it did not care to wait.',
        'Light, and sand. I find that I look for the two lights all the same.',
      ]),
  },
  {
    id: 'run-garden-door',
    area: areaOf('run', 'gardenDoor'),
    label: ({ flags }) => (flags.years < 9 ? 'The garden door' : 'Where the garden door was'),
    kind: 'look',
    click: (turn) => {
      if (years(turn.state) >= 9)
        turn.vary('run-garden-door-gone', [
          'It is open. There is nothing in it at all, neither a door nor anybody who wants to come in by it. I held that shut for a whole autumn.',
          'I could go out. I look at it from here. I have seldom seen a place to which I wanted to go less.',
        ]);
      else
        turn.vary('run-garden-door', [
          'It holds. I had wondered how long it would, and now I can see it. It is longer than I should have asked for.',
          'The bolts have gone into the wood, and the wood has gone into the wall. Nobody will open that again. It is a pity that there is nobody to tell.',
        ]);
    },
  },
  ...dog,
  {
    id: 'run-ashes',
    when: (s) => dogIsDust(s.flags) && s.flags.collar === 'on',
    area: areaOf('run', 'ashes', 0),
    label: 'A little heap where Argus lay',
    kind: 'take',
    click: (turn) => {
      turn.set({ collar: 'dust' });
      turn.give('dog-ring');
      turn.cue('ring-off');
      turn.say(
        'It is fine, and grey, and there is hardly anything of it. The strap has gone, and the buckle has gone.',
        'In the middle of it lies the ring from his collar. It is brass, and all that it has done is to go a little dull. I rub it on my sleeve, and it is as he wore it.',
        'I ask him to excuse me.',
      );
      aYear(turn);
    },
  },
  {
    id: 'run-ashes-empty',
    when: (s) => dogIsDust(s.flags) && s.flags.collar !== 'on',
    area: areaOf('run', 'ashes', 0),
    label: 'A little heap where Argus lay',
    kind: 'look',
    click: (turn) =>
      turn.vary('run-ashes-empty', [
        turn.state.flags.collar === 'alive'
          ? 'He lifted his chin for me. I go round the place, when I go by.'
          : 'I have swept it together with my hand. He never liked to have his things lying about.',
        'I go round it.',
      ]),
  },
  {
    id: 'run-table',
    when: between(1, 6),
    area: areaOf('run', 'table', 0),
    label: 'The table. I could put my head down on it',
    kind: 'look',
    click: (turn) => turn.talk('rest'),
  },
  {
    id: 'run-dust',
    when: ({ flags }) => flags.years >= 7,
    area: areaOf('run', 'dust', 0),
    label: 'The dust. It looks soft',
    kind: 'look',
    click: (turn) => turn.talk('rest'),
  },
  {
    id: 'run-diary',
    when: between(1, 6),
    area: areaOf('run', 'diary', 0),
    label: 'My diary',
    kind: 'look',
    click: (turn) => turn.cue('journal'),
  },
  {
    id: 'run-page',
    when: ({ flags }) => flags.years >= 9,
    area: areaOf('run', 'page', 0),
    label: 'My diary. It lies open',
    kind: 'look',
    click: (turn) => turn.cue('journal'),
  },
  {
    id: 'run-chair',
    when: between(1, 6),
    area: areaOf('run', 'armchair', 0),
    label: 'My chair, and my coat over it',
    kind: 'look',
    click: (turn) =>
      turn.vary(years(turn.state) < 3 ? 'run-chair' : 'run-chair-old', [
        years(turn.state) < 3
          ? 'Somebody has put my coat over it, and pulled it up. I know the coat. I thought that I had it on.'
          : 'It has sunk in on itself, and the coat has sunk with it. One of the sleeves lies along the arm of it. I do not go round to the other side.',
        years(turn.state) < 3
          ? 'It has been tucked in on both sides, as one does it for somebody who is not to be woken. I have a great deal to do. I do not go round to the other side.'
          : 'No. I shall look at everything else in here first.',
      ]),
  },
  {
    id: 'run-mound',
    when: ({ flags }) => flags.years >= 7,
    area: areaOf('run', 'mound', 0),
    label: 'Where my chair was',
    kind: 'look',
    click: (turn) =>
      turn.vary('run-mound', [
        'The chair has gone. There is something long there, under the dust. It will be the chair.',
        'Chairs are not as long as that. I go back to the clock.',
      ]),
  },
];

function takeWire(turn: HouseTurn, how: string): void {
  turn.set({ bellWire: 'taken' });
  turn.give('bell-wire');
  turn.say(how);
  aYear(turn);
}

function wipe(turn: HouseTurn): void {
  turn.set({ glass: 'wiped' });
  turn.cue('wipes');
  turn.vary('wipes', [
    [
      'I rub a hole in the dust with my sleeve. There is the room, and the window, and the light going over the floor.',
      'I am not in it. I move my hand. I do it several times.',
      'And there is my chair, from in front, with the coat over it. I breathe on that place, and rub it dirty again.',
    ],
    'I rub a hole in the dust. The room is there, and I am not. This time I leave out the corner with the chair.',
  ]);
  aYear(turn);
}

/** It stands still, and it is far too late. He goes round it once more. There is hardly anything left to go round. */
const atTheEnd: Here[] = [
  {
    id: 'end-clock',
    area: areaOf('run', 'clock', 0),
    label: 'The clock',
    kind: 'look',
    click: (turn) => turn.go({ view: 'runclock' }),
  },
  {
    id: 'end-sun',
    area: areaOf('run', 'endWindow', 0),
    label: 'The sun',
    kind: 'look',
    click: (turn) =>
      turn.vary('end-sun', [
        'It stands on the edge of the world, and does not go under. It is red, and so large that it ought to make a noise. One can look straight into it. It is no warmer than a picture of a fire.',
        'I have waited for it to set. I do not know how long. There is nothing here to measure it by. I have seen to that.',
      ]),
  },
  {
    id: 'end-inner',
    area: areaOf('run', 'innerDoor', 0),
    label: 'Where the old door was',
    kind: 'look',
    click: (turn) => turn.say('I call her once more. It does not even come back to me.'),
  },
  {
    id: 'end-cabinet',
    area: areaOf('run', 'cabinet', 0),
    label: 'Where the cabinet was',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'The wall is still here. Whoever built it meant it. I should like to know what they were afraid of.',
      ),
  },
  {
    id: 'end-hearth',
    area: areaOf('run', 'hearth'),
    label: 'The hearth',
    kind: 'look',
    click: (turn) => turn.say('I hold my hands out to it, from habit. I can not tell if they are cold.'),
  },
  {
    id: 'end-side-window',
    area: areaOf('run', 'sideWindow', 20),
    label: 'The side window',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'The same red, and the same ground. Nothing moves in it. Nothing has gone by there for longer than there have been windows.',
      ),
  },
  {
    id: 'end-garden-door',
    area: areaOf('run', 'gardenDoor'),
    label: 'Where the garden door was',
    kind: 'look',
    click: (turn) =>
      turn.vary('end-garden-door', [
        'I stand in the doorway. There is no garden, and there is no pit. It is flat, as far as one can see, and one can see to the end.',
        'There is not a track in it. Not of anything.',
      ]),
  },
  {
    id: 'end-dust',
    area: areaOf('run', 'dust', 0),
    label: 'The dust',
    kind: 'look',
    click: (turn) =>
      turn.vary('end-dust', [
        'I have gone to the clock, and to the window, and back, and the dust comes up to my knees. I look round for my tracks.',
        'There are none. It lies as smooth as if it had been ironed. There is only one place in it where it is not smooth.',
      ]),
  },
  {
    id: 'end-page',
    area: areaOf('run', 'page', 0),
    label: 'My diary',
    kind: 'act',
    click: (turn) => {
      const { found, sixteenthWritten } = turn.state.flags;
      if (sixteenthWritten) turn.cue('journal');
      else if (!found)
        turn.vary('end-page', [
          'It lies on top of the dust, and there is no dust on it. It is open at the page for today. I go over to it, and as I do so I look behind me, and I leave no tracks.',
          'I can not write yet. I have to be able to say who it is that writes. There is one place in here that I have not looked at.',
        ]);
      else {
        turn.say({
          speaker: 'In the margin',
          text: 'Write it down. As much as you can. I will see that it gets there.',
        });
        turn.set({ sixteenthWritten: true });
        turn.cue('write');
        turn.cue('journal');
      }
    },
  },
  {
    id: 'end-mound',
    area: areaOf('run', 'mound', 0),
    label: ({ flags }) => (flags.found ? 'Somebody, under a coat' : 'Where my chair was'),
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.found) {
        turn.vary('end-mound-again', [
          'She came down, and shook him by the shoulder, and called him, and he did not turn his head. Then she put the coat over him, and tucked it in. She did it on both sides.',
          'I do not turn him round. I know what he looks like. He looks as if somebody had just asked him something.',
        ]);
        return;
      }
      turn.set({ found: true });
      turn.say(
        'It is not the chair. It lies on its side, with its back to me, and its knees drawn up, as one lies when one is cold. The dust has gone over it like snow over a wall.',
        'A coat has been tucked round it. I can see the elbow. It has been mended, with grey wool, in small stitches.',
      );
      turn.cue('sinks-in');
      turn.tell(
        'I know that elbow. I got up out of that chair at eleven o\u2019clock, and I never looked round.',
      );
      turn.say('I look at my hands, to see who has been doing all this. It is not easy to say.');
    },
  },
];

const placed = (view: string, spots: Here[], here: (flags: HouseFlags) => boolean): Spot[] =>
  spots.map((spot) => ({ ...spot, view, when: (s) => here(s.flags) && (spot.when?.(s) ?? true) }));

/** From far to near, as in the room. */
export const studySpots: Spot[] = [
  ...placed('room', atEleven, evening),
  ...placed('run', inTheRun, running),
  ...placed('run', atTheEnd, ({ run }) => run === 'held'),
];
