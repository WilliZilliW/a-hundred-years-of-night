import type { HotspotDef } from '../../engine/core/types';
import { areaOf as kitchenArea } from '../kitchen/layout';
import { type HouseFlags, type HouseTurn, inChapter, type State, since } from '../state';
import { climb } from './later';
import { AT_THE_DOOR, comeDownAfter, lower, quietly, upper } from './night';
import { begun, crept, hung, prepared } from './state';

type Spot = HotspotDef<HouseFlags>;

const fourth = inChapter(4);

/** The evening after the trap. The cellar is shut in all three times, and there is wind. */
export function openFourth(turn: HouseTurn): void {
  turn.cue('page-turns');
  turn.set({
    chapter: 4,
    blind: 0,
    candle: 'step',
    wentBack: true,
    chalk: true,
    leanSeen: true,
    placeSeen: true,
    thirdKnown: true,
    knocked: true,
  });
  turn.go({ view: 'room', variant: 'now' });
  turn.cue('page-opens');
  turn.tell('It has been quiet under the floor all day. Now there is wind.');
  turn.cue('dog-walks');
  turn.tell(
    'Argus goes from the garden door to the old door, and down the steps, and comes back again.',
    'He cannot decide where to lie. I have never seen him in doubt about that before.',
  );
}

/** He comes down to the kitchen from the study, on the fourth evening. */
export function comeDownFourth(turn: HouseTurn): void {
  const { flags } = turn.state;
  if (flags.night === 'rung') {
    comeDownAfter(turn);
    return;
  }
  turn.go({ view: 'kitchen' });
  if (!flags.eveMet) {
    turn.set({ eveMet: true });
    turn.tell('Hester has her sleeves rolled up. There is a poker on the table, beside the bread.');
    turn.say(
      {
        speaker: 'Hester',
        text: 'The carrier has been. He would not stop for his tea. He did not like our sky.',
      },
      {
        speaker: 'Hester',
        text: 'It has tried one door at a time, and it has not got in. Tonight it will try all of them.',
      },
      'She says it as she would say that it is going to be a hard winter.',
      {
        speaker: 'Hester',
        text: 'You cannot be in three places. So I shall have the back door, and you may have the rest. You had better go round and see what the rest is.',
      },
    );
    return;
  }
  if (hung(flags) && !flags.bellHeard) {
    turn.set({ bellHeard: true });
    turn.cue('bell-once');
    turn.tell('A bell rings over the back door, once. Nobody has touched it.');
    turn.say(
      { speaker: 'Hester', text: 'That is only the wind.' },
      'She has not looked up. But one of her hands has gone out to the candle, by itself, as a hand does that has done it nineteen times.',
    );
  }
}

/** He comes home from another time. */
export function comeHomeFourth(turn: HouseTurn): void {
  turn.go({ variant: 'now', view: 'room' });
  const done = prepared(turn.state.flags);
  if (done === 0)
    turn.vary('home-wind-0', [
      'Tonight. The wind has found the chimney, and is trying it.',
      'Tonight. It is blowing as hard as when I left.',
    ]);
  else if (done === 1)
    turn.vary('home-wind-1', [
      'Tonight. It blows harder. Something has taken note of me.',
      'Tonight. There is wind in every keyhole.',
    ]);
  else
    turn.vary('home-wind-2', [
      'Tonight. It blows as if it had to be finished by morning.',
      'Tonight. The whole house hums, like a bottle that somebody is blowing into.',
    ]);
}

/** He turns the clock to the empty ring, and can see how tonight went. */
export function goLaterFourth(turn: HouseTurn): void {
  turn.go({ variant: 'later', view: 'room' });
  const { flags } = turn.state;
  if (crept(flags))
    turn.vary('later-stands', [
      'The grey. The garden door is standing, from top to bottom. There is a stone lying on the step outside.',
      'It is still standing.',
    ]);
  else if (!flags.doorSeen) {
    turn.set({ doorSeen: true });
    turn.tell(
      'The garden door has gone in, at the top. Last night it stood here whole, a hundred years on.',
      'So it is tonight that it happens. I am looking at how tonight went.',
    );
  } else turn.vary('later-forced', ['The garden door has still gone in at the top.']);
}

/** What she has to say on the fourth evening. */
export function hesterFourth(turn: HouseTurn): void {
  if (hung(turn.state.flags)) turn.talk('bell');
  else turn.talk('watch');
}

