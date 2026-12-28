import { apart } from '../../engine/core/apart';
import type { HotspotDef, Reply } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State, Time } from '../state';
import { areaOf } from './layout';
import { sealed } from './state';

type Spot = HotspotDef<HouseFlags>;

const CLOSES = 'I cut a line in it, to see. It closes behind the point, as water does behind a boat.';

/** The flame leans in the time whose mark is on no stone. It is the only thing down there that is ever different. */
export const leaning = ({ variant, flags }: State): boolean => variant === 'later' && !flags.ring;

/** The cellar looks the same in all three times. The way up is where one can see which of them it is. */
const UP: Record<Time, string> = {
  before: 'Steps up to the builders\u2019 kitchen',
  now: 'Steps up to the kitchen',
  later: 'Steps up to the ruined kitchen',
};

const candleLabel = (s: State): string => (leaning(s) ? 'My candle. The flame leans' : 'My candle');

/** He comes down past the wine, in any time. */
export function goDown(turn: HouseTurn): void {
  const { variant, flags } = turn.state;
  turn.cue(variant === 'now' && flags.lid === 'dust' ? 'cellar-unlocks' : 'cellar-steps');
  turn.go({ view: 'cellar' });
  if (flags.lid !== 'held') {
    turn.vary('down-first', [
      [
        apart('I take a candle from the shelf inside the door, and go down past the wine.'),
        apart(
          'I have never been further than the wine. There is an arch behind it, and no door in the arch.',
        ),
        apart('The flame stands up as straight as a nail. There is not a breath of air down here.'),
        apart(
          'Something drips, to the left of me. I count from one drop to the next. Nine. I count again. Nine.',
        ),
      ],
      'The arch, the dust, and nine from one drop to the next.',
    ]);
    return;
  }
  if (variant === 'before') {
    turn.set({ chalk: true });
    turn.vary('down-before', [
      [
        'The foreman\u2019s cross is on the outside of the door. On the inside he has gone on. ONE UP FOR THE GARDEN DOOR. THE REST CAN STAY WHERE IT IS.',
        'There is no wine yet. There is lime on the stairs as far as the arch, and not one boot mark beyond it.',
        apart('And there is a light. My candle is burning on the bottom step.'),
        'I shall not light it for eleven years. I put my hand round the flame, and it is as hot as it ought to be.',
        'The same dust. The same drip, to the left. I count. Nine.',
      ],
      'ONE UP FOR THE GARDEN DOOR, says the door. Then lime, as far as the arch. Then nine from one drop to the next.',
    ]);
  } else if (variant === 'later') {
    turn.vary('down-later', [
      [
        'The racks have come down, and the bottles with them. It is a ruin as far as the arch, like everything else.',
        apart('Beyond the arch it is tonight. My candle is burning on the bottom step.'),
        'It has not burnt down by a hair. The same dust. The same drip, to the left. I count. Nine.',
      ],
      'A ruin as far as the arch. Then dust, and nine from one drop to the next.',
    ]);
    if (leaning(turn.state)) {
      turn.set({ leanSeen: true });
      turn.vary('leans', [
        apart('But the flame leans. It leans away from the trapdoor, and there is no wind.'),
        'The flame still leans.',
      ]);
    }
    if (turn.has('chisel'))
      turn.vary('hands-full', [
        'And my arm is heavy. I have the mallet in my hand. I did not have it in the kitchen.',
        'My hands are full again.',
      ]);
  } else
    turn.vary('down-again', [
      [
        apart('I left my candle beside the trapdoor. It is burning on the bottom step.'),
        'It has not burnt down by a hair. Round the trapdoor the dust lies as smooth as a sheet, and I have walked all over it.',
      ],
      'My candle, on the bottom step.',
    ]);
  countStones(turn);
}

/** What he finds of his own work. */
function countStones(turn: HouseTurn): void {
  const { pair, wentBack } = turn.state.flags;
  if (pair === 'held') {
    turn.vary('two-stay', [
      apart('Two stones on the trapdoor. I count them, and I count them again. Two.'),
      [],
    ]);
    return;
  }
  if (wentBack) return;
  turn.set({ wentBack: true });
  turn.cue('hush');
  turn.tell(
    'There is one stone on the trapdoor. I put two.',
    'The other is by the wall, where it came from. The dust in front of it has not been touched.',
  );
}

/** He never goes there without his candle. */
function toLid(turn: HouseTurn): void {
  turn.set({ candle: 'lid' });
  turn.go({ view: 'trap' });
}

