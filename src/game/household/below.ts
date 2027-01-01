import type { HotspotDef } from '../../engine/core/types';
import { areaOf as kitchenArea } from '../kitchen/layout';
import { type HouseFlags, type HouseTurn, inChapter, type State } from '../state';
import { areaOf as studyArea } from '../study/layout';
import { standAside, wakeHer } from './night';

type Spot = HotspotDef<HouseFlags>;

/** The second night, in the rooms that he knows. She was asleep, and the words are what she found in the morning. */
const second = (spot: Spot): Spot => ({
  ...spot,
  variants: ['now'],
  when: (s) => inChapter(6)(s) && s.flags.watch === 'second' && (spot.when?.(s) ?? true),
});
const watched = ({ flags }: State) => flags.hester === 'stairs';

/** Somewhere that is not in front of the back door. */
const aside =
  (id: string, lines: string[]) =>
  (turn: HouseTurn): void => {
    if (watched(turn.state)) standAside(turn);
    else turn.vary(`morning-${id}`, lines);
  };

function backDoor(turn: HouseTurn): void {
  if (watched(turn.state)) {
    turn.vary('back-hand', [
      'He put his hand on the bolts again. I lifted the poker. I would have used it, and I think that it knew.',
      'I said it once more: Come away from there. He stood between me and the door, and I could see nothing but his back.',
    ]);
    return;
  }
  const { backDoor: now } = turn.state.flags;
  if (now === 'ajar') {
    turn.cue('door-on-bag');
    turn.vary('on-bag', [
      'He had put his shoulder to it. It had shut as far as my bag, and no further. I found the dent in the morning.',
      'It had been pushed from both sides. One can see that on a bag.',
    ]);
  } else if (now === 'shut') {
    turn.set({ backDoor: 'outer' });
    turn.cue('two-bolts');
    turn.say('The top one and the bottom one. They were as far home as he could get them.');
    turn.cue('leans-on-it');
    turn.tell(
      'Something had leaned on it from outside, along the whole height of it, and had taken its time.',
    );
    turn.say('I have seen the wood round those two bolts since. They would not have held until morning.');
  } else
    turn.vary('middle-bolt', [
      'The middle one sticks. It has stuck for eleven years, and he has been meaning to see to it. There was skin on it in the morning, and it was his.',
      'He had no more strength than a kitten. A kitten does not move that bolt dry.',
    ]);
}

const downstairs: Spot[] = [
  // From far to near.
  {
    id: 'kitchen-hearth',
    view: 'kitchen',
    area: kitchenArea('kitchen', 'hearth'),
    label: (s) => (watched(s) ? 'The hearth, on the other side of the kitchen' : 'The hearth'),
    kind: 'act',
    click: aside('hearth', [
      'It had been made up in the night, and not by me. He had put the log in the wrong way round.',
      'The pans hung as I had left them.',
    ]),
  },
  {
    id: 'kitchen-wall',
    view: 'kitchen',
    area: kitchenArea('kitchen', 'whiteWall', 0),
    label: 'The wall, with my birthday on it',
    kind: 'look',
    click: aside('wall', [
      'Many happy returns. I have read that line every day for eighteen days. It is in his hand, and it is not like him.',
    ]),
  },
  {
    id: 'kitchen-buttery',
    view: 'kitchen',
    area: kitchenArea('kitchen', 'butteryDoor', 0),
    label: 'The buttery. It is barred',
    kind: 'look',
    click: aside('buttery', [
      'The bar was where it should be. I do not keep fat in there, because of the mice.',
    ]),
  },
  {
    id: 'kitchen-cellar',
    view: 'kitchen',
    area: kitchenArea('kitchen', 'cellarDoor', 0),
    label: 'The cellar door',
    kind: 'look',
    click: aside('cellar', [
      'Locked. He had the key with him when he went out on the 19th, and he had not got it when he came home.',
      'I have put the flour bin in front of it, and taken it away again. One has to have bread.',
    ]),
  },
  {
    id: 'kitchen-dresser',
    view: 'kitchen',
    area: kitchenArea('kitchen', 'dresser', 0),
    label: 'The dresser',
    kind: 'look',
    click: aside('dresser', [
      'All the drawers were shut, and all the spoons lay with their bowls the same way. I do not lay them like that.',
      'There is no grease on my dresser, and there never has been.',
    ]),
  },
  {
    id: 'up-to-study',
    view: 'kitchen',
    when: (s) => !watched(s),
    area: kitchenArea('kitchen', 'steps', 0),
    label: 'The stairs, to his study',
    kind: 'go',
    click: (turn) => turn.go({ view: 'room' }),
  },
  {
    id: 'me-stairs',
    view: 'kitchen',
    when: watched,
    area: kitchenArea('kitchen', 'steps', 0),
    label: 'Me, with the poker',
    kind: 'look',
    click: (turn) =>
      turn.vary('me-stairs', [
        'He took a step towards me. I said: Not one more. He stopped at once. My brother would have come on, and explained himself.',
        'I was not afraid of his face. I was afraid of where he was standing.',
      ]),
  },
  {
    id: 'back-door',
    view: 'kitchen',
    area: kitchenArea('kitchen', 'backDoor'),
    label: ({ flags }) =>
      ({
        ajar: 'The back door. I had left it ajar',
        shut: 'The back door. Nothing holds it',
        outer: 'The back door. The middle bolt sticks',
        home: 'The back door, and his hand on the bolts',
      })[flags.backDoor],
    kind: 'act',
    click: backDoor,
    use: {
      fat: (turn) => {
        const { backDoor: now } = turn.state.flags;
        if (now === 'outer') wakeHer(turn);
        else if (now === 'shut') backDoor(turn);
        else turn.say('There was fat on the edge of the door. That was before he had thought of the bag.');
      },
    },
  },
  {
    id: 'her-bag-ajar',
    view: 'kitchen',
    when: ({ flags }) => flags.backDoor === 'ajar',
    area: { x: 1478, y: 660, w: 140, h: 136 },
    label: 'My bag. It stands in the door',
    kind: 'act',
    click: (turn) => {
      turn.set({ backDoor: 'shut' });
      turn.cue('bag-drags');
      turn.tell('He had pulled my bag in, and the door had gone shut. There was nothing to hold it but him.');
      turn.say(
        'It has the flat-iron in it. He could hardly lift a spoon at the time. I do not know how he did it.',
      );
    },
  },
  {
    id: 'her-bag-in',
    view: 'kitchen',
    when: ({ flags }) => flags.backDoor !== 'ajar',
    area: kitchenArea('kitchen', 'bag'),
    label: 'My bag',
    kind: 'act',
    click: (turn) => {
      if (watched(turn.state))
        turn.vary('bag-to-me', [
          'He pushed my bag over the floor to me with his foot. I did not understand it. He was still standing in front of the door.',
          'I had my bag. What I did not have was the way out.',
        ]);
      else
        turn.vary('bag-in', [
          'I have turned it since, so that one does not see that side of it.',
          'He had not opened it. I had laid a hair across the clasp. I am not proud of that.',
        ]);
    },
  },
  {
    id: 'kitchen-table',
    view: 'kitchen',
    area: kitchenArea('kitchen', 'table', 0),
    label: 'The table',
    kind: 'look',
    click: aside('table', [
      'The butter dish had been opened. There was no butter in it. I had used the last of it on the Sunday.',
      'A slice had been cut off the loaf, very straight, and not eaten.',
    ]),
  },
  {
    id: 'argus-back-door',
    view: 'kitchen',
    area: { x: 1604, y: 752, w: 150, h: 122 },
    label: 'Argus',
    kind: 'look',
    click: (turn) => {
      if (watched(turn.state))
        turn.say('Argus was lying across his feet. I saw that, and I ought to have thought about it.');
      else
        turn.vary('argus-hoarse', [
          'He had torn up a yard of the matting in front of the door. He was hoarse for a week.',
          'There were hairs of his on the bolts. He must have been helping.',
        ]);
    },
  },
];