/** His chair. This is where the night begins, and only he can begin it. */
export function sitFourth(turn: HouseTurn): void {
  const { flags } = turn.state;
  if (flags.night === 'over')
    turn.say('I shall sit down when I have written it out. I know what happens when I sit down.');
  else if (flags.night === 'rung') turn.say('Not before I have seen her.');
  else if (!flags.eveMet)
    turn.say('It is too early to sit down. I ought to go down and hear what the carrier said.');
  else turn.talk('sit');
}

const now = (spot: Omit<Spot, 'variants'>): Spot => ({
  ...spot,
  variants: ['now'],
  when: (s) => fourth(s) && (spot.when?.(s) ?? true),
});

/** The stairs, in each of the three times. */
const stairs = (variant: 'before' | 'now' | 'later', label: string): Spot => ({
  id: `up-${variant}`,
  view: 'room',
  variants: [variant],
  when: (s) => fourth(s) && quietly(s),
  area: upper(),
  label,
  kind: 'go',
  click: climb,
});

/** The wire over the back door has been there since the builders. Nobody spoke of it before. */
const wire = ({ flags }: State) => !hung(flags);

/** What the fourth evening adds to the study and the kitchen. Everything else there lies in front of it. */
export const eveningSpots: Spot[] = [
  stairs('before', 'Up the stairs'),
  stairs('now', 'Up the stairs, to the empty bedroom'),
  stairs('later', 'What is left of the stairs up'),

  now({
    id: 'her-post',
    view: 'kitchen',
    when: (s) => s.flags.agreed,
    area: AT_THE_DOOR,
    label: 'Hester, at the back door',
    kind: 'act',
    click: (turn) => {
      if (begun(turn.state.flags))
        turn.vary('post-after', [
          { speaker: 'Hester', text: 'I am quite comfortable. Go up.' },
          'She has the poker across her knees still, like a piece of knitting that she has not made up her mind about.',
        ]);
      else
        turn.vary('post', [
          { speaker: 'Hester', text: 'Three times. I heard you the first time.' },
          'She has her back against the door and the poker across her knees. Argus has lain down at last. He has decided on her feet.',
        ]);
    },
  }),
  {
    id: 'cellar-quiet',
    view: 'kitchen',
    when: fourth,
    area: kitchenArea('kitchen', 'cellarDoor'),
    label: 'Cellar door',
    kind: 'look',
    click: (turn) =>
      turn.vary('cellar-quiet', [
        'Shut, in all the three ways that there are. I put my palm on it. It is as quiet as a door.',
        'I have nothing to do down there tonight. I tell it so.',
      ]),
  },
  {
    id: 'back-door-fourth',
    view: 'kitchen',
    variants: ['later'],
    when: fourth,
    area: AT_THE_DOOR,
    label: (s) =>
      s.flags.agreed ? 'Back door, and a chair in front of it' : 'The back door. It is standing open',
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.agreed) {
        turn.vary('back-later-shut', [
          'Shut. There is the frame of a chair in front of it, with its back to the wood. There is a poker lying across it, as thin as a knitting needle.',
          'She sat there. It did not get her to open.',
        ]);
        return;
      }
      turn.set({ openSeen: true });
      turn.vary('back-later-open', [
        [
          'It is open. I look for the place where they broke it, and there is none. There is not a mark on the wood.',
          'All three bolts are drawn, and drawn properly, one after the other. It was done from in here. Her poker is lying on the floor beside it.',
        ],
        'Nobody broke this door. Somebody asked her nicely.',
      ]);
    },
  },
  {
    id: 'to-kitchen-fourth-later',
    view: 'room',
    variants: ['later'],
    when: fourth,
    area: lower(),
    label: 'The stone steps down to the kitchen',
    kind: 'go',
    click: (turn) => {
      turn.go({ view: 'kitchen' });
      const { flags } = turn.state;
      if (hung(flags) && !flags.bellGhost) {
        turn.set({ bellGhost: true });
        turn.cue('bell-once');
        turn.tell(
          'Over the back door a bell rings, once. There is no wind here. There has never been any wind here.',
        );
        return;
      }
      if (!flags.agreed)
        turn.vary('kitchen-fourth-later', [
          'There is a draught in the kitchen. The back door is standing open.',
        ]);
    },
  },
  {
    id: 'to-kitchen-fourth-before',
    view: 'room',
    variants: ['before'],
    when: fourth,
    area: lower(),
    label: 'The steps down to the kitchen',
    kind: 'go',
    click: (turn) => turn.go({ view: 'kitchen' }),
  },
  now({
    id: 'to-kitchen-fourth',
    view: 'room',
    area: lower(),
    label: 'The steps down to the kitchen',
    kind: 'go',
    when: (s) => s.flags.night === 'none' || s.flags.night === 'rung' || s.flags.night === 'over',
    click: comeDownFourth,
  }),
];

