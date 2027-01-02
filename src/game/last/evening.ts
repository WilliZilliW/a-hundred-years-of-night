import type { HotspotDef, Line } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { studyArea } from './layout';
import { allDone, LAST, sheIsUpstairs } from './state';

type Spot = HotspotDef<HouseFlags>;
type Here = Omit<Spot, 'view'>;

export const he = (text: string): Line => ({ speaker: 'He', text });
export const hester = (text: string): Line => ({ speaker: 'Hester', text });

/** The last page with writing on it. He has come as far as the middle of it. */
export function openEleventh(turn: HouseTurn): void {
  turn.cue('page-turns');
  for (const item of turn.state.items) turn.drop(item);
  turn.set({ ...LAST, lifted: 2, chapter: 11, last: 'evening', twentiethWritten: true, undone: 0, blind: 0 });
  turn.go({ view: 'room', variant: 'now' });
  turn.cue('page-opens');
  turn.tell('The longest night of the year. The entry is a short one, and stops half-way down the page.');
  turn.tell('He is sitting in his chair. I have never seen him from here before.');
  turn.say('I had thought that he would be taller.');
  turn.talk('pen');
}

/** He can not hold it any more, and it has to be somebody's. */
export function takePen(turn: HouseTurn): void {
  const { trust } = turn.state.flags;
  turn.cue('pen-laid-down');
  turn.say(
    'He pushes it over the table with the side of his hand, until the nib points at me.',
    he('You may as well have it.'),
    he(
      trust === 'hand'
        ? 'I was told that I had better trust you. I did not know at the time that it was you. I ought to have done this sooner.'
        : trust === 'hester'
          ? 'I was told that I had better trust my sister. I have asked her. She says that I am to give it to you, and to sit up straight.'
          : 'I was told once whom I had better trust, and I have lost the word. I have had to work it out for myself.',
    ),
    'I take it. It is still warm.',
    he(
      'Somebody hid a key in my wall, in paper that I had not bought yet. I have had seven weeks to think about that. It was you.',
    ),
    he(
      'And I believe that you have not done it yet. There is a stone in that other house, and there is nothing on it.',
    ),
    he(
      'And this afternoon I turned back to the first page. The margin is empty. I could have sworn that it was not.',
    ),
  );
  turn.cue('lid-laid-back');
  turn.tell('Deep down in the house something heavy is laid back on stone. It is done with great care.');
  turn.set({ last: 'given' });
  turn.say(
    he('That is the lid.'),
    'They shut it three times, he and his sister. I have read every word of it. And it has his key.',
    he('It is coming up from below. I never once thought of below.'),
  );
}

/** When the last of the three things has been done, it stands at the door. */
export function perhapsReady(turn: HouseTurn): void {
  if (turn.state.flags.last !== 'given' || !allDone(turn.state.flags)) return;
  turn.set({ last: 'page' });
  turn.go({ view: 'room' });
  turn.cue('leans-on-old');
  turn.tell('Something leans on the old door, slowly, and goes on leaning. The two props take the weight.');
  turn.say(
    he('There is half a page left. I think that you had better begin.'),
    'There is room at the table for two.',
  );
}

/** He calls her, and this time it is he who calls. */
export function callHer(turn: HouseTurn): void {
  turn.say(he('Hester? You need not come down. I only wanted to say so.'));
  turn.cue('house-listens');
  turn.tell(
    'For a while there is nothing. Then a key is turned upstairs, and somebody comes down. She is not hurrying.',
  );
  turn.cue('she-comes-down');
  turn.set({ herPlace: 'fire' });
  turn.say(
    hester('You have never yet told me that I need not.'),
    'She has her knitting with her. She moves her chair to the fire, with its back to the room, and sits down in it.',
    hester('Good evening.'),
    'She says it to the empty place at the table. That is where I am.',
  );
}

/** A prop is as long as a man, and there are two of them, and one goes at a time. */
export function takeProp(turn: HouseTurn): void {
  const { taken } = turn.state.flags;
  if (turn.has('prop')) {
    turn.say('One at a time. It is as long as I am, and it has opinions about corners.');
    return;
  }
  turn.cue('prop-comes-away');
  turn.set({ taken: (taken + 1) as 1 | 2 });
  turn.give('prop');
  if (taken === 0)
    turn.say(
      'It comes away as easily as if it had been waiting for somebody to ask. The door does not so much as creak.',
      he('That has stood there since the beginning of November.'),
      'He is not looking at me. He is looking at the prop.',
    );
  else
    turn.say(
      'And the other one. Three boards are left, and three bolts, and nobody on the other side of them.',
      he('That was the easy door, then.'),
      'I have written that down somewhere. Or I am going to.',
    );
}

