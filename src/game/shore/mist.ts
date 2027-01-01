import type { HotspotDef, Reply } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { areaOf } from '../study/layout';
import { cameAshore } from './night';
import { bare, watched } from './state';

type Spot = HotspotDef<HouseFlags>;
type GoneFlag =
  'chairGone' | 'mirrorGone' | 'shelfGone' | 'hearthGone' | 'cabinetGone' | 'windowGone' | 'innerGone';

const rising = ({ flags }: State) => flags.mist === 'rising';
const room = (spot: Spot): Spot => ({ ...spot, when: (s) => rising(s) && (spot.when?.(s) ?? true) });

/**
 * As long as he looks at the two lights they stay. Whatever else he turns to, they are gone when he looks up. Comes
 * first in everything that can be clicked in the mist but the window.
 */
function lookAway(turn: HouseTurn): void {
  if (!watched(turn.state.flags)) return;
  turn.say('I turn my back on it. That costs me more than the fever did.');
  turn.set({ pane: 'gone' });
  turn.cue('lights-go');
  turn.tell('When I look up again there is only mist, where the two lights were.');
}

/** One more thing goes, and what it has kept for him is the last of it. */
const goodbye =
  (flag: GoneFlag, going: string, kept: Reply[]) =>
  (turn: HouseTurn): void => {
    lookAway(turn);
    turn.set({ [flag]: true } as Partial<HouseFlags>);
    turn.cue('goes');
    turn.tell(going);
    turn.say(...(kept as string[]));
    if (left(turn.state) === 0 && !bare(turn.state.flags)) turn.cue('sea-nearer');
  };

/** How many of the plain things are still there. */
function left({ flags }: State): number {
  return [
    flags.chairGone,
    flags.mirrorGone,
    flags.shelfGone,
    flags.hearthGone,
    flags.cabinetGone,
    flags.windowGone,
    flags.innerGone,
  ].filter((gone) => !gone).length;
}

function candles(turn: HouseTurn): void {
  const { pane } = turn.state.flags;
  if (pane !== 'own') {
    turn.vary('mist-candles', [
      'I do not let go of those. They tell me when there is somebody here. They are as pale as two wax matches, but they stand straight.',
      'They stand straight. I should like to be sure of every window before I do without them.',
    ]);
    return;
  }
  turn.say('They stand quite straight. There is nobody here, then, and I can let them go.');
  turn.set({ candlesGone: true, pane: 'left' });
  turn.cue('candles-pale');
  turn.say(
    'They do not go out. They get paler than what is round them, and after that one can not find them. The table goes with them, and my diary on the table.',
  );
  turn.cue('two-left');
  turn.tell('The candles have gone. The two lights in the window have not.');
}

function sideWindow(turn: HouseTurn): void {
  switch (turn.state.flags.pane) {
    case 'none':
      turn.set({ pane: 'seen' });
      turn.cue('two-lights');
      turn.tell('Two small lights, close together, in the side window. I know the height.');
      turn.say('I have not breathed for some time. I look at my candles. They stand straight.');
      return;
    case 'seen':
      turn.set({ pane: 'own' });
      turn.say(
        'There are two lights, and there are two candles. Hester had a new pane put in while I was ill.',
        'I am looking at my own candles in it. I have been afraid of my own candles.',
      );
      return;
    case 'own':
      turn.vary('pane-own', [
        'Two candles, and two lights. I move my head, and they stay where they are. Glass does that, I believe.',
        'My own candles. I have counted them again.',
      ]);
      return;
    case 'left':
      turn.set({ pane: 'bare' });
      turn.cue('goes');
      turn.tell('The bars go, and the new pane, and the wall round them. The two lights stay.');
      turn.say(
        'There is nothing between us now. I do not know how far away they are. One can not tell, without a wall.',
      );
      return;
    default:
      turn.vary('bare-lights', [
        'Everything else in here goes when I have looked at it for long enough. This is the other way about. It stays for as long as I look.',
        'I look at it, and it looks at me, and neither of us will be the first to stop. One of us ought to be wiser than that.',
      ]);
  }
}

