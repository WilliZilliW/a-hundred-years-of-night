import type { Handler, HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { studyArea } from './layout';
import { sitDown } from './night';
import { tied } from './state';

type Spot = HotspotDef<HouseFlags>;
type Here = Omit<Spot, 'view'>;

const day = ({ flags }: State): boolean => flags.steps === 'day';
const after = ({ flags }: State): boolean => flags.steps === 'after';

const notMyKnot =
  (what: string): Handler<HouseFlags> =>
  (turn) =>
    turn.say(
      `I could tie up ${what}. It would be my own knot, and I should find it again in the dark. I can undo whatever I have done.`,
    );

/** The obvious thing, and he may try it. His hands then go to another door. */
function nailTheBolts(turn: HouseTurn): void {
  if (turn.state.flags.boltNails) {
    turn.say('There is a nail behind each of them. It would not hold any better with two.');
    return;
  }
  turn.set({ boltNails: true });
  turn.cue('hammers');
  turn.say(
    'I drive a nail into the oak behind each of the bolts, as far as the head. Now they can not be drawn, unless somebody pulls out the nails first.',
    'I stand back, and am pleased with it, for about as long as it takes to put down the hammer.',
  );
}

function nailTheChair(turn: HouseTurn): void {
  if (turn.state.flags.chairNails) {
    turn.say('It has a nail through each foot. I should have to take up the floor.');
    return;
  }
  turn.set({ chairNails: true });
  turn.cue('hammers');
  turn.say(
    'It has the clock before it already. I drive a nail through each of its feet, down between the flags. I rock it. It does not rock.',
    'The heads are as deep in the oak as I can get them. From the chair I can not reach one of them. I have tried.',
  );
}

function tieTheChair(turn: HouseTurn): void {
  if (!turn.state.flags.knot) {
    turn.vary('no-knot', [
      [
        'I know two knots. The one comes undone when somebody pulls at it, and I do not want that. And the other one does not come undone at all.',
        'There ought to be one that holds for as long as I pull, and lets go when somebody else does.',
      ],
      'Not with one of my own knots. I am one of the two who would be pulling at it.',
    ]);
    return;
  }
  turn.set({ line: 'chair' });
  turn.cue('ties-loops');
  turn.say(
    'I lay a loop round each arm of the chair, with the carrier\u2019s knot, and try it with my fist. If I pull, it closes. If I take the short end, and pull at that, it falls open.',
    'The short end is twenty feet long. I have still got hold of it, and I do not know whom I should give it to. Certainly not to myself.',
  );
}

/** Somebody who is in no hurry, and who can not be asked. */
function tieTheClock(turn: HouseTurn): void {
  const { line, wound } = turn.state.flags;
  if (line !== 'chair') {
    turn.say('There is something in that. But first there has to be something at the other end of it.');
    return;
  }
  turn.set({ line: 'clock' });
  turn.drop('clothes-line');
  turn.cue('ties-clock');
  turn.say(
    'I lead the end up over the top of the case, and down to the weight, and make it fast there. Then I take in the slack, until there is a hand\u2019s breadth of it left.',
    wound
      ? 'That is what it comes down in a night. I have wound it every evening for eleven years, and it has never once been early.'
      : 'That is what it comes down in a night. It is hanging a hand\u2019s breadth lower now than it did when I went to bed, and it has never once been early.',
    'At seven it will have hold of the line. Until then it does not care what I say to it.',
  );
}

const spots: Here[] = [
  {
    id: 'grey-mirror',
    area: studyArea('grey', 'mirror', 0),
    label: 'The mirror',
    kind: 'look',
    click: (turn) =>
      turn.say(
        after(turn.state)
          ? 'He rubs his wrists. I rub mine.'
          : 'He looks as if he had been up all night. I know for certain that one of us has.',
      ),
  },
  {
    id: 'grey-clock',
    area: studyArea('grey', 'clock', 0),
    label: (s) => (tied(s.flags) ? 'The clock. It has hold of the line' : 'The clock, and its weights'),
    kind: 'look',
    click: (turn) => {
      if (after(turn.state))
        turn.say('It has come down by a hand\u2019s breadth. I lay my hand on the case, and then I wind it.');
      else if (tied(turn.state.flags))
        turn.say(
          'The line goes up over the case, and down to the weight. There is a hand\u2019s breadth of slack in it, and a whole night in that.',
        );
      else
        turn.vary('grey-clock', [
          [
            'It is right. I do not touch the hand. I have seen where that leads, and I have never come back with anything good.',
            'The weight hangs a hand\u2019s breadth lower than it did last night. That is how one can tell that there has been a night. It does not do it for anybody, and it does not stop for anybody.',
          ],
          'A hand\u2019s breadth, from one evening to the next morning. It is the only thing in here that I would trust with a key.',
        ]);
    },
    use: {
      'clothes-line': tieTheClock,
      hammer: (turn) =>
        turn.say('No. I have done a good many things to that clock, and it has always had the last word.'),
    },
  },
  {
    id: 'grey-shelf',
    area: studyArea('grey', 'shelf', 0),
    label: 'Books. One of them stands out',
    kind: 'look',
    click: (turn) => {
      if (after(turn.state)) {
        turn.say(
          'I have pushed it in. Then I have pulled it out again, by a finger\u2019s width. She is to see that I have had it.',
        );
        return;
      }
      turn.set({ mast: true });
      turn.vary('grey-shelf', [
        [
          'It is the old story of the man who was ten years on his way home. Argus had his name from it, from the dog who waits. There is a hairpin in it, and it is not there.',
          'It is at the place with the singing. He wants to hear it, and he knows that he will want to go. So by daylight, while he is still in his right mind, he has himself tied to the mast.',
          'Whatever he says later on, they are not to undo him. They can not hear it in any case. He has stopped their ears with wax.',
        ],
        'He does not trust himself, and that is why he gets home. He has the rope, and the mast, and wax for the others. He thinks of it beforehand. That is the whole of the trick.',
      ]);
    },
  },
  {
    id: 'grey-window',
    area: studyArea('grey', 'endWindow', 0),
    label: 'The window',
    kind: 'look',
    click: (turn) => {
      if (after(turn.state))
        turn.say(
          'There is a path trodden through the frost. It goes along the wall, and round the corner. It does not come back.',
        );
      else
        turn.vary('grey-window', [
          'There has been a frost. In front of the door the grass is trodden flat, in a neat round place, as if somebody had been waiting for a cab.',
          'It is going to be a short day. The shortest is tomorrow.',
        ]);
    },
  },
  {
    id: 'grey-cabinet',
    area: studyArea('grey', 'cabinet', 0),
    label: 'The cabinet',
    kind: 'look',
    click: (turn) => turn.say('Empty. I have used up everything in it, and everything that it taught me.'),
  },
  {
    id: 'grey-garden-door',
    area: studyArea('grey', 'gardenDoor', 0),
    label: (s) => (s.flags.boltNails ? 'The garden door. The bolts are nailed' : 'The garden door'),
    kind: 'look',
    click: (turn) => {
      const { flags } = turn.state;
      if (after(turn.state)) turn.say('Props, boards, bolts. Nobody has stood anything against the wall.');
      else if (flags.boltNails)
        turn.say(
          flags.sawDown
            ? 'It holds very well. It has never been so well shut. I was not there at the time.'
            : 'Three nails. It would take a hammer to get them out. I have a hammer.',
        );
      else
        turn.vary('grey-garden-door', [
          'It is shut as well as a door can be shut, from the inside. That used to be a comfort. I am on the inside.',
          'In the book about the siege of this house there is one chapter missing, and that is the one in which somebody gets up at night and lets them in.',
        ]);
    },
    use: { hammer: nailTheBolts, 'clothes-line': notMyKnot('that door') },
  },
  {
    id: 'grey-wall',
    area: studyArea('grey', ['markedStone', 'keyWall'], 0),
    label: 'The wall where the key was',
    kind: 'look',
    click: (turn) => turn.say('It has been plastered up by people who knew less about it than I do.'),
  },
  {
    id: 'grey-slit',
    area: studyArea('grey', 'sideWindow', 12),
    label: 'The small window',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'The bars are as good as new, and the new pane is clean on the inside. On the outside there is a mark on it, at about the height at which I would lay my forehead.',
      ),
    use: {
      hammer: (turn) =>
        turn.say(
          'I could throw it out between the bars. Then I should not have it any more, and then I know who would. I am not going to hand it a hammer.',
        ),
    },
  },
  {
    id: 'grey-hearth',
    area: studyArea('grey', 'hearth', 0),
    label: 'The hearth',
    kind: 'look',
    click: (turn) =>
      turn.say('The fire is out. I do not light one. Whatever I light now, I should have to leave burning.'),
  },
  {
    id: 'grey-door',
    area: studyArea('grey', 'innerDoor', 0),
    label: 'The passage, and the kitchen',
    kind: 'go',
    click: (turn) => {
      if (after(turn.state)) {
        turn.say(
          turn.state.flags.herWay === 'cart'
            ? 'There is nobody down there. It is the first time in eleven years that I can hear that.'
            : 'I can hear her on the stairs, with the tea. I shall have to shout, until she has got it out of her ears. First I want to write this down.',
        );
        return;
      }
      turn.cue('down-stairs');
      turn.go({ view: 'daykitchen' });
    },
    use: {
      hammer: (turn) =>
        turn.say(
          'I could nail it up. Then Hester could not get in to me, and I could not get out to her. That is the wrong way round on both sides.',
        ),
      'clothes-line': (turn) =>
        turn.say(
          'I could tie the end to the latch, and when she came in with the tea in the morning she would undo me. Then she would have to come in. And I can call her in at any hour of the night.',
        ),
    },
  },
  {
    id: 'grey-candles',
    area: studyArea('grey', 'candleB', 14),
    label: 'The candles',
    kind: 'look',
    click: (turn) =>
      turn.vary('grey-candles', [
        'Two new ones. Something has run down the side of the last ones, and has gone hard. It is quite soft if one holds it in one\u2019s hand for a while.',
        'They are for tonight.',
      ]),
    use: {
      'clothes-line': (turn) =>
        turn.say(
          'The flame would burn through it, sooner or later. It would be sooner if the candle burnt well, and later if somebody stood outside. I do not want to have it settled by that.',
        ),
    },
  },
  {
    id: 'grey-diary',
    area: studyArea('grey', 'diary', 0),
    label: 'My diary',
    kind: 'act',
    click: (turn) => {
      if (after(turn.state) && !turn.state.flags.twentiethWritten) {
        turn.set({ twentiethWritten: true });
        turn.cue('write');
      }
      turn.cue('journal');
    },
  },
  {
    id: 'grey-heap',
    area: { x: 272, y: 812, w: 248, h: 112 },
    label: 'A little heap of grey dust',
    kind: 'look',
    click: (turn) =>
      turn.vary('grey-heap', [
        'He lay there every night, and slept, and would have waked me. I have been a good deal less safe for three days than I knew.',
        'The other one waited for twenty years. Nine is not so bad, for a dog.',
      ]),
  },
  {
    id: 'grey-chair',
    when: day,
    area: studyArea('grey', 'theChair', 0),
    label: ({ flags }) =>
      tied(flags)
        ? 'My chair. Sit down, and wait for the night'
        : flags.line === 'chair'
          ? 'My chair, with two loops on it'
          : 'My chair. Sit down, and wait for the night',
    kind: 'act',
    click: sitDown,
    use: { 'clothes-line': tieAgain, hammer: nailTheChair },
  },
  {
    id: 'grey-arm',
    when: after,
    area: studyArea('grey', 'theChair', 0),
    label: 'My chair, and what is written on the arm of it',
    kind: 'look',
    click: (turn) =>
      turn.vary('grey-arm', [
        [
          'I HAVE A KEY. It has been written with a finger, in the dust, and the finger is mine. There is grey under the nail.',
          'I know which key. It fell out of my pocket, and I heard it fall, for a long time, and then I did not hear it any more.',
        ],
        'I blow on it, and it is gone. That does not make any difference to it.',
      ]),
  },
];

function tieAgain(turn: HouseTurn): void {
  if (turn.state.flags.line === 'chair')
    turn.say('The loops are as they should be. It is the end of it that I do not know what to do with.');
  else tieTheChair(turn);
}

export const daySpots: Spot[] = spots.map((spot) => ({
  ...spot,
  view: 'grey',
  when: (s) => (day(s) || after(s)) && (spot.when?.(s) ?? true),
}));

/** What he has on him, for everything that it is not meant for. */
export function useAnything(turn: HouseTurn, item: string): boolean {
  if (item === 'clothes-line')
    turn.vary('line-anything', [
      'I could tie that up. It has done nothing. It is not that which walks about at night.',
      'It is not the things that want tying.',
    ]);
  else if (item === 'hammer')
    turn.vary('hammer-anything', [
      'I could drive a nail into that. I have two pounds of them. It would not help anybody.',
      'Whatever I nail up with this, I can open with it. I keep having to tell myself so.',
    ]);
  else return false;
  return true;
}
