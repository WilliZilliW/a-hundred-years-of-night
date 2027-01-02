import { apart } from '../../engine/core/apart';
import type { HotspotDef } from '../../engine/core/types';
import { areaOf } from '../kitchen/layout';
import { type HouseFlags, type HouseTurn, inChapter, type State, since } from '../state';
import { goDown } from './below';
import { sealed } from './state';

type Spot = HotspotDef<HouseFlags>;

/** The basin stands on the kitchen floor until she has no more use for it. In the end it is gone a hundred years on as well. */
export const basinStands = ({ variant, flags }: State): boolean =>
  flags.chapter === 3 &&
  ((variant === 'now' && flags.basinMet && !flags.quiet) || (variant === 'later' && !sealed(flags)));

const third = inChapter(3);
const stones = ({ flags }: State) => flags.lid === 'held';

/** The next evening. Whatever the second one left behind is put in one order here. */
export function openThird(turn: HouseTurn): void {
  turn.cue('page-turns');
  turn.set({ chapter: 3, blind: 1, breath: 'gone', wentAway: true });
  turn.go({ view: 'room', variant: 'now' });
  turn.cue('page-opens');
  turn.tell('I have slept until dark again. That makes two days that I have only heard about.');
  turn.cue('knock-far');
  turn.tell(
    'Something knocks. It is not the garden door, and it is not the back door. It is below both of them.',
    'Three times. Then it stops, as one stops to hear whether anybody is at home.',
  );
}

/** He comes down to the kitchen from the study, on the third evening. */
export function comeDownThird(turn: HouseTurn): void {
  const { flags } = turn.state;
  if (sealed(flags) && !flags.quiet) {
    listen(turn);
    return;
  }
  if (flags.basinMet) {
    turn.go({ view: 'kitchen' });
    return;
  }
  turn.set({ basinMet: true });
  turn.go({ view: 'kitchen' });
  turn.tell('Hester has stood the big basin in the middle of the kitchen floor. It is full of water.');
  turn.cue('knock-below');
  turn.tell('It knocks under the flags, and a ring runs out over the water, from the middle to the edge.');
}

/** Nothing answers her. That is the whole of it. */
function listen(turn: HouseTurn): void {
  turn.go({ view: 'kitchen' });
  turn.tell('The water in the basin is as flat as a plate.');
  turn.say({
    speaker: 'Hester',
    text: 'It stopped a while ago. I have been waiting to see whether it meant it.',
  });
  turn.cue('heel');
  turn.tell('She brings her heel down on the flags, twice, like a landlady.');
  turn.cue('nothing-answers');
  turn.tell(
    'We listen. Argus listens. A log settles in the fire, and all three of us look at it.',
    'Nothing answers.',
  );
  turn.cue('basin-emptied');
  turn.set({ quiet: true });
  turn.go({ view: 'kitchen' });
  turn.say('She gets up, and fills the kettle out of the basin.', {
    speaker: 'Hester',
    text: 'It is perfectly good water. Go up and write it down.',
  });
}

/** What happens when he comes home from another time. It never goes further than this. */
export function comeHomeThird(turn: HouseTurn): void {
  const { flags } = turn.state;
  turn.set({ blind: 1 });
  turn.go({ variant: 'now', view: 'room' });
  if (flags.quiet) {
    turn.vary('home-quiet', [
      'Tonight, and not a sound in the house that has no business there.',
      'Tonight.',
    ]);
    return;
  }
  if (sealed(flags)) {
    turn.vary('home-sealed', [
      [apart('Tonight. I stand with my hand on the clock, and wait for it to knock.'), apart('It does not.')],
      'Tonight. It does not knock.',
    ]);
    return;
  }
  if (flags.pair === 'held' || flags.ring) {
    turn.cue('knock-unsure');
    turn.vary('knocks-less', [
      apart('It knocks. But it has to feel about for the place first. There is one place fewer.'),
      apart('It knocks. It is not so sure of itself as it was.'),
    ]);
    return;
  }
  // The number that is heard goes with the number that he writes down.
  const before = turn.state.counts.knocks ?? 0;
  turn.cue(before === 0 ? 'knock-four' : before === 1 ? 'knock-five' : 'knock-six');
  turn.vary('knocks', [
    apart('Tonight. It knocks below me, four times.'),
    apart('Five times. It can count.'),
    apart('Six.'),
    apart('It knocks. I have stopped counting. It has not.'),
  ]);
}

function cellarDoor(variant: 'before' | 'now' | 'later', label: string): Spot {
  return {
    id: `to-cellar-${variant}`,
    view: 'kitchen',
    variants: [variant],
    when: third,
    area: areaOf('kitchen', 'cellarDoor'),
    label,
    kind: 'go',
    click: goDown,
  };
}