function argus(turn: HouseTurn): void {
  const { flags } = turn.state;
  if (watched(flags)) {
    turn.say(
      'I look at the dog instead. He is quite an ordinary dog, with straw in his coat. I look at him for as long as I can.',
    );
    turn.set({ pane: 'gone' });
    turn.cue('lights-go');
    turn.tell('When I look up again there is only mist, where the two lights were.');
  } else if (flags.well === 'heard') {
    turn.set({ well: 'sure' });
    turn.say(
      'He has got up, and gone and sat down before the garden door, with his head on one side. He has not been wrong about that door since October.',
    );
    turn.cue('tail');
    turn.tell('He wags his tail. Not much. Twice.');
    turn.say(
      'He has never done that at that door. And it has not asked to be let in.',
      'Everything that has had a voice out there has wanted to come in. This one only wants to know what has kept me.',
    );
  } else if (flags.well === 'sure')
    turn.say('He looks at the door, and then at me, like somebody who has his hat on already.');
  else
    turn.vary('mist-argus', [
      'I say goodbye to him as well, to be thorough. He takes no notice. He is not a thing.',
      'He has lifted his head, and listens to the same as I do. His coat does not stand up. I make a note of that.',
      'He lies where the hearthrug is, or was, and there is nothing pale about him.',
    ]);
}

function gardenDoor(turn: HouseTurn): void {
  lookAway(turn);
  const { flags } = turn.state;
  if (!bare(flags)) {
    turn.vary('mist-door', [
      'That one I do not say goodbye to. Three bolts, three boards, two props, and a stone that I fetched a long way. As long as there is a room, it is shut.',
      'No. Everything else may go that wants to. I have my reasons, and they are all on the other side of it.',
    ]);
    return;
  }
  if (flags.well === 'sure') {
    turn.say('I have had my hand on that door since October. I take it away.');
    turn.cue('door-goes');
    turn.tell('The boards go, and the props, and the bolts, and the stone. And then the door.');
    cameAshore(turn);
    return;
  }
  if (flags.well === 'none') {
    turn.set({ well: 'heard' });
    turn.cue('well');
    turn.say({ speaker: 'Behind the door', text: 'Well?' });
    turn.say(
      'It is not loud. It is what one says to somebody who has kept one waiting.',
      'I do not open. It has had Hester\u2019s voice, behind that door, and it has had mine. It has had time to learn another.',
    );
    return;
  }
  turn.vary('mist-door-heard', [
    'I lay my ear against the boards. I can not hear if it is what it says. I never could. There is somebody in here who can.',
    'I ask who it is. I am not told. I only hear the sea, and somebody waiting.',
  ]);
}

