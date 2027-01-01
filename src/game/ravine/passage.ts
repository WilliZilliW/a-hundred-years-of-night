import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { areaOf } from './layout';

type Spot = HotspotDef<HouseFlags>;

const alone = ({ flags }: State) => flags.feet === 'none';
const together = ({ flags }: State) => flags.feet === 'past';
const closed = ({ flags }: State) => flags.lights === 4;

/** Feet, and two lights. The candle has known for some time who it is. */
function argusComes(turn: HouseTurn, line: string): void {
  turn.say(line);
  turn.cue('dog-leaps');
  turn.set({ feet: 'past' });
  turn.tell(
    'It barks, and the whole hill barks, and forty pounds of wet dog arrive in the middle of my chest.',
  );
  turn.go({ view: 'passage' });
  turn.say(
    'It is Argus. He must have gone over the edge after me, and into the water, and out of it again. He is so glad that it hurts us both.',
    'I had told him that he was not wanted. He has decided that he misheard me.',
  );
}

function goOn(turn: HouseTurn): void {
  const { feet, lights: ring } = turn.state.flags;
  if (feet === 'none') {
    turn.cue('feet-behind');
    turn.tell('Feet. Behind me. Soft ones, and they are running.');
    turn.set({ feet: 'near' });
    turn.go({ view: 'behind' });
    turn.tell('Two lights come round the bend, low down, and close together.');
    return;
  }
  const first = ring === 0 && !turn.state.flags.fathom;
  turn.go({ view: 'pit' });
  if (!first) {
    if (closed(turn.state) && !turn.state.flags.squareSeen)
      turn.vary('no-light', [
        'For the first time today there is no light in my eyes. It is not as dark here as I had been told.',
        [],
      ]);
    return;
  }
  turn.vary('first-pit', [
    [
      'A hundred and forty steps, and then it stops going left, and goes straight on. I know this direction. I walk it every day, in the open air, with my hands behind my back. It goes home.',
      'Argus stops. So I stop. Three steps further on there is no floor.',
      'It is under my house. I should like to know how large it is, and what there is over it.',
    ],
    [],
  ]);
}

const spots: Spot[] = [
  {
    id: 'onward',
    view: 'passage',
    area: areaOf('passage', 'onward', 0),
    label: ({ flags }) => (flags.feet === 'past' ? 'On, to the pit' : 'On, into the dark'),
    kind: 'go',
    click: goOn,
  },
  {
    id: 'passage-niche',
    view: 'passage',
    area: areaOf('passage', 'niche', 0),
    label: (s) => (closed(s) ? 'My own candle, in the niche' : 'A niche in the wall. It is empty'),
    kind: 'look',
    click: (turn) => {
      const { lights: ring } = turn.state.flags;
      if (ring === 4)
        turn.say(
          'Fourteen round the edge, and one here. That is fifteen. I had fifteen candles. I do not like it when things come out even.',
        );
      else if (ring === 3)
        turn.vary('niche-left', [
          'This one is empty. I have put a candle in every other niche that there is, and I have one left, and I need that to see by.',
          'It is round the corner from the pit. A candle here would be of no use to my eyes at all.',
        ]);
      else
        turn.vary('passage-niche', [
          'At the height of my shoulder, and there is soot over it. Somebody has put a light here, and gone on without it.',
          'There is a little wax in the bottom, as hard as horn. It is not from any candle of ours.',
        ]);
    },
    use: {
      candles: (turn) =>
        turn.say(
          'I shall want those further in. If there are niches here, I do not suppose that this is the only one.',
        ),
      candle: (turn) => {
        const { lights: ring } = turn.state.flags;
        if (ring < 3) {
          turn.vary('not-yet', [
            'Not that one. I have only just got it to burn, and I am not going any further without it.',
            'I should have to feel my way round a hole with my feet. I keep this one until the others are out.',
          ]);
          return;
        }
        turn.set({ lights: 4 });
        turn.drop('candle');
        turn.cue('last-candle');
        turn.say('I do not like it. I put it in all the same, and take my hand away.');
        turn.tell(
          'That was the last of them. The light stays here, round the corner, and I have none in my eyes.',
        );
      },
    },
  },
  {
    id: 'prints',
    view: 'passage',
    area: areaOf('passage', 'prints', 0),
    label: 'Footprints in the silt',
    kind: 'look',
    click: (turn) =>
      turn.vary('prints', [
        'Long and narrow, and deep at the toes. They all point the way that I have come from.',
        'I look for some that go in. There are none. So they are not back yet.',
      ]),
  },
  {
    id: 'smooth-wall',
    view: 'passage',
    area: areaOf('passage', 'walls', 0),
    label: 'The wall',
    kind: 'look',
    click: (turn) =>
      turn.vary('smooth-wall', [
        'As smooth as the inside of a jar, up to my shoulder. Above that it is only rock. It has been worn smooth by something going past it.',
        'I keep my sleeve away from it.',
      ]),
  },
  {
    id: 'argus-passage',
    view: 'passage',
    when: together,
    area: areaOf('passage', 'argusPassage', 0),
    label: 'Argus',
    kind: 'look',
    click: (turn) =>
      turn.vary('argus-passage', [
        'I tell him that he is a good dog. He knows that. I do not tell him the other thing, because he is too wet to listen.',
        'He goes in front. He has not asked me.',
      ]),
  },
  {
    id: 'passage-out',
    view: 'passage',
    area: { x: 20, y: 880, w: 430, h: 190 },
    label: 'Back to the hole',
    kind: 'go',
    click: (turn) => {
      if (turn.state.flags.river === 'comes') wave(turn);
      else turn.go({ view: 'mouth' });
    },
  },
  // Behind him
  {
    id: 'two-lights',
    view: 'behind',
    area: areaOf('behind', 'lights', 50),
    label: 'Two lights, low down',
    kind: 'look',
    click: (turn) =>
      argusComes(
        turn,
        'I put my back against the wall, and hold the candle out at them. It burns as straight as a soldier. I have just time to wonder at that.',
      ),
    use: {
      candle: (turn) =>
        argusComes(
          turn,
          'I hold the candle out at them, as far as my arm goes. They come nearer, and it does not go down by a hair.',
        ),
    },
  },
  {
    id: 'run-on',
    view: 'behind',
    area: areaOf('behind', 'further', 20),
    label: 'Run',
    kind: 'act',
    click: (turn) =>
      argusComes(
        turn,
        'I do not know what is in front of me either, and my knees have gone. I stand where I am. The candle stands as well, and it is a good deal straighter than I am.',
      ),
  },
];

/** He only looks behind him while there is something there. */
export const passageSpots: Spot[] = spots.map((spot) => ({
  ...spot,
  when: (s) => (spot.view !== 'behind' || (!alone(s) && !together(s))) && (spot.when?.(s) ?? true),
}));

/** The lake has found the passage, and there is only one way for it to go. */
export function wave(turn: HouseTurn): void {
  turn.go({ view: 'pit' });
  turn.cue('roar');
  turn.tell('It is not thunder. It is coming down the passage.');
  turn.cue('wave');
  turn.set({ river: 'in' });
  turn.tell(
    'I have just time to jump for the ledge. A white wall goes past me, and out over the edge, and down.',
  );
  turn.say(
    'The lake has come over the sill. It is running in, and it will not stop until there is as much water inside the hill as there is outside.',
    'The candle in the passage has gone, and the two beside it. There is a gap in the ring now. I am standing in it.',
  );
}