/** Up the steps. There are two ways to go from the top of them. */
function goUp(turn: HouseTurn, view: 'kitchen' | 'room'): void {
  const { flags, variant } = turn.state;
  if (flags.lid === 'loose') {
    turn.vary('not-loose', [
      'Not with that lying loose under her chair.',
      'It wants a weight on it first. There are two squared stones by the wall, and I have two arms.',
    ]);
    return;
  }
  // As soon as he turns his back, everything goes to its place.
  if (flags.pair === 'laid') turn.set({ pair: 'wall' });
  turn.set({ candle: 'step' });
  if (variant === 'now' && flags.lid === 'held' && flags.confessed === 'no') {
    turn.go({ view: 'kitchen' });
    turn.tell(
      'I am at the top of the stairs before I notice that I have left my candle beside the trapdoor.',
    );
    turn.talk('opened');
    return;
  }
  turn.go({ view });
  if (variant !== 'later') return;
  if (turn.has('chisel'))
    turn.vary('hands-empty', ['By the third step my hands are empty.', 'My hands are empty again.']);
  if (sealed(turn.state.flags))
    turn.vary('basin-gone', [
      apart('There was a basin on the kitchen floor when I went down. There is none now.'),
      [],
    ]);
}

const hub: Spot[] = [
  {
    id: 'pillars',
    view: 'cellar',
    area: areaOf('cellar', 'pillarB'),
    label: 'Pillars',
    kind: 'look',
    click: (turn) =>
      turn.vary('pillars', [
        'As thick as barrels, and not one of them in a hurry to hold anything up. I count those that I can see. Nine.',
        'Nine. It seems to be the only number that they have down here.',
        'Nine. I have stopped counting. It is not that the number changes. It is that it does not.',
      ]),
    use: { chisel: closes },
  },
  {
    id: 'drip',
    view: 'cellar',
    area: areaOf('cellar', 'drip', 0),
    label: 'Something drips in the dark',
    kind: 'look',
    click: (turn) =>
      turn.vary('drip', [
        'Nine, and a drop. I have tried to make it ten. I have held my breath for it.',
        'I could go and look. I find that I would sooner not know what it is that has been so regular for so long.',
      ]),
  },
  {
    id: 'carving',
    view: 'cellar',
    area: areaOf('cellar', 'carving', 0),
    label: 'Carving round the arch',
    kind: 'look',
    click: (turn) =>
      turn.vary('carving', [
        'Three shapes, cut all the way round it, over and over. A stone laid on a stone. A flame. An empty ring. I have them on the dial of my clock.',
        'The same three, and always in the same order. Whoever cut them could have stopped much sooner.',
      ]),
    use: { chisel: closes },
  },
  {
    id: 'up-to-clock',
    view: 'cellar',
    area: areaOf('cellar', 'stairTop', 0),
    label: 'Steps, all the way up to the clock',
    kind: 'go',
    click: (turn) => goUp(turn, 'room'),
  },
  {
    id: 'up-to-kitchen',
    view: 'cellar',
    area: areaOf('cellar', 'stairFoot', 0),
    label: (s) => UP[s.variant as Time],
    kind: 'go',
    click: (turn) => goUp(turn, 'kitchen'),
  },
  {
    id: 'step-candle',
    view: 'cellar',
    when: (s) => s.flags.candle === 'step',
    area: areaOf('cellar', 'stepCandle', 14),
    label: candleLabel,
    kind: 'look',
    click: candle,
  },
  {
    id: 'floor-candle',
    view: 'cellar',
    when: (s) => s.flags.candle === 'lid',
    area: areaOf('cellar', 'lidCandle', 14),
    label: candleLabel,
    kind: 'look',
    click: candle,
  },
  {
    id: 'stones',
    view: 'cellar',
    area: areaOf('cellar', 'stones', 20),
    label: 'Stones by the wall',
    kind: 'go',
    click: (turn) => turn.go({ view: 'stones' }),
  },
  {
    id: 'cellar-floor',
    view: 'cellar',
    when: (s) => s.flags.lid === 'dust',
    area: areaOf('cellar', 'trapdoor', 30),
    label: 'Out over the floor',
    kind: 'go',
    click: (turn) => {
      turn.cue('stub');
      turn.set({ lid: 'found' });
      toLid(turn);
      turn.tell('Something takes hold of my foot, and I go down on my hands.');
      turn.say(
        'It is an iron ring. I wipe the dust away with my sleeve, and there is a trapdoor under it, as black as a stove.',
        'I have owned it for eleven years.',
      );
    },
  },
  {
    id: 'trapdoor',
    view: 'cellar',
    when: (s) => s.flags.lid !== 'dust',
    area: areaOf('cellar', 'trapdoor', 30),
    label: (s) =>
      s.flags.lid !== 'held'
        ? 'The trapdoor'
        : s.flags.pair === 'wall'
          ? 'The trapdoor, with one stone on it'
          : 'The trapdoor, with two stones on it',
    kind: 'go',
    click: (turn) => {
      toLid(turn);
      if (!leaning(turn.state)) return;
      turn.cue('lid-lifts');
      turn.vary('lid-lifts', [
        [
          apart('The trapdoor lifts by the width of a finger, with all that is on it, and lies down again.'),
          'As the lid of a pot does. Tonight it did not do that. Eleven years ago it did not do that.',
        ],
        apart('It lifts, and lies down again.'),
      ]);
    },
  },
];

