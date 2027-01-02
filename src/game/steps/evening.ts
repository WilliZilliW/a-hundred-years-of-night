import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, State } from '../state';
import { studyArea } from './layout';
import { latch, onlyForAMinute, putBack, shutBolts } from './night';

type Spot = HotspotDef<HouseFlags>;
type Here = Omit<Spot, 'view'>;

/** The night before the 20th, by candle light. */
const evening: Here[] = [
  {
    id: 'eve-mirror',
    area: studyArea('room', 'mirror', 0),
    label: 'The mirror',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'I have a good look at him, since he is there. He holds the candle in the hand in which I hold it. I had wanted to be sure.',
      ),
  },
  {
    id: 'eve-clock',
    area: studyArea('room', 'clock', 0),
    label: (s) => (s.flags.wound ? 'The clock. It has been wound' : 'The clock'),
    kind: 'act',
    click: (turn) => {
      if (turn.state.flags.wound) {
        turn.vary('eve-clock-again', [
          'The weight hangs at the top, and it has the whole night before it. I do not touch the hand. I have seen where that leads.',
          'It goes as it always goes. It is the only thing in this house that has never been in a hurry since I let it alone.',
        ]);
        return;
      }
      turn.set({ wound: true });
      turn.cue('winds-clock');
      turn.say(
        'I wind it. That is all that I do to it these days. The weight goes up, as far as the mark that I have made in the case.',
        'By the morning it will have come down by a hand\u2019s breadth. It does that every night. One can neither hurry it, nor talk it out of it.',
      );
    },
  },
  {
    id: 'eve-shelf',
    area: studyArea('room', 'shelf', 0),
    label: 'Books',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'One of them stands out by a finger\u2019s width. Hester has had it, and has put it back as she puts back everything of mine, so that I shall see that she has had it. Tomorrow. I can not read tonight. The lines walk about.',
      ),
  },
  {
    id: 'eve-window',
    area: studyArea('room', 'endWindow', 0),
    label: 'The blind is down',
    kind: 'look',
    click: (turn) => turn.say('It is down, and it stays down. I know what there is to see. There is a path.'),
  },
  {
    id: 'eve-cabinet',
    area: studyArea('room', 'cabinet', 0),
    label: 'The cabinet',
    kind: 'look',
    click: (turn) => turn.say('Empty. What was in it is on the door, and that is where I like to see it.'),
  },
  {
    id: 'eve-garden-door',
    area: studyArea('room', 'gardenDoor', 0),
    label: 'The garden door',
    kind: 'act',
    click: latch,
  },
  {
    id: 'eve-wall',
    area: studyArea('room', ['markedStone', 'keyWall'], 0),
    label: 'The wall where the key was',
    kind: 'look',
    click: (turn) =>
      turn.say('A crack in the plaster. I have had everything out of this wall that was in it.'),
  },
  {
    id: 'eve-slit',
    area: studyArea('room', 'sideWindow', 12),
    label: 'The small window. There are stars in it',
    kind: 'look',
    click: (turn) =>
      turn.vary('eve-slit', [
        [
          'There are four stars between the bars. I count them. It is a clear night, and there will be frost.',
          'I count them again, and there are two. Then there are four.',
        ],
        'Four. I do not count them a second time.',
      ]),
  },
  {
    id: 'eve-hearth',
    area: studyArea('room', 'hearth', 0),
    label: 'The fire',
    kind: 'look',
    click: (turn) =>
      turn.say('It burns low. I have moved the fire-irons, so that they do not fall over on him.'),
  },
  {
    id: 'eve-door',
    area: studyArea('room', 'innerDoor', 0),
    label: 'The door to the passage',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It is ajar. She leaves it like that now, and I let her. She is asleep upstairs. I can hear that the whole house is.',
      ),
  },
  {
    id: 'eve-candles',
    area: studyArea('room', 'candleB', 14),
    label: 'The candles',
    kind: 'look',
    click: (turn) =>
      turn.say(
        turn.state.flags.latchLifted
          ? 'Two beads. It is standing on the step, then. It can stand there until the morning, for all I care.'
          : 'They burn quite straight. So it is not here yet. I have come to read them as other people read a letter.',
      ),
  },
  {
    id: 'eve-diary',
    area: studyArea('room', 'diary', 0),
    label: 'My diary',
    kind: 'look',
    click: (turn) => turn.cue('journal'),
  },
  {
    id: 'eve-heap',
    area: { x: 272, y: 812, w: 248, h: 112 },
    label: 'A little heap of grey dust',
    kind: 'look',
    click: (turn) =>
      turn.vary('eve-heap', [
        'I say good night to it. There is nobody here to hear that.',
        'He would have had something to say about that path.',
      ]),
  },
  {
    id: 'eve-chair',
    area: studyArea('room', 'theChair', 0),
    label: 'My chair. Only for a minute',
    kind: 'act',
    click: onlyForAMinute,
  },
];

const shut = ({ flags }: State): boolean => flags.undone < 6;

/** He has come to himself, and everything stands as his hands have left it. */
const standing: Here[] = [
  {
    id: 'undone-slit',
    area: studyArea('door', 'sideWindow', 0),
    label: 'The small window',
    kind: 'look',
    click: (turn) =>
      turn.say('Four stars, and they are others than before. I have been away for two hours and more.'),
  },
  {
    id: 'undone-door',
    area: studyArea('door', 'gardenDoor', 0),
    label: (s) => (shut(s) ? 'The garden door. It is bolted' : 'The garden door. Nothing holds it'),
    kind: 'look',
    click: (turn) =>
      turn.say(
        shut(turn.state)
          ? 'Three bolts. That is how it was on the first night, and I know how far that goes.'
          : 'It stands in its frame, and that is all that it does. I lay my hand flat on it. There is nobody leaning on the other side. It was not necessary.',
      ),
  },
  {
    id: 'undone-boards',
    area: studyArea('door', 'spareProps', 20),
    label: 'Three boards and two props, against the wall',
    kind: 'act',
    click: (turn) => {
      if (shut(turn.state)) putBack(turn);
      else turn.say('The bolts first. Then that.');
    },
  },
  {
    id: 'undone-bolts',
    area: studyArea('door', 'bolts', 12),
    label: (s) => (shut(s) ? 'Three bolts, home' : 'Three bolts, drawn'),
    kind: 'act',
    click: (turn) => {
      if (shut(turn.state))
        turn.say(
          'They are home, all three of them. I push at each once more, like somebody who has left the gas on.',
        );
      else shutBolts(turn);
    },
  },
];

const during =
  (view: string, steps: HouseFlags['steps']) =>
  (spot: Here): Spot => ({
    ...spot,
    view,
    when: (s) => s.flags.steps === steps && (spot.when?.(s) ?? true),
  });

export const eveningSpots: Spot[] = [
  ...evening.map(during('room', 'evening')),
  ...standing.map(during('door', 'standing')),
];