const study: Spot[] = [
  {
    id: 'goose-fat',
    view: 'room',
    when: ({ flags }) => flags.fat === 'study',
    area: studyArea('room', 'fatPot'),
    label: 'My pot of goose fat',
    kind: 'take',
    click: (turn) => {
      turn.set({ fat: 'carried' });
      turn.give('fat');
      turn.cue('take-pot');
      turn.say(
        'The pot was gone from the study in the morning. I found it on the kitchen floor, with the mark of two fingers in it.',
      );
    },
  },
  {
    id: 'down-to-kitchen',
    view: 'room',
    area: studyArea('room', 'innerDoor'),
    label: 'The door, and down to my kitchen',
    kind: 'go',
    click: (turn) => turn.go({ view: 'kitchen' }),
  },
  {
    id: 'his-clock',
    view: 'room',
    area: studyArea('room', 'clock', 0),
    label: 'His clock',
    kind: 'act',
    click: (turn) =>
      turn.vary('his-clock', [
        'There were finger-marks on the glass in the morning. He had had his hands on the weights. They had not gone up an inch, and I thank God for that fever.',
        'I do not like that clock. I liked it even less when I saw that it had been asked.',
      ]),
  },
  {
    id: 'his-diary',
    view: 'room',
    area: studyArea('room', 'diary'),
    label: 'His diary',
    kind: 'act',
    click: (turn) => {
      turn.cue('pen-far');
      turn.vary('his-diary', [
        'There was a new line in the margin of his diary in the morning, and the ink was hardly dry. The hand is not his. It is not mine. It is a better hand than either.',
        'The last page breaks off in the middle of a word. Somebody had laid the pen down beside it, very straight.',
      ]);
    },
  },
  {
    id: 'his-blind',
    view: 'room',
    area: studyArea('room', 'endWindow', 0),
    label: 'The blind. I know that one',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'When he sits there and does not answer, I run it up a hand\u2019s breadth, to see his face. Then I shut the door quietly. He thinks that the house does it.',
      ),
  },
  {
    id: 'his-door',
    view: 'room',
    area: studyArea('room', 'gardenDoor'),
    label: 'The garden door, with half a wood nailed over it',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'That one held. It has held since the first night. It is the only thing in this house that is mended properly.',
      ),
  },
  {
    id: 'his-cabinet',
    view: 'room',
    area: studyArea('room', 'cabinet', 0),
    label: 'The cabinet',
    kind: 'look',
    click: (turn) =>
      turn.say('It stood open. There is nothing in it. I have dusted nothing in it since October.'),
  },
  {
    id: 'his-hearth',
    view: 'room',
    area: studyArea('room', 'hearth'),
    label: 'The fire. I keep it in, for the books',
    kind: 'look',
    click: (turn) => turn.say('There were two logs fewer in the basket, and the rug had been put straight.'),
  },
  {
    id: 'his-chair',
    view: 'room',
    area: studyArea('room', 'armchair', 0),
    label: 'His chair',
    kind: 'look',
    click: (turn) =>
      turn.say('There was a hollow in the seat, and it was warm. He had sat there, or it had.'),
  },
];

export const kitchenSpots = downstairs.map(second);
export const studySpots = study.map(second);
