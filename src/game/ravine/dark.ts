import type { HotspotDef, Reply } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';

type Spot = HotspotDef<HouseFlags>;

/** On the way out there is nothing to see. What there is to hear has a place, and an order. */
const LEFT = { x: 110, y: 330, w: 460, h: 380 };
const AHEAD = { x: 690, y: 190, w: 540, h: 330 };
const RIGHT = { x: 1350, y: 330, w: 460, h: 380 };
const BEHIND = { x: 560, y: 860, w: 620, h: 200 };
const HERE = { x: 690, y: 560, w: 540, h: 260 };

const at =
  (step: HouseFlags['way']) =>
  ({ flags }: State): boolean =>
    flags.way === step;

/** What he hears when he stands still. It can be heard again as often as one likes. */
function listen(turn: HouseTurn): void {
  const { way } = turn.state.flags;
  if (way === 1) {
    turn.cue('barks-right');
    turn.tell('A bark, on the right. Then one on the left. Then a dozen, behind me.');
    turn.vary('listen-1', [
      'The whole hill is barking, and there is one dog in it.',
      'Everything in here is said a dozen times. I have known since this morning which of them is the real one.',
    ]);
  } else if (way === 2) {
    turn.cue('hester-calls');
    turn.tell('\u201cHere,\u201d says Hester, on my left. \u201cGive me your hand.\u201d');
    turn.cue('barks-far');
    turn.tell('A bark, a long way ahead. Then a dozen others, all round me.');
    turn.vary('listen-2', [
      'Everything in here is said a dozen times. She says it once.',
      'I told Hester that I was going to look at the water. She has never been further than the gate.',
    ]);
  } else {
    turn.cue('sleeve-pulls');
    turn.tell('Nobody barks. Something has hold of my left cuff, and pulls, quite gently.');
    turn.vary('listen-3', [
      '\u201cNot that way,\u201d says Hester, on my right. \u201cHe is taking you back.\u201d',
      'He does not bark. He can not. He has his mouth full.',
    ]);
  }
}

export function intoTheDark(turn: HouseTurn): void {
  turn.cue('into-water');
  turn.set({ way: 1 });
  turn.go({ view: 'dark' });
  turn.tell('It takes me above the knee. Six steps, and there is no light at all.');
  turn.say('Argus was in front of me. Now he is somewhere.');
  turn.cue('barks-right');
  turn.tell('A bark, on the right. Then one on the left. Then a dozen, behind me.');
}

/** The water knows one way only, and it takes him a little of it. */
function wrong(turn: HouseTurn, id: string, replies: Reply[]): void {
  turn.cue('washed-back');
  turn.vary(id, replies);
}

function falls(turn: HouseTurn): void {
  turn.set({ way: 2 });
  turn.cue('wades');
  turn.tell('There is rock under my hand, and then there is dog. We go on.');
  turn.cue('falls-in');
  turn.tell('A hundred steps. Then there is a smooth place, and my feet are not under me any more.');
  turn.say(
    'It goes over my head, and it knows where it is going. I see lights, very small, a long way down. I believe that they are mine.',
    'Something is in the way. It is only a rock. I get up.',
  );
  turn.cue('hester-calls');
  turn.tell('\u201cHere,\u201d says Hester, quite close, on my left. \u201cGive me your hand.\u201d');
  turn.cue('barks-far');
  turn.tell('And there is a bark, a long way ahead. Then a dozen others, all round me.');
}

function sleeve(turn: HouseTurn): void {
  turn.set({ way: 3 });
  turn.cue('wades');
  turn.tell('I go towards the one that is further off. Everything that I have tells me not to.');
  turn.say(
    'The water is up to my chest. I do not hear him any longer. I do not hear anything, except for where it all goes down.',
  );
  turn.cue('sleeve-pulls');
  turn.tell('Something takes hold of my left sleeve.');
  turn.cue('hester-near');
  turn.tell('\u201cNot that way,\u201d says Hester, on my right. \u201cHe is taking you back.\u201d');
}

