import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn } from '../state';
import { areaOf } from './layout';
import { aYear, holds } from './night';
import { BREAKS, running } from './state';

type Spot = HotspotDef<HouseFlags>;
type Here = Omit<Spot, 'view'>;

const broken = ({ years }: HouseFlags) => years >= BREAKS;

/** The weight has an eye to hang it by, and the chain has worn a slit in it. */
function hangWeight(turn: HouseTurn): void {
  const { hung } = turn.state.flags;
  if (hung === 'ring') holds(turn);
  else if (hung === 'wire') {
    turn.cue('weight-slips');
    turn.vary('weight-slips', [
      'I put the wire through the eye of it, and twist it round, and let go. It hangs, and then it is on the floor again. The chain has worn a slit in the eye, and the wire is so thin that it slides out by it. It wants something thicker in between.',
      'It slides out by the slit again. It wants something thicker in between, that is round, and is not made of iron.',
    ]);
  } else
    turn.vary('weight-nothing', [
      'I hold it up to where it hung. It fits there very well. It is only that I shall have to let go of it some day.',
      'There is the wheel, and here is the weight. What is wanted is something between them that does not rust.',
    ]);
}

function hangRing(turn: HouseTurn): void {
  const { hung } = turn.state.flags;
  if (hung === 'wire') {
    turn.drop('dog-ring');
    turn.set({ hung: 'ring' });
    turn.cue('ring-on');
    turn.say(
      'I thread the wire through the ring, twice, and twist the end of it round. It hangs in the case, and spins a little, as it did when he shook himself.',
    );
    aYear(turn);
  } else
    turn.say(
      'I could hang it on the axle. It would fall off at the other side. It wants to hang on something itself.',
    );
}

function hangWire(turn: HouseTurn): void {
  turn.drop('bell-wire');
  turn.set({ hung: 'wire' });
  turn.cue('wire-on');
  turn.say(
    'I lay the wire over the wheel where the chain went. It fits in the teeth, as if it had been measured. I twist one end of it fast, and let the other one hang.',
  );
  aYear(turn);
}

const scissorsHere = (turn: HouseTurn): void =>
  turn.vary('scissors-clock', [
    'I hang them over the wheel by one of the bows, to see. As soon as I take my hand off them they go brown, and begin to drip. I have them off again in time, and in my hand they are black and bright.',
    'No. They are only scissors for as long as I hold them.',
  ]);

const pendulum: Omit<Here, 'id'> = {
  area: areaOf('runclock', 'pendulum', 0),
  label: 'The pendulum',
  kind: 'look',
  click: (turn) =>
    turn.vary('clock-run-pendulum', [
      'One can not see it. One can see where it has been, and that is everywhere at once, like the spokes of a wheel.',
      'I tried to stop it with my hand, at eleven o\u2019clock. I do not do that again. I need the hand.',
    ]),
  use: { scissors: scissorsHere, weight: hangWeight, 'dog-ring': hangRing },
};

