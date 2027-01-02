import type { HotspotDef, TalkDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { kitchenArea, studyArea } from './layout';
import { asHeFoundIt } from './state';

type Spot = HotspotDef<HouseFlags>;
type Here = Omit<Spot, 'view'>;

/** The builders' noon, and this time the one who comes is not he. Nobody knows that the house is going to be like that. */
const room: Here[] = [
  {
    id: 'noon-window',
    area: studyArea('room', 'endWindow', 0),
    label: 'The window',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It is a fine day. There are rooks. One can see a long way, and there is nothing that one would have to look out for.',
      ),
  },
  {
    id: 'noon-clock',
    area: studyArea('room', 'clock', 0),
    label: 'The clock, under a sheet',
    kind: 'go',
    click: (turn) => turn.go({ view: 'clock' }),
  },
  {
    id: 'noon-niche',
    area: studyArea('room', 'cabinet', 0),
    label: 'A niche, and no door to it yet',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'PROPS IN HERE WHEN DONE. The chalk is fresh. They are going to do just that, and hang the door this afternoon, and look for the key until it is dark.',
      ),
  },
  {
    id: 'noon-opening',
    area: studyArea('room', ['gardenDoor', 'keyWall', 'sideWindow'], 0),
    label: 'The opening in the wall',
    kind: 'go',
    click: (turn) => turn.go({ view: 'door' }),
  },
  {
    id: 'noon-hearth',
    area: studyArea('room', 'hearth', 0),
    label: 'The hearth, and a cap',
    kind: 'look',
    click: (turn) =>
      turn.say('It is swept and cold. I hang the cap a little straighter. Nobody will notice that.'),
  },
  {
    id: 'noon-steps',
    area: studyArea('room', 'innerDoor', 0),
    label: 'The old door, and the steps down to the kitchen',
    kind: 'go',
    click: (turn) => turn.go({ view: 'kitchen' }),
  },
  {
    id: 'noon-trestle',
    area: studyArea('room', 'table', 0),
    label: 'Three mugs of tea',
    kind: 'look',
    click: (turn) =>
      turn.vary('noon-trestle', [
        'They are still steaming. He wrote that whenever he came here, and I had thought that it was the house. But it is only that they have just gone out.',
        'I could leave a note for them. There is nobody to tell. They would read it, and they would be very kind to him when he comes.',
      ]),
  },
  {
    id: 'noon-lock',
    when: (s) => s.flags.leaf === 'carried',
    area: studyArea('room', 'lock', 24),
    label: 'A new lock, and its key on a string',
    kind: 'take',
    click: wrapKey,
    use: { 'blank-leaf': wrapKey },
  },
];

function wrapKey(turn: HouseTurn): void {
  turn.cue('wraps-key');
  turn.drop('blank-leaf');
  turn.set({ leaf: 'packet' });
  turn.give('packet');
  turn.say(
    'It is the lock for the cabinet. The key hangs on it by a string, and has never yet been turned.',
    'If I leave it here, they will put it in an envelope, and he will have it from the first day, and will never need to look for anything.',
    'I wrap it in the leaf, and wind the string round it. It fits as if it had been cut to measure.',
  );
}

/** A stone with nothing on it. He saw it in the other house, and did not know what to make of it. */
function pullStone(turn: HouseTurn): void {
  const { flags } = turn.state;
  if (asHeFoundIt(flags)) {
    turn.say('It sits as it should. I leave it alone. That is harder than one would think.');
    return;
  }
  turn.cue('pull-stone');
  turn.set({ blankStone: 'out' });
  turn.say(
    flags.leaf === 'wall'
      ? 'It comes out again. The packet lies where I have put it.'
      : 'There is no mortar round this one. It comes out as if somebody had told it that I was coming. Behind it there is room for two fists.',
  );
}

function pushStoneBack(turn: HouseTurn): void {
  turn.cue('stone-home');
  turn.set({ blankStone: 'in' });
  const { flags } = turn.state;
  if (asHeFoundIt(flags)) {
    itIsAsItWas(turn);
    return;
  }
  turn.say(
    flags.leaf === 'wall'
      ? 'It is in again, and there is a key behind it. And there is nothing about it that would make anybody look twice. He would have to take the whole wall down.'
      : 'It is in again. There is nothing behind it yet.',
  );
}