/** What hangs or lies in front of everything else: the bell, or the wire where it should have been, and the dog. */
export const frontSpots: Spot[] = [
  now({
    id: 'dog-restless',
    view: 'kitchen',
    when: (s) => !s.flags.agreed,
    area: kitchenArea('kitchen', 'dogResting', 6),
    label: 'Argus',
    kind: 'look',
    click: (turn) =>
      turn.vary('dog-restless', [
        'He has lain down in front of the back door, and in front of the cellar door, and on the steps. He is here at the moment.',
        'I tell him to lie down. He lies down. He goes on listening to three things at once.',
      ]),
  }),

  now({
    id: 'bell-wire',
    view: 'kitchen',
    when: wire,
    area: kitchenArea('kitchen', 'bell', 4),
    label: 'End of a wire, over the back door',
    kind: 'look',
    click: (turn) =>
      turn.vary('wire-now', [
        'A bit of wire sticks out of the wall over the back door. It comes down from the empty bedroom. There was to have been a bell on it.',
        'I had it stopped. I could not think who would come when it rang.',
      ]),
    use: {
      bell: (turn) => {
        turn.cue('wire-snaps');
        turn.say(
          'I try to hook it on. The wire has been hanging there for eleven years, and it snaps like a straw. What is left of it is too short to hold a bell, or anything else.',
        );
      },
    },
  }),
  now({
    id: 'bell-now',
    view: 'kitchen',
    when: (s) => hung(s.flags),
    area: kitchenArea('kitchen', 'bell', 4),
    label: 'Bell over the back door',
    kind: 'look',
    click: (turn) =>
      turn.vary('bell-now', [
        'One bell, on a spring. It should have been a row of them. It is polished. I did not know that she polished it.',
        'It trembles a little, with every gust. It has not quite the courage to ring.',
      ]),
  }),
  {
    id: 'bell-wire-before',
    view: 'kitchen',
    variants: ['before'],
    when: (s) => since(2)(s) && wire(s),
    area: kitchenArea('kitchen', 'bell', 4),
    label: 'End of a wire, over the back door',
    kind: 'look',
    click: (turn) =>
      turn.vary('wire-before', [
        'New copper wire, as bright as hair, with a hook bent in the end of it. There is nothing on the hook.',
        'It goes up through the ceiling. He had hung the wires, and then my letter came, and he went home.',
      ]),
    use: {
      bell: (turn) => {
        turn.drop('bell');
        turn.set({ bell: 'hung' });
        turn.cue('bell-hangs');
        turn.say(
          'I stand on a crate that says THIS WAY UP, and hook it on. It gives one small clear sound, and hangs there, and looks as if it had been ordered.',
          'NOT WANTED, I wrote to him. I never asked her whether she wanted it.',
        );
      },
    },
  },
  {
    id: 'bell-before',
    view: 'kitchen',
    variants: ['before'],
    when: (s) => since(2)(s) && s.flags.chapter < 11 && !wire(s),
    area: kitchenArea('kitchen', 'bell', 4),
    label: 'Bell, on its wire',
    kind: 'act',
    click: (turn) => {
      turn.cue('bell-once');
      turn.say(
        'I give it a tap. One bell, in an empty house, at noon. It is the cheerfullest thing that I have done all week.',
      );
    },
  },
  {
    id: 'bell-wire-later',
    view: 'kitchen',
    variants: ['later'],
    when: (s) => since(2)(s) && wire(s),
    area: kitchenArea('kitchen', 'bell', 4),
    label: 'Hole in the wall, over the back door',
    kind: 'look',
    click: (turn) =>
      turn.say('A small hole over the door, and a green stain under it. There has been a wire in it.'),
  },
  {
    id: 'bell-later',
    view: 'kitchen',
    variants: ['later'],
    when: (s) => since(2)(s) && !wire(s),
    area: kitchenArea('kitchen', 'bell', 4),
    label: 'Green bell, over the back door',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It has gone green, and it still hangs there. I hold my breath and look at it. It is holding its breath as well.',
      ),
  },
];