/** What the third evening adds to the kitchen. */
export const aboveSpots: Spot[] = [
  cellarDoor('now', 'Cellar door. The key is in my pocket'),
  cellarDoor('before', 'Cellar door, with a cross on it'),
  cellarDoor('later', 'Cellar door'),
  {
    id: 'basin',
    view: 'kitchen',
    variants: ['now'],
    when: basinStands,
    area: areaOf('kitchen', 'basin'),
    label: 'Basin of water',
    kind: 'look',
    click: (turn) =>
      turn.vary('basin', [
        'The rings begin in the middle, where nothing has touched the water, and run out to the edge.',
        'I put my finger in, and take it out again. My ring and the other one go through each other without a word.',
      ]),
  },
  {
    id: 'basin-later',
    view: 'kitchen',
    variants: ['later'],
    when: basinStands,
    area: areaOf('kitchen', 'basin'),
    label: 'Basin',
    kind: 'look',
    click: (turn) =>
      turn.vary('basin-later', [
        'Hester\u2019s basin. It has been dry for a very long time. There is dust in it, and there are rings in the dust.',
        'It stands where she put it. Nobody ever took it away. I do not like to think why.',
      ]),
  },
  {
    id: 'dog-resting',
    view: 'kitchen',
    variants: ['now'],
    when: third,
    area: areaOf('kitchen', 'dogResting', 6),
    label: 'Argus',
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.quiet)
        turn.say('His chin is on the floor, and his eyes are open. Nobody has told him that it is over.');
      else
        turn.vary('dog-resting', [
          'Argus has his chin flat on the floor. He is listening with the whole of his jaw.',
          'I say his name. He moves one eye.',
        ]);
    },
  },
  {
    id: 'point',
    view: 'kitchen',
    variants: ['before'],
    when: (s) => since(2)(s) && s.flags.chapter < 11 && s.flags.chisel !== 'carried',
    area: areaOf('kitchen', 'point'),
    label: 'Mason\u2019s point and mallet',
    kind: 'take',
    click: (turn) => {
      const { chisel, leanSeen } = turn.state.flags;
      if (chisel === 'returned')
        turn.say(
          'They are back on the boards, side by side. There is fine grey dust on the one, and a split in the head of the other. Albert will be blamed for it.',
        );
      else if (!stones(turn.state))
        turn.say(
          'They have cut the holes for the bars with these. The holes are good. I have no quarrel with the holes.',
        );
      else {
        turn.set({ chisel: 'carried' });
        turn.give('chisel');
        turn.cue('take-chisel');
        turn.say(
          'A steel point as long as my hand, and a mallet to go with it. They have cut the holes for the bars with these.',
          leanSeen
            ? 'I put them under my coat. They will be back before the tea is cold. It never is.'
            : 'I put them under my coat. I have stopped asking my coat what it wants things for.',
        );
      }
    },
  },
];

/** What she has to say on the third evening. */
export function hesterThird(turn: HouseTurn): void {
  const { flags } = turn.state;
  if (flags.quiet)
    turn.vary('hester-quiet', [
      { speaker: 'Hester', text: 'Go up and write it down. I am going to read about the bridge.' },
      'She has both feet flat on the floor.',
    ]);
  else turn.talk(flags.confessed === 'no' ? 'basin' : 'still');
}

/** The stone in the study floor is the third one. He never looked at that side of it. */
export function lookAtThird(turn: HouseTurn): boolean {
  if (!third(turn.state) || !stones(turn.state)) return false;
  const { variant } = turn.state;
  turn.set({ thirdKnown: true });
  if (variant === 'now')
    turn.vary('third-now', [
      [
        'I lie down on the flags with a candle, and look at it from the side of the door. Between the two props somebody has cut an empty ring.',
        'It is one of the three. I carried it over here myself, and never turned it round.',
      ],
      'The props are standing against it, and the door is leaning on the props. It stays where it is.',
    ]);
  else if (variant === 'before')
    turn.vary('third-before', [
      [
        'I kneel down and look at it from the side of the garden. There is an empty ring cut in it. I had it in my arms, and I never looked.',
        'The mortar is still wet. It would come up like a tooth. And then, two nights ago, the props would have had nothing to stand on.',
      ],
      'There are other stones, and there is time to lay one. But this is the only one that I know has held.',
    ]);
  else
    turn.vary('third-later', [
      'I brush the dust from the side by the door. An empty ring. It has not moved in a hundred years, and it is in the wrong room.',
      'It has held up one door the whole time. It was made for another.',
    ]);
  return true;
}

/** The point and the mallet, tried on it. */
export function leaveThird(turn: HouseTurn): void {
  if (turn.state.variant === 'before')
    turn.say(
      'I should not even need them. The mortar is wet. But two nights ago the props had to stand on something.',
    );
  else turn.say('I could have it out in an hour. The garden door would come in after it.');
}
