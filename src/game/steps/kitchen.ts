import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn } from '../state';
import { kitchenArea } from './layout';
import { holdWool } from './wool';

type Spot = HotspotDef<HouseFlags>;
type Here = Omit<Spot, 'view'>;

function theParcel(turn: HouseTurn): void {
  const { parcel } = turn.state.flags;
  if (parcel === 'tied') {
    turn.set({ parcel: 'open', knot: true });
    turn.cue('string');
    turn.say(
      'It is my parcel, and the carrier has done it up. I take hold of the string, and pull, and it draws tighter. I pull harder, and it nearly cuts the paper through.',
      'There is a short end sticking out of the knot. I take that between two fingers, and it all falls open. He needs it for dogs, and calves, and for everything else that pulls.',
      'So that is a knot that holds as long as the one who is in it pulls, and lets go when somebody else does. I tie it again, and open it again, until I can do it without looking.',
    );
    return;
  }
  if (parcel === 'open') {
    turn.set({ parcel: 'empty' });
    turn.give('hammer');
    turn.cue('takes-hammer');
    turn.say(
      'A hammer, and two pounds of nails, four inches long. I had them on my list before I knew what I wanted them for.',
    );
    return;
  }
  turn.say(
    'Brown paper, and a good piece of string. Hester will smooth the one and wind up the other. She throws nothing away.',
  );
}

/** His hand does something that is of no use to anybody. She sees it at once. */
function turnCup(turn: HouseTurn): void {
  if (turn.state.flags.herCup === 'over') {
    turn.say('It stands on its head. I keep my hands off it. They have had their say, it seems.');
    return;
  }
  turn.set({ herCup: 'over' });
  turn.cue('cup-turned');
  turn.say(
    'My hand goes out, and takes Hester\u2019s cup, and turns it upside down on its saucer. I look at it. I had only meant to put it on the dresser.',
    'Hester has heard it. She looks at the cup for some time. Then she looks at me, and then a little past me.',
    { speaker: 'Hester', text: 'I have some wool to wind. Come upstairs with me. You can hold it.' },
  );
  holdWool(turn);
}