/** From far to near. The case stands open, and the weights are in it from top to bottom. */
const inTheRun: Here[] = [
  {
    id: 'clock-dial',
    area: areaOf('runclock', 'dial', 20),
    label: 'The hands',
    kind: 'look',
    click: (turn) =>
      turn.vary(broken(turn.state.flags) ? 'clock-dial-wild' : 'clock-dial', [
        broken(turn.state.flags)
          ? 'There are no hands. There is a grey mist, where they go round. I put my finger to it, and take it back.'
          : 'One can still see the hands, if one knows that they are there. The three marks stand still behind them: the stones, and the flame, and the ring.',
        broken(turn.state.flags)
          ? 'I ask myself who is to read it.'
          : 'I hold my watch beside it. My watch says what it has always said. One of us is wrong, and I know which of us it will turn out to be.',
      ]),
    use: { scissors: scissorsHere },
  },
  { ...pendulum, id: 'clock-pendulum-high', when: ({ flags }) => broken(flags) },
  {
    id: 'clock-weights',
    when: ({ flags }) => !broken(flags),
    area: areaOf('runclock', 'weights', 24),
    label: 'The weights. They are going up',
    kind: 'act',
    click: (turn) => {
      turn.cue('hangs-on');
      turn.vary('clock-weights', [
        [
          'In every clock that I have known the weights go down, and drive it. In this one they are going up. It is the years that drive it, and they drag the weights up after them.',
          'I take hold of one of them with both hands, and hang on. The buzzing drops, and becomes a ticking. I can see the hands. I can see the sun stand still over the trees.',
          'Then the chain lifts me off my feet, and I let go. It is a chain of iron links, and every one of them is brown.',
        ],
        'I hang on to the weight for as long as I can. It is what they do as well, the two of them, and they have been at it for longer. They hold it back. It is all that does.',
      ]);
      aYear(turn);
    },
    use: {
      scissors: (turn) =>
        turn.say(
          'I am not going to cut anything that holds this clock. I should sooner give it something more to hold on by.',
        ),
      'dog-ring': (turn) =>
        turn.say(
          'They hang on chains, and the chains still hold. It is when those have gone that something will be wanted.',
        ),
    },
  },
  // The bob hangs below the weights, and before them.
  {
    ...pendulum,
    id: 'clock-pendulum',
    when: ({ flags }) => !broken(flags),
    area: areaOf('runclock', 'cones', 0),
  },
  {
    id: 'clock-wheel',
    when: ({ flags }) => broken(flags) && flags.hung === 'none',
    area: areaOf('runclock', 'wheel', 24),
    label: 'The wheel, where the chains went over it',
    kind: 'look',
    click: (turn) =>
      turn.vary('clock-wheel', [
        'It is brass, with teeth, and it goes round so fast that it stands still. The chains went over it. There is a little rust on it now, and that is all there is of them.',
        'It wants a weight on it. One would do. One is for the time, and the other was only ever for the striking.',
      ]),
    use: { 'bell-wire': hangWire, 'dog-ring': hangRing, weight: hangWeight, scissors: scissorsHere },
  },
  {
    id: 'clock-line',
    when: ({ flags }) => broken(flags) && flags.hung !== 'none',
    area: areaOf('runclock', 'wheel', 24),
    label: ({ flags }) =>
      flags.hung === 'ring' ? 'A ring, on a wire, over the wheel' : 'A wire over the wheel',
    kind: 'look',
    click: (turn) =>
      turn.say(
        turn.state.flags.hung === 'ring'
          ? 'It spins, and waits. I have never seen anything that so plainly wanted a weight.'
          : 'It hangs there, and is as soft as string. A wire by itself does not hold anything.',
      ),
    use: {
      'dog-ring': hangRing,
      weight: hangWeight,
      scissors: (turn) => turn.say('I have only just hung it up.'),
    },
  },
  {
    id: 'clock-cones',
    when: ({ flags }) => broken(flags) && flags.weight === 'floor',
    area: areaOf('runclock', 'cones', 16),
    label: 'The two weights, on the floor of the case',
    kind: 'take',
    click: (turn) => {
      turn.set({ weight: 'taken' });
      turn.give('weight');
      turn.cue('take-weight');
      turn.say(
        'They are brass, and have gone green, and that is all that has happened to them. There is a red powder round them. That was the chains.',
        'I take one of them. It weighs about what a cat weighs. The other one was only for the striking, and there is nobody here who wants to be told what time it is.',
      );
      aYear(turn);
    },
  },
  {
    id: 'clock-cone',
    when: ({ flags }) => broken(flags) && flags.weight === 'taken',
    area: areaOf('runclock', 'cones', 16),
    label: 'The other weight',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'That one drove the bell. I let it lie. I have only two hands, and only one thing that I want to stop.',
      ),
  },
];

const atTheEnd: Here[] = [
  {
    id: 'still-dial',
    area: areaOf('runclock', 'dial', 20),
    label: 'The hands',
    kind: 'look',
    click: (turn) =>
      turn.vary('still-dial', [
        'One of them points up, and one of them points down. I leave it to somebody else to say what time that is.',
        'They do not move. I have been wanting to see that for two months.',
      ]),
  },
  {
    id: 'still-weight',
    area: areaOf('runclock', ['weights', 'wheel'], 24),
    label: 'The weight, on its wire',
    kind: 'look',
    click: (turn) =>
      turn.vary('still-weight', [
        'A weight, and a dog\u2019s ring, and a bell wire. It holds. I have always been good at doors, and it turns out that I can do clocks.',
        'It does not go up, and it does not go down. It has the whole of it hanging on it.',
      ]),
  },
  {
    id: 'still-pendulum',
    area: areaOf('runclock', 'cones', 0),
    label: 'The pendulum',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It hangs straight down. I touch it, and it swings once to each side, out of politeness, and stops.',
      ),
  },
];

const placed = (spots: Here[], here: (flags: HouseFlags) => boolean): Spot[] =>
  spots.map((spot) => ({
    ...spot,
    view: 'runclock',
    when: (s) => here(s.flags) && (spot.when?.(s) ?? true),
  }));

export const clockSpots: Spot[] = [
  ...placed(inTheRun, running),
  ...placed(atTheEnd, ({ run }) => run === 'held'),
];