/** From far to near, as in the room. */
const spots: Spot[] = [
  {
    id: 'mist-clock',
    view: 'room',
    area: areaOf('room', 'clock', 0),
    label: 'The clock',
    kind: 'look',
    click: (turn) => {
      lookAway(turn);
      turn.vary('mist-clock', [
        'I say good night to the clock with the rest. It does not take it as meant for it.',
        'It stands there as black as before, and goes. Everything else in here has the manners to leave.',
        'I look at it for a long time. It is I who get paler.',
      ]);
    },
  },
  {
    id: 'mist-shelf',
    view: 'room',
    when: ({ flags }) => !flags.shelfGone,
    area: areaOf('room', 'shelf', 0),
    label: 'My books',
    kind: 'act',
    click: goodbye('shelfGone', 'They go from the top, in good order, like people leaving a church.', [
      'Four hundred volumes. I find that I remember what they were about, and not why I wanted to know.',
      'One has stayed. It stands on nothing, where the third shelf was. It was never mine.',
    ]),
  },
  {
    id: 'her-novel',
    view: 'room',
    when: ({ flags }) => flags.shelfGone && flags.novel === 'shelf',
    area: { x: 696, y: 478, w: 104, h: 104 },
    label: 'A book that has not gone',
    kind: 'take',
    click: (turn) => {
      lookAway(turn);
      turn.set({ novel: 'carried' });
      turn.give('novel');
      turn.cue('take-novel');
      turn.say(
        'It is a novel, in green cloth, and it is hers. There is a hairpin in it, at page 211.',
        'She always read the last page first. This once I had made her promise not to. So she never learnt how it ended, and that is my doing.',
      );
    },
  },
  {
    id: 'mist-window',
    view: 'room',
    when: ({ flags }) => !flags.windowGone,
    area: areaOf('room', 'endWindow', 0),
    label: 'The blind, and the window behind it',
    kind: 'act',
    click: goodbye('windowGone', 'The blind goes, and then the window. Behind it there is more mist.', [
      'I had rather expected something to be standing there. One gets into the habit.',
      'She wanted a house with a window at the end of every room. I had forgotten that. It was in the window.',
    ]),
  },
  {
    id: 'mist-inner',
    view: 'room',
    when: ({ flags }) => !flags.innerGone,
    area: areaOf('room', 'innerDoor', 0),
    label: 'The old door, and Hester behind it',
    kind: 'act',
    click: goodbye('innerGone', 'The old door goes. I hope that the stairs behind it are still there.', [
      'I say it quietly. At the top of those stairs my sister is asleep, and she needs it.',
      'She is the only one left who knew her. We have not spoken of it since we came here. We have spoken of coal.',
    ]),
  },
  {
    id: 'mist-cabinet',
    view: 'room',
    when: ({ flags }) => !flags.cabinetGone,
    area: areaOf('room', 'cabinet', 0),
    label: 'The cabinet',
    kind: 'act',
    click: goodbye('cabinetGone', 'The cabinet goes, as if nobody had ever locked it.', [
      'I spent a whole night getting into that.',
      'She would have asked what I kept in it. I should have had to say: Nothing. For eleven years.',
    ]),
  },
  {
    id: 'mist-mirror',
    view: 'room',
    when: ({ flags }) => !flags.mirrorGone,
    area: areaOf('room', 'mirror', 0),
    label: 'The mirror',
    kind: 'act',
    click: goodbye('mirrorGone', 'I am in it for a moment after it has gone. Then I am not.', [
      'She used to wish the mirror good morning, and not me. It was explained to me that the mirror looked more in need of it.',
      'I had forgotten that. It was in the mirror.',
    ]),
  },
  {
    id: 'mist-hearth',
    view: 'room',
    when: ({ flags }) => !flags.hearthGone,
    area: areaOf('room', 'hearth'),
    label: 'The fire',
    kind: 'act',
    click: goodbye('hearthGone', 'The fire goes as breath goes off a pane. It is warm to the last.', [
      'She was always cold. She put her hands into my sleeves, in company, and went on talking to the bishop.',
      'I had forgotten that. It was in the fire.',
    ]),
  },
  {
    id: 'mist-side-window',
    view: 'room',
    when: ({ flags }) => flags.pane !== 'gone',
    area: areaOf('room', 'sideWindow', 20),
    label: ({ flags }) =>
      watched(flags)
        ? 'Two lights'
        : flags.pane === 'own'
          ? 'My candles, in the new pane'
          : 'The side window',
    kind: 'look',
    click: sideWindow,
  },
  {
    id: 'mist-garden-door',
    view: 'room',
    area: areaOf('room', 'gardenDoor'),
    label: 'The garden door',
    kind: 'act',
    click: gardenDoor,
  },
  {
    id: 'mist-argus',
    view: 'room',
    when: ({ flags }) => flags.well === 'none',
    area: { x: 280, y: 810, w: 240, h: 120 },
    label: 'Argus',
    kind: 'look',
    click: argus,
  },
  {
    id: 'mist-argus-door',
    view: 'room',
    when: ({ flags }) => flags.well !== 'none',
    area: { x: 1226, y: 612, w: 156, h: 250 },
    label: 'Argus. He has got up',
    kind: 'look',
    click: argus,
  },
  {
    id: 'mist-candles',
    view: 'room',
    when: ({ flags }) => !flags.candlesGone,
    area: areaOf('room', 'table', 0),
    label: 'The candles, and the table under them',
    kind: 'act',
    click: candles,
  },
  {
    id: 'mist-diary',
    view: 'room',
    when: ({ flags }) => !flags.candlesGone,
    area: areaOf('room', 'diary', 0),
    label: 'My diary',
    kind: 'look',
    click: (turn) =>
      turn.vary('mist-diary', [
        'I have not written anything yet. It will have to wait. It is used to that.',
        'The last page is blank. I do not know why I should have taken it for a reproach.',
      ]),
  },
  {
    id: 'mist-chair',
    view: 'room',
    when: ({ flags }) => !flags.chairGone,
    area: areaOf('room', 'armchair', 0),
    label: 'My chair',
    kind: 'act',
    click: goodbye(
      'chairGone',
      'The chair grows pale. Then it is only the shape of a chair. Then it is not.',
      [
        'It had waited until I was out of it.',
        'She sat with her feet under her, in every chair. I had forgotten that. It was in the chair.',
      ],
    ),
  },
];

export const mistSpots: Spot[] = spots.map(room);