const itIsAsItWas = (turn: HouseTurn): void =>
  turn.say(
    'So. I go back as far as the middle of the room, and look at it from there, as he did. I have read that page often enough. I can not find anything that is different.',
  );

const door: Here[] = [
  {
    id: 'noon-props',
    area: studyArea('door', 'gardenDoor', 0),
    label: 'Two props under the lintel',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'They are holding up the wall. They are new, and the iron on their feet is blue. They have a long way to go.',
      ),
  },
  {
    id: 'noon-floor',
    area: studyArea('door', 'doorFloor', 0),
    label: 'A gap in the floor, and wet mortar',
    kind: 'look',
    click: (turn) =>
      turn.say('That is his. He comes and sees to that himself. I take care that I do not step in it.'),
  },
  {
    id: 'noon-stone',
    area: studyArea('door', 'looseStone', 6),
    label: 'A dressed stone',
    kind: 'look',
    click: (turn) => turn.say('NOT WANTED. I know better, and I hold my tongue.'),
  },
  {
    id: 'noon-slit',
    area: studyArea('door', 'sideWindow', 0),
    label: 'The small window',
    kind: 'look',
    click: (turn) =>
      turn.say('Clean new glass, and a garden in it. I stand there for longer than I need to.'),
  },
  {
    id: 'noon-wall',
    area: studyArea('door', 'keyWall', 0),
    label: 'The wall, half built',
    kind: 'look',
    click: (turn) =>
      turn.say('It has been bedded in, all but the one stone. I have tried them all. I had to be sure.'),
  },
  {
    id: 'blank-stone',
    when: (s) => s.flags.blankStone === 'in',
    area: studyArea('door', 'markedStone', 0),
    label: (s) => (s.flags.flameCut ? 'A stone with a flame on it' : 'A stone with nothing on it'),
    kind: 'act',
    click: pullStone,
    use: {
      'point-mallet': (turn) => {
        if (turn.state.flags.flameCut) turn.say('It has one. One is enough, and he found it.');
        else turn.talk('which-mark');
      },
      packet: (turn) => turn.say('Behind it, and not on it. It would have to come out first.'),
    },
  },
  {
    id: 'hollow-stone',
    when: (s) => s.flags.blankStone === 'out',
    area: studyArea('door', 'markedStone', 0),
    label: (s) => (s.flags.leaf === 'wall' ? 'A packet, in a hollow' : 'A hollow in the wall'),
    kind: 'look',
    click: (turn) =>
      turn.say(
        turn.state.flags.leaf === 'wall'
          ? 'It leans against the back of it. It looks like something that somebody has hidden.'
          : 'It is dry in there, and about as deep as my hand. It is a good place. I have always thought so.',
      ),
    use: {
      packet: (turn) => {
        turn.cue('packet-in');
        turn.drop('packet');
        turn.set({ leaf: 'wall' });
        turn.say(
          'I lean it against the back, so that it can be seen at once by somebody who takes the stone out.',
          'It is going to lie there for eleven years. He is going to sit three yards away from it, every evening.',
        );
      },
      'point-mallet': (turn) => turn.say('Not in there. Nobody would see it.'),
      'blank-leaf': (turn) => turn.say('There ought to be something in it. That is what it was for.'),
    },
  },
  {
    id: 'pulled-stone',
    when: (s) => s.flags.blankStone === 'out',
    area: studyArea('door', 'pulledStone', 0),
    label: 'The stone, on the floor',
    kind: 'act',
    click: pushStoneBack,
    use: {
      'point-mallet': (turn) =>
        turn.say(
          'It would only jump about on the floor. Somebody ought to hold it, and the wall does that better than I do.',
        ),
    },
  },
];