/** Here there has always been a stone for it. */
export function setProp(turn: HouseTurn): void {
  const { flags } = turn.state;
  if (flags.lock !== 'fell') {
    turn.say(
      'Not yet. There is a key on the wrong side of the cellar door, and somebody is learning how to turn it. It would be up these stairs before I had the second one in its place.',
    );
    return;
  }
  if (sheIsUpstairs(flags)) {
    turn.say(
      'He looks up at the ceiling.',
      he('My sister would be on the wrong side of that.'),
      'So she would. I put it down again.',
    );
    return;
  }
  turn.drop('prop');
  turn.cue('prop-finds-stone');
  turn.set({ oldDoor: (flags.oldDoor + 1) as 1 | 2 });
  if (flags.oldDoor === 0) {
    turn.say(
      'The iron goes into the hollow in the stone as a foot goes into an old shoe. It has been worn by this, and not by one only.',
      he('I have stubbed my toe on that for eleven years. I thought that they had had a draught.'),
    );
    turn.cue('needle-falls');
    turn.tell('Down in the kitchen something thin and bright falls on the flags. That was the needle.');
    return;
  }
  turn.say(
    'And the second one beside it. They might have been cut to measure. The house was never built to keep anybody out of it from the garden.',
  );
  turn.cue('comes-to-old-door');
  turn.tell('Somebody comes along the passage, and stops. The handle goes down.');
  turn.cue('handle-let-go');
  turn.tell('It stays down for as long as one needs to think. Then it is let go again, quite gently.');
  if (flags.herWay === 'cart')
    turn.say(
      he('That is not my sister. She would have said something by now.'),
      'The first time it was, and she had a plate of bread and butter. I had been just as frightened.',
    );
  else
    turn.say(
      he('And that was not a plate of bread and butter.'),
      'The first time it was. I had been just as frightened.',
    );
  perhapsReady(turn);
}