const held = (s: State) => s.flags.lid === 'held';

const trap: Spot[] = [
  {
    id: 'lid',
    view: 'trap',
    area: areaOf('trap', 'trapdoor', 0),
    label: (s) => (held(s) && !sealed(s.flags) ? 'Knock on the trapdoor' : 'The trapdoor'),
    kind: 'act',
    click: (turn) => {
      const { flags } = turn.state;
      if (flags.lid === 'loose')
        turn.vary('lid-loose', [
          'There is no bolt on it, and no lock. There never has been. It lies there because it is heavy, and it is not heavy enough.',
          'It lies quite still. It wants something on top of it, and I do not mean me.',
        ]);
      else if (flags.lid !== 'held')
        turn.vary('lid', [
          'Black wood. I lay my hand flat on it. It is neither cold nor warm. I take my hand away, and look at it.',
          'There are no hinges that I can see. There is only the ring.',
        ]);
      else if (sealed(flags))
        turn.vary('lid-quiet', [
          'I lay my ear to it. I hear the sea, as one does in a shell. It is my own blood, I believe.',
          'Quiet. I had not known that one could be so grateful for a piece of wood.',
        ]);
      else knock(turn);
    },
    use: {
      chisel: (turn) =>
        turn.say(
          'The point skids. I have met iron that was softer than this wood, and I have it in my hand.',
        ),
    },
  },
  {
    id: 'lid-candle',
    view: 'trap',
    area: areaOf('trap', 'lidCandle', 14),
    label: candleLabel,
    kind: 'look',
    click: candle,
  },
  {
    id: 'pair-on-lid',
    view: 'trap',
    when: (s) => s.flags.pair !== 'wall',
    area: areaOf('trap', 'pairOnLid', 0),
    label: 'Stone with the mark of a stone laid on a stone',
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.pair === 'held')
        turn.vary('pair-held', [
          'A stone laid on a stone. It looks like its own mark. I try to shift it, and I might as well try to shift the house.',
          'It knows what time it is, I suppose. That is more than I do.',
        ]);
      else
        turn.vary('pair-laid', [
          'It stands there. I would not put it more strongly than that. When I touch it with one finger it moves.',
          'It stands on the other one as a visitor stands in a hall.',
        ]);
    },
    use: {
      chisel: (turn) => turn.say('That one has a mark already, and work enough of its own.'),
    },
  },
  {
    id: 'flame-on-lid',
    view: 'trap',
    when: held,
    area: areaOf('trap', 'flameOnLid', 0),
    label: (s) => (s.flags.ring ? 'Stone with a flame, and an empty ring' : 'Stone with the mark of a flame'),
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.ring)
        turn.say(
          'A flame, and beside it an empty ring. The ring is the better of the two. I had something to go by.',
        );
      else
        turn.vary('flame-held', [
          'A flame, cut in the side of it, and a hand of smooth stone beside the flame. It has not moved. It does not look like something that is going to.',
          'I push it with my foot. My foot moves.',
        ]);
    },
    use: { chisel: cutFreehand },
  },
  {
    id: 'lid-ring',
    view: 'trap',
    area: areaOf('trap', 'lidRing', 14),
    label: 'Iron ring',
    kind: 'act',
    click: (turn) => {
      const { lid } = turn.state.flags;
      if (lid === 'found') open(turn);
      else if (lid === 'loose') turn.say('Not twice. Not in one night.');
      else
        turn.vary('lid-ring', [
          'An iron ring, as wide as a saucer, on a staple. It is as round as if it had been drawn with a compass.',
          'I stand it up. It leans against the side of the stone, and makes a very exact circle there. I lay it down again.',
        ]);
    },
    use: { chisel: cutByRing },
  },
];