const kitchen: Here[] = [
  {
    id: 'noon-up',
    area: kitchenArea('kitchen', 'steps', 0),
    label: 'The steps up to the study',
    kind: 'go',
    click: (turn) => turn.go({ view: 'room' }),
  },
  {
    id: 'noon-cellar',
    area: kitchenArea('kitchen', 'cellarDoor', 0),
    label: 'The cellar door',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'NOT THIS. There is a cross over it. So they knew. I lay my ear to it, and it is quiet. It has the whole time in the world.',
      ),
  },
  {
    id: 'noon-brazier',
    area: kitchenArea('kitchen', 'brazier', 0),
    label: 'A brazier, and a kettle',
    kind: 'look',
    click: (turn) =>
      turn.say('It is singing a little. I had forgotten that there are noises which one need not listen to.'),
  },
  {
    id: 'noon-crates',
    area: kitchenArea('kitchen', 'dresser', 0),
    label: 'Crates',
    kind: 'look',
    click: (turn) => turn.say('KITCHEN. THIS WAY UP. She has packed the plates in his shirts.'),
  },
  {
    id: 'noon-table',
    area: kitchenArea('kitchen', 'table', 0),
    label: 'Boards on trestles',
    kind: 'look',
    click: (turn) => turn.say('A loaf, a plumb line, and three caps. I leave all of it exactly as it is.'),
  },
  {
    id: 'noon-tools',
    when: (s) => s.flags.tools === 'boards',
    area: kitchenArea('kitchen', 'point', 0),
    label: 'A mason\u2019s point and a mallet',
    kind: 'take',
    click: (turn) => {
      turn.cue('take-chisel');
      turn.set({ tools: 'carried' });
      turn.give('point-mallet');
      turn.say(
        'A steel point, and a mallet with a hollow in it from hitting the same place. They will not need them before one.',
      );
    },
  },
];

/** While the point goes into the stone, somebody outside hears it. */
function cutFlame(turn: HouseTurn): void {
  turn.cue('cuts-flame');
  turn.set({ flameCut: true });
  turn.tell('Three blows, and then a smaller one. Outside the talk stops.');
  turn.cue('nobody-comes-in');
  turn.tell('It stays like that for a long time. One of them says something, quietly. Nobody comes in.');
  turn.say(
    'Then somebody laughs, a little too loudly, and they talk on. So that is why one never sees them. They have heard something in here before.',
    'It is a small flame, and it leans to one side. I have seen it before. I had taken it for the work of somebody who could not do it any better.',
  );
  if (asHeFoundIt(turn.state.flags)) itIsAsItWas(turn);
}

const notThat = (line: string) => (turn: HouseTurn) => turn.vary(line, [[line, 'I lower the mallet again.']]);

export const talks: Record<string, TalkDef<HouseFlags>> = {
  'which-mark': {
    start: 'mark',
    nodes: {
      mark: {
        lines: [
          {
            text: 'There are three marks in this house. I hold the point against the stone, and try to remember.',
          },
        ],
        options: [
          {
            text: 'An empty ring.',
            run: notThat(
              'That is for a hundred years from now. He would have gone there to look for it, and it would have been rust.',
            ),
          },
          {
            text: 'A stone on a stone.',
            run: notThat(
              'That is for today. But he did not know that yet, and there are stones on stones all over this wall.',
            ),
          },
          { text: 'A flame.', run: cutFlame },
          { text: 'Think about it first.' },
        ],
      },
    },
  },
};

/** Why it is too early to go back, or nothing if it is not. */
export const notYet = ({ flags }: State): string | undefined =>
  flags.leaf === 'carried'
    ? 'I have come for one thing, and it still lies there on the trestle, on its string.'
    : flags.leaf === 'packet'
      ? 'With this in my pocket? He would look for it until he was a hundred.'
      : flags.blankStone === 'out'
        ? 'The stone lies on the floor. They would put the key in an envelope after all, and shake their heads.'
        : !flags.flameCut
          ? 'It is in there, and nobody would ever know. There was something on that stone. It was the only reason why he looked.'
          : undefined;

const at =
  (view: string) =>
  (spot: Here): Spot => ({ ...spot, view });

export const beforeSpots: Spot[] = [
  ...room.map(at('room')),
  ...door.map(at('door')),
  ...kitchen.map(at('kitchen')),
];