/** From far to near. It is a grey day, and she has her back turned. */
const spots: Here[] = [
  {
    id: 'day-steps',
    area: kitchenArea('daykitchen', 'steps'),
    label: 'The stairs, and the study above',
    kind: 'go',
    click: (turn) => {
      turn.cue('up-stairs');
      turn.go({ view: 'grey' });
    },
  },
  {
    id: 'day-cellar-door',
    area: kitchenArea('daykitchen', 'cellarDoor', 0),
    label: 'The cellar door',
    kind: 'look',
    click: (turn) =>
      turn.vary('day-cellar-door', [
        'I lay my ear to it. One drip, and then nothing, and then one drip. That door has never given me any trouble. I do not know why I should think of that just now.',
        'There is nobody down there who could want to come up. I have seen to that myself.',
      ]),
    use: {
      hammer: (turn) =>
        turn.say(
          'I could. There is nobody on that side of it. I keep the nails for where there is somebody.',
        ),
    },
  },
  {
    id: 'day-buttery',
    area: kitchenArea('daykitchen', 'butteryDoor'),
    label: 'The buttery',
    kind: 'look',
    click: (turn) => turn.say('The bar is across it, and the ham is behind it. Each has its use.'),
  },
  {
    id: 'day-hearth',
    area: kitchenArea('daykitchen', 'hearth'),
    label: 'The kitchen fire',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'She has had it lit since five. She says that it is the only one in the house with whom one can sit.',
      ),
  },
  {
    id: 'day-white-wall',
    area: kitchenArea('daykitchen', 'whiteWall'),
    label: 'The white wall',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'There is a grey patch on it, where something has been rubbed out with a wet cloth. It was written large. I can make out the one word HE.',
      ),
  },
  {
    id: 'day-backdoor',
    area: kitchenArea('daykitchen', 'backDoor'),
    label: 'The back door',
    kind: 'look',
    click: (turn) =>
      turn.say(
        turn.state.flags.sawDown
          ? 'Three bolts. I go through them with my eyes, from the top to the bottom. My hands do it as well. I put them in my pockets.'
          : 'Three bolts, and they all run now. Hester has seen to that, I suppose. It was the middle one that used to keep us safe.',
      ),
    use: {
      hammer: (turn) =>
        turn.say(
          'And then the one in the study, and then the windows. In the evening I should sit in a house that is nailed up from top to bottom, with a hammer in my hand.',
        ),
      'clothes-line': (turn) =>
        turn.say('It would be my own knot. I should have it open before I was awake.'),
    },
  },
  {
    id: 'day-bell',
    area: kitchenArea('daykitchen', 'bell', 16),
    label: 'The bell',
    kind: 'look',
    click: (turn) => turn.say('It hangs over the door, and is quite still. Hester has polished it.'),
  },
  {
    id: 'day-dresser',
    area: kitchenArea('daykitchen', 'dresser'),
    label: 'The dresser',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Her household book lies between the plates. She sees me looking at it, and turns it round, so that I can not read the back.',
      ),
  },
  {
    id: 'day-window',
    area: kitchenArea('daykitchen', 'highWindow', 10),
    label: 'The high window',
    kind: 'look',
    click: (turn) => turn.say('White nettles, and above them a sky like a slate that somebody has wiped.'),
  },
  {
    id: 'day-bag',
    when: ({ flags }) => flags.herWay === 'cart',
    area: kitchenArea('daykitchen', 'packed', 10),
    label: 'Hester\u2019s bag',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It is packed, and it is standing at the back door. She says that she has to see about some wool.',
      ),
  },
  {
    id: 'day-hester',
    area: kitchenArea('daykitchen', 'herSeat', 6),
    label: 'Hester',
    kind: 'act',
    click: (turn) => turn.talk('at-the-fire'),
    use: {
      hammer: (turn) =>
        turn.say(
          {
            speaker: 'Hester',
            text: 'And at midnight you will ask me for it, and say that you want to hang up a picture.',
          },
          'She is right. And she would give it to me.',
        ),
      'clothes-line': (turn) =>
        turn.say('\u201cYou might tie me up with that,\u201d I say, as if it were a joke.', {
          speaker: 'Hester',
          text: 'I might. And when you called me I should come and undo you. I have never yet been able to hear you call, and not come. I tried it once. You were six.',
        }),
    },
  },
  {
    id: 'day-basket',
    area: kitchenArea('daykitchen', 'washBasket', 6),
    label: ({ flags }) =>
      flags.line === 'basket' ? 'Hester\u2019s clothes-line, in the basket' : 'A basket, and some pegs',
    kind: 'take',
    click: (turn) => {
      if (turn.state.flags.line !== 'basket') {
        turn.say('There are forty pegs in it. She has counted them, and now I have as well.');
        return;
      }
      turn.set({ line: 'carried' });
      turn.give('clothes-line');
      turn.cue('takes-line');
      turn.say(
        'Forty feet of it, and it has held my shirts in every wind for eleven years. She has not hung anything out since October.',
        { speaker: 'Hester', text: 'I shall want that back.' },
      );
    },
  },
  {
    id: 'day-table',
    area: kitchenArea('daykitchen', 'table', 0),
    label: 'The kitchen table',
    kind: 'look',
    click: (turn) =>
      turn.say(
        turn.state.flags.parcel === 'empty'
          ? 'Brown paper, and a cup.'
          : 'The carrier has been, before it was light. There is a parcel for me, and it is heavy.',
      ),
  },
  {
    id: 'day-parcel',
    area: kitchenArea('daykitchen', 'parcel', 8),
    label: ({ flags }) =>
      flags.parcel === 'tied'
        ? 'A parcel, done up with string'
        : flags.parcel === 'open'
          ? 'A hammer, and nails'
          : 'Brown paper, and string',
    kind: 'act',
    click: theParcel,
  },
  {
    id: 'day-cup',
    area: kitchenArea('daykitchen', 'cup', 12),
    label: ({ flags }) => (flags.herCup === 'over' ? 'Hester\u2019s cup, upside down' : 'Hester\u2019s cup'),
    kind: 'act',
    click: turnCup,
  },
];

export const kitchenSpots: Spot[] = spots.map((spot) => ({
  ...spot,
  view: 'daykitchen',
  when: (s) => s.flags.steps === 'day' && (spot.when?.(s) ?? true),
}));