const byWall: Spot[] = [
  {
    id: 'flame-stone',
    view: 'stones',
    when: (s) => !held(s),
    area: areaOf('stones', 'flameStone', 0),
    label: 'Stone with the mark of a flame',
    kind: 'act',
    click: (turn) => {
      if (turn.state.flags.lid === 'loose') weighDown(turn);
      else
        turn.vary('flame-stone', [
          'A squared stone, a hand high, with a small flame cut in the side of it. I have met that flame before.',
          'It weighs about what a dog weighs. I have no reason to know that, and I know it.',
        ]);
    },
  },
  {
    id: 'flame-place',
    view: 'stones',
    when: held,
    area: areaOf('stones', 'flameStone', 0),
    label: 'Where the stone with the flame lay',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'A clean square in the dust. That one is where I put it. I went and carried it, and it stayed carried.',
      ),
  },
  {
    id: 'pair-stone',
    view: 'stones',
    when: (s) => s.flags.pair === 'wall',
    area: areaOf('stones', 'pairStone', 0),
    label: 'Stone with the mark of a stone laid on a stone',
    kind: 'act',
    click: (turn) => {
      const { lid } = turn.state.flags;
      if (lid === 'loose') weighDown(turn);
      else if (lid === 'held') layPair(turn);
      else
        turn.vary('pair-stone', [
          'The same size as the other. In the side of it somebody has cut a stone laid on a stone. It is a curious thing to cut in a stone.',
          'There is as much dust on it as on everything else. Nobody has asked anything of it for a long time.',
        ]);
    },
    use: {
      chisel: (turn) =>
        turn.say('It would be whole again before I had turned round. They are very tidy down here.'),
    },
  },
  {
    id: 'pair-place',
    view: 'stones',
    when: (s) => s.flags.pair !== 'wall',
    area: areaOf('stones', 'pairStone', 0),
    label: 'Where the other stone lay',
    kind: 'look',
    click: (turn) =>
      turn.say(
        turn.state.flags.pair === 'held'
          ? 'Empty, and it has stayed empty. I look over my shoulder all the same.'
          : 'Empty. I keep my eye on it as I go away. One has to blink some time.',
      ),
  },
  {
    id: 'third-place',
    view: 'stones',
    area: areaOf('stones', 'thirdPlace', 0),
    label: 'An empty place in the dust',
    kind: 'look',
    click: (turn) => {
      turn.set({ placeSeen: true });
      turn.vary('third-place', [
        'There were three. The dust goes round a third square, and stops at the edge of it as if it had been told to. Something lay here, and was wanted elsewhere.',
        'As long as my forearm, and a hand wide. I have a feeling about that stone, and I have it in my foot.',
      ]);
    },
  },
];

export const belowSpots: Spot[] = [...hub, ...trap, ...byWall];

function closes(turn: HouseTurn): void {
  turn.say(CLOSES);
}

function candle(turn: HouseTurn): void {
  const { variant, flags } = turn.state;
  if (flags.lid === 'loose')
    turn.say('It has sunk to a bead. There is no draught. Something is using up the air.');
  else if (leaning(turn.state))
    turn.vary('candle-leans', [
      'It leans away from the trapdoor, as grass leans. I wet my finger and hold it up. There is no wind. There is only somebody breathing out.',
      'Everything else down here is the same as it was tonight. Only the flame is not.',
    ]);
  else if (variant === 'before')
    turn.vary('candle-before', [
      'I bought that candle last Tuesday. That is to say, in eleven years.',
      'It burns, and it does not burn down.',
    ]);
  else if (variant === 'later')
    turn.say('It stands up as straight as a nail. I should like to be buried in air like this.');
  else
    turn.vary('candle-now', [
      'It stands up as straight as a nail. I could rule a line by it.',
      'I have burnt a good many candles this week. I do not seem to be able to burn this one.',
    ]);
}

/** The opening. The candle sinks before there is anything to hear. */
function open(turn: HouseTurn): void {
  turn.say(
    'I set the candle down and take hold with both hands. It comes up easily, as if it had only been waiting to be asked.',
  );
  turn.cue('lid-opens');
  turn.tell('There are no steps. There is an edge, and then there is nothing at all.');
  turn.say(
    'I lean out over it. The light of the candle goes down a little way, and comes back without having seen anything.',
  );
  turn.cue('titter');
  turn.tell('Something down there titters. Then it chuckles, like somebody who knows the end of the joke.');
  turn.cue('lid-falls');
  turn.set({ lid: 'loose' });
  turn.tell('I do not remember letting go. The echo goes round the pillars, and is a long time about it.');
}