const room: Here[] = [
  {
    id: 'last-mirror',
    area: studyArea('room', 'mirror', 0),
    label: 'The mirror',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'There is the table in it, and the two candles, and he. I move from one side to the other. It makes no difference.',
      ),
  },
  {
    id: 'last-clock',
    area: studyArea('room', 'clock', 0),
    label: 'The clock',
    kind: 'go',
    click: (turn) => turn.go({ view: 'clock' }),
  },
  {
    id: 'last-shelf',
    area: studyArea('room', 'shelf', 0),
    label: 'Books',
    kind: 'look',
    click: (turn) => turn.say('I read the backs of them. I own two of these. I have never finished either.'),
  },
  {
    id: 'last-window',
    area: studyArea('room', 'endWindow', 0),
    label: 'The blind is down',
    kind: 'look',
    click: (turn) =>
      turn.vary('last-window', [
        'I lift a corner of it. There is frost on the grass, and nothing else. It goes on for a long way.',
        'I leave it as it is. He has hooked it every night since the first page, and I find that I have begun to care about the hook.',
      ]),
  },
  {
    id: 'last-cabinet',
    area: studyArea('room', 'cabinet', 0),
    label: 'The cabinet',
    kind: 'look',
    click: (turn) =>
      turn.say(
        turn.state.flags.keyHidden
          ? 'PROPS IN HERE WHEN DONE. And then they turned the key, and could not find it in the evening. I am sorry about that.'
          : 'It stands open, and is empty. It took him a whole night to get into it. He needed a key for that, and the key was in the wall.',
      ),
  },
  {
    id: 'last-garden-door',
    area: studyArea('room', ['gardenDoor', 'keyWall'], 0),
    label: (s) =>
      s.flags.taken === 2 ? 'The garden door. Nobody wants it' : 'The garden door, and two props',
    kind: 'go',
    click: (turn) => turn.go({ view: 'door' }),
  },
  {
    id: 'last-slit',
    area: studyArea('room', 'sideWindow', 12),
    label: 'The small window',
    kind: 'look',
    click: (turn) => turn.say('Four stars. I count them for him, since he has stopped doing it.'),
  },
  {
    id: 'last-hearth',
    area: studyArea('room', 'hearth', 0),
    label: 'The fire',
    kind: 'look',
    click: (turn) =>
      turn.say(
        turn.state.flags.herWay === 'cart'
          ? 'It burns well. Somebody has counted the wood for one night, and for one person. She wants to be back before it is used up.'
          : 'It burns well. I hold out my hands to it, and it is only paper that I feel.',
      ),
  },
  {
    id: 'last-old-door',
    area: studyArea('room', 'innerDoor', 0),
    label: (s) =>
      s.flags.oldDoor === 2
        ? 'The old door, and two props'
        : s.flags.oldDoor === 1
          ? 'The old door, and one prop'
          : 'The old door, and the steps down to the kitchen',
    kind: 'go',
    click: (turn) => turn.go({ view: 'olddoor' }),
    use: {
      prop: (turn) => {
        turn.go({ view: 'olddoor' });
        setProp(turn);
      },
    },
  },
  {
    id: 'last-candles',
    area: studyArea('room', 'candleB', 14),
    label: 'The candles',
    kind: 'look',
    click: (turn) =>
      turn.say(
        turn.state.flags.last === 'page'
          ? 'Two beads. He does not look at them any more. He knows what they say.'
          : 'They burn quite straight. I had pictured them shorter.',
      ),
  },
  {
    id: 'last-heap',
    area: { x: 272, y: 812, w: 248, h: 112 },
    label: 'A little heap of grey dust',
    kind: 'look',
    click: (turn) =>
      turn.vary('last-heap', [
        'I know what that is. I had to put the book down at that place, and go for a walk.',
        'I leave it where it is. Nobody in this room is going to sweep there.',
      ]),
  },
  {
    id: 'last-her',
    when: (s) => s.flags.herPlace === 'fire',
    area: studyArea('room', 'herSeat', 10),
    label: 'Hester, at the fire',
    kind: 'look',
    click: (turn) =>
      turn.vary('last-her', [
        [
          'She is knitting something grey. She has one needle too few, and has thought of a way to do without it.',
          hester('I shall not ask.'),
        ],
        [
          'I go round her, to see her face. She bends down for the wool at that moment. I do not think that it is by chance.',
          hester('That will do.'),
        ],
        hester('If those are to go to the other door, somebody had better see to it. He can not lift them.'),
        'She counts her stitches. It is a good sound to have in a room.',
      ]),
  },
  {
    id: 'last-diary',
    area: studyArea('room', 'diary', 0),
    label: (s) => (s.flags.last === 'page' ? 'Half a page, and the pen' : 'His diary'),
    kind: 'act',
    click: (turn) => {
      if (turn.state.flags.last === 'page') turn.go({ view: 'page' });
      else turn.talk('diary');
    },
  },
  {
    id: 'last-him',
    area: studyArea('room', 'heSits', 0),
    label: 'Him, in his chair',
    kind: 'act',
    click: (turn) => {
      if (turn.state.flags.last === 'evening') turn.talk('pen');
      else if (turn.state.flags.last === 'page')
        turn.vary('last-him-page', [
          he('Go on. I can not do it.'),
          he('I am listening. It is nearly up to you.'),
        ]);
      else turn.talk('him');
    },
  },
];

/** To get out that way. Somebody has to have tried it. */
function lookOut(turn: HouseTurn): void {
  if (turn.state.flags.taken < 2) {
    turn.say(
      'It is bolted and boarded, and it has two props against it. Nobody has leaned on it since last night.',
    );
    return;
  }
  if (turn.state.flags.lookedOut) {
    const known = 'I know what is out there. A path, and it ends at the step.';
    if (turn.state.flags.herPlace === 'fire')
      turn.vary('last-door', [
        [known, hester('It is a garden. I have looked at it. Kindly leave it shut, there is a draught.')],
        known,
      ]);
    else turn.say(known);
    return;
  }
  turn.set({ lookedOut: true });
  turn.say(
    he('You are going to try it.'),
    'The boards come out from behind the bolts, and the bolts run back as if they had been oiled.',
  );
  turn.cue('looks-out');
  turn.tell('There is a garden, with frost on it. There is a path round the house, and it ends at the step.');
  turn.say('He looks at it for a while from where he sits, and so do I. Then I shut the door again.');
  turn.cue('bolts-and-boards');
  turn.cue('wake');
  turn.say(he('And then where?'));
}