function out(turn: HouseTurn): void {
  turn.set({ way: 4 });
  turn.cue('wades');
  turn.say('I know that grip. I had it on that cuff this morning, and I was not grateful.');
  turn.tell('He has me by the sleeve. This time I do not say a word.');
  turn.cue('daylight');
  turn.go({ view: 'mouth' });
  turn.tell(
    'Grey. Then a lighter grey. Then rain, and it is the best thing that I have ever had in my face.',
  );
  turn.say(
    'The lake is pouring in over the sill, and the rope is streaming in with it. Argus stands beside me, and shakes all over.',
  );
}

export const darkSpots: Spot[] = [
  {
    id: 'listen',
    view: 'dark',
    area: HERE,
    label: 'Stand still, and listen',
    kind: 'look',
    click: listen,
  },
  // One dog, and a great many walls
  {
    id: 'bark-right',
    view: 'dark',
    when: at(1),
    area: RIGHT,
    label: 'The bark on the right',
    kind: 'go',
    click: falls,
  },
  {
    id: 'bark-left',
    view: 'dark',
    when: at(1),
    area: LEFT,
    label: 'The bark on the left',
    kind: 'go',
    click: (turn) =>
      wrong(turn, 'bark-left', [
        'I go to it until I have my face against a wall. It was the wall that barked. The water takes me back to where I was.',
        'The wall again. It barks after him, like a child that says everything twice.',
      ]),
  },
  {
    id: 'barks-behind',
    view: 'dark',
    when: at(1),
    area: BEHIND,
    label: 'All the barks behind me',
    kind: 'go',
    click: (turn) =>
      wrong(turn, 'barks-behind', [
        'That way it is easy to walk. That is what is wrong with it. I take hold of the rock, and get back to where I was.',
        'No. That is the way that the water is going.',
      ]),
  },
  // Somebody who has no echo
  {
    id: 'hester-hand',
    view: 'dark',
    when: at(2),
    area: LEFT,
    label: 'Hester. She is quite close',
    kind: 'go',
    click: (turn) => {
      turn.cue('wrong-hand');
      turn.vary('hester-hand', [
        [
          'I put out my hand. What takes it is smooth, and has no warmth in it, and it is pulling me downhill.',
          'Then there are teeth in the back of my coat, and a good deal of noise, and I am standing where I stood. I wipe my hand on the rock.',
        ],
        'I know what that hand is like. Whoever it belongs to, she does not bake bread with it.',
      ]);
    },
  },
  {
    id: 'bark-ahead',
    view: 'dark',
    when: at(2),
    area: AHEAD,
    label: 'The first bark, a long way ahead',
    kind: 'go',
    click: sleeve,
  },
  {
    id: 'barks-round',
    view: 'dark',
    when: at(2),
    area: RIGHT,
    label: 'The barks that come after it',
    kind: 'go',
    click: (turn) =>
      wrong(turn, 'barks-round', [
        'Rock. It was a very good bark. The water takes me back.',
        'They come after. They always come after. I want the one that comes first.',
      ]),
  },
  // Somebody who can not speak
  {
    id: 'by-the-sleeve',
    view: 'dark',
    when: at(3),
    area: LEFT,
    label: 'What has me by the sleeve',
    kind: 'go',
    click: out,
  },
  {
    id: 'hester-again',
    view: 'dark',
    when: at(3),
    area: RIGHT,
    label: 'Hester. She is holding out a hand',
    kind: 'go',
    click: (turn) => {
      turn.cue('wrong-hand');
      turn.vary('hester-again', [
        'I turn towards her. My left sleeve does not come with me. It holds on, with everything that it has, and the seam goes, and it holds on to what is left.',
        'I ask her what we had for dinner. She says that I am to give her my hand.',
      ]);
    },
  },
];