/** Both stones, on the first night. One of them belongs there. */
function weighDown(turn: HouseTurn): void {
  turn.cue('carry-stones');
  turn.set({ lid: 'held', pair: 'laid' });
  toLid(turn);
  turn.tell('I carry them over, one at a time. I do not run. I walk as one walks past a dog.');
  turn.cue('stone-down');
  turn.say(
    'The one with the flame goes down on the lid as if it had been expected there. The other I lay on top of it, and it only stands there.',
  );
  turn.tell('The candle comes up again.');
}

/** The second stone once more. Only in its own time does it stay. */
function layPair(turn: HouseTurn): void {
  const { variant, flags } = turn.state;
  turn.cue('carry-stone');
  turn.set({ pair: variant === 'before' ? 'held' : 'laid' });
  toLid(turn);
  turn.cue('stone-down');
  if (variant !== 'before') {
    turn.vary('laid-again', [
      'I lay it on top of the other. It stands there, and I do not believe a word of it.',
      'There. It looks no more settled than the last time.',
    ]);
    return;
  }
  turn.tell('The last inch it goes by itself. It settles as the other one did, as if it had been expected.');
  if (flags.ring) goesDown(turn);
  else
    turn.say(
      'A stone laid on a stone, in the summer of the builders. I do not know why I did not see it before.',
    );
}

function knock(turn: HouseTurn): void {
  if (turn.state.flags.knocked) {
    turn.vary('knock-again', [
      'Once was enough. I put my hands in my pockets, so that they know it as well.',
      'No.',
    ]);
    return;
  }
  turn.set({ knocked: true });
  turn.cue('knock-lid');
  turn.say('I knock twice, as one does at a door.');
  turn.cue('knock-back');
  turn.tell('It knocks twice. That is only the echo.', 'I do not knock a third time.');
  turn.cue('knock-third');
  turn.tell('It does.');
  if (turn.state.flags.voice === 'answered') {
    turn.cue('says-yes');
    turn.tell(
      'Then it says \u201cYes.\u201d It is out before it has thought about it. I know that voice. I shave it.',
    );
  } else turn.say('I take my hand away, and I count the fingers.');
}

const wrongHour: Reply[] = [
  'I cut a ring beside the flame. It closes behind the point, as water does behind a boat.',
  'It closes again. It is not that the stone is too hard. It is that the hour is wrong.',
];

function cutFreehand(turn: HouseTurn): void {
  turn.cue('chisel-tries');
  if (turn.state.variant === 'later')
    turn.vary('egg', [
      [
        'I cut a ring beside the flame. This time it stays, for as long as I need to look at it. It is an egg.',
        'I never could draw a circle. The stone seems to think so too, and closes over it. I want something round to go by.',
      ],
      'Another egg. I want something round to go by.',
    ]);
  else turn.vary('closes', wrongHour);
}

function cutByRing(turn: HouseTurn): void {
  if (turn.state.variant !== 'later') {
    turn.cue('chisel-tries');
    turn.say('I stand the iron ring up against the stone, and cut round inside it.');
    turn.vary('closes', wrongHour);
    return;
  }
  turn.say('I stand the iron ring up against the side of the stone, and set the point inside it.');
  turn.cue('mallet-lifts');
  turn.tell('I lift the mallet. Something knocks. It is not I. I have not struck yet.');
  turn.cue('it-waits');
  turn.tell('I hold still, and it waits. I believe that it is waiting for me.');
  turn.cue('chisel');
  turn.drop('chisel');
  turn.set({ ring: true, chisel: 'returned' });
  turn.tell(
    'I strike, and go on striking, all the way round. Nothing answers.',
    'Beside me the flame stands up straight.',
  );
  turn.say(
    'An empty ring. I did that a hundred years too late, and I believe that it was in time.',
    'The head of the mallet has split. I lay the two of them down in the dust. They will find their own way home.',
  );
  if (turn.state.flags.pair === 'held') goesDown(turn);
}

/** The third of the three. The first trace of it comes at once. */
function goesDown(turn: HouseTurn): void {
  turn.cue('goes-down');
  turn.tell('Under the lid something goes away. It goes down, and it has a long way to go.');
}