const door: Here[] = [
  {
    id: 'last-slit-near',
    area: studyArea('door', 'sideWindow', 0),
    label: 'The small window',
    kind: 'look',
    click: (turn) => turn.say('A new pane, and an old night. There is nobody there. It has gone round.'),
  },
  {
    id: 'last-crack',
    area: studyArea('door', 'markedStone', 30),
    label: 'A crack in the plaster',
    kind: 'look',
    click: (turn) =>
      turn.say(
        turn.state.flags.keyHidden
          ? 'I lay my hand on it. It was wet an hour ago.'
          : 'Behind this there is a stone with a flame on it. Or there is going to be. I have lost my place in the tenses.',
      ),
  },
  {
    id: 'last-door',
    area: studyArea('door', 'gardenDoor', 0),
    label: 'The garden door',
    kind: 'act',
    click: lookOut,
    use: {
      prop: (turn) => turn.say('I have only just taken it away from there. It is the wrong door.'),
    },
  },
  {
    id: 'last-stop',
    area: studyArea('door', 'stop', 0),
    label: 'A stone in the floor',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'NOT WANTED. The chalk has gone. It is hardly worn. The one behind the old door is as hollow as a spoon.',
      ),
  },
  {
    id: 'last-prop-right',
    when: (s) => s.flags.taken === 0,
    area: studyArea('door', 'propRight', 0),
    label: 'A prop',
    kind: 'take',
    click: takeProp,
  },
  {
    id: 'last-prop-left',
    when: (s) => s.flags.taken < 2,
    area: studyArea('door', 'propLeft', 0),
    label: 'A prop',
    kind: 'take',
    click: takeProp,
  },
];

const propped = ({ flags }: State): boolean => flags.oldDoor > 0;

const oldDoor: Here[] = [
  {
    id: 'old-fire',
    area: studyArea('olddoor', 'hearth', 0),
    label: 'The fire',
    kind: 'look',
    click: (turn) => turn.say('It throws its light as far as the sill of the door, and no further.'),
  },
  {
    id: 'old-clock',
    area: studyArea('olddoor', 'clock', 0),
    label: 'The clock',
    kind: 'go',
    click: (turn) => turn.go({ view: 'clock' }),
  },
  {
    id: 'old-door',
    area: studyArea('olddoor', 'innerDoor', 0),
    label: (s) =>
      propped(s) ? 'The old door. It is not going to be opened' : 'Through the old door, down to the kitchen',
    kind: 'go',
    click: (turn) => {
      if (turn.state.flags.oldDoor === 1)
        turn.say(
          'There is a prop against it, and there wants to be another. I have no more business down there.',
        );
      else if (turn.state.flags.oldDoor === 2)
        turn.vary('old-door-shut', [
          'I put my ear to the wood. It does the same on the other side. I can tell from where the warm place is.',
          'Oak, as thick as my wrist. Somebody has thought about this door.',
        ]);
      else goDown(turn);
    },
    use: { prop: setProp },
  },
  {
    id: 'old-stone',
    area: studyArea('olddoor', 'innerStop', 0),
    label: 'The stone behind the old door',
    kind: 'look',
    click: (turn) =>
      turn.say(
        propped(turn.state)
          ? 'The iron sits in the hollow. There is room in it for two.'
          : 'It is worn hollow, and there are two hollows, side by side. Whoever wore it had finished long before he came. He wrote that on his first evening, and went on to something else, and so did I.',
      ),
    use: { prop: setProp },
  },
];

function goDown(turn: HouseTurn): void {
  const first = turn.state.flags.lock === 'none';
  turn.go({ view: 'kitchen' });
  if (!first) return;
  turn.cue('key-turns');
  turn.set({ lock: 'turns' });
  turn.tell('In the cellar door a key goes round. Half a turn, and then back again.');
  turn.say('It is on the other side. It is practising.');
}

const at =
  (view: string) =>
  (spot: Here): Spot => ({ ...spot, view });

export const eveningSpots: Spot[] = [
  ...room.map(at('room')),
  ...door.map(at('door')),
  ...oldDoor.map(at('olddoor')),
];
