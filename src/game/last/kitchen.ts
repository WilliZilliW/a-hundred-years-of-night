import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { kitchenArea } from './layout';

type Spot = HotspotDef<HouseFlags>;
type Here = Omit<Spot, 'view'>;

const turning = ({ flags }: State): boolean => flags.lock === 'turns';

/** A key that is pushed falls out on the other side. He has told me so, and he was nine at the time. */
function pushKey(turn: HouseTurn): void {
  if (turn.state.flags.lock !== 'turns') {
    turn.say('There is one in it already.');
    return;
  }
  turn.drop('needle');
  turn.cue('key-pushed');
  turn.set({ needle: 'lock', lock: 'fell' });
  turn.tell(
    'It falls. It falls down every step, and through the arch, and goes on for a good while after that.',
  );
  turn.cue('goes-after-it');
  turn.tell('Then it is quiet. And then somebody goes down after it, a step at a time.');
  turn.say(
    'It has no light. I can hear how it feels about on the floor with the flat of its hand.',
    'So it has to look for things, like everybody else. I had not expected that. I very nearly wish it luck.',
    'The needle stays in the lock, as far as it goes in. That will stop nobody. But it will fall down when somebody puts in a key.',
  );
}

const lock: Here[] = [
  {
    id: 'lock-wood',
    area: { x: 1180, y: 60, w: 700, h: 300 },
    label: 'The cellar door',
    kind: 'act',
    click: (turn) =>
      turn.say(
        'I lean against it. I can hold it for as long as I can stand, and there is nothing down here to stand against it. Every old door in this house has a stone behind it, except for this one.',
        'Whoever put those stones in did not mean to be on this side of it.',
      ),
  },
  {
    id: 'lock-iron',
    area: kitchenArea('lock', 'greatLock', 0),
    label: 'A lock as large as a book',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Somebody has missed the hole a good many times. The scratches go all round it. They are old, and a few of them are not.',
      ),
  },
  {
    id: 'lock-keyhole',
    area: kitchenArea('lock', 'keyholeClose', 30),
    label: (s) => (turning(s) ? 'The keyhole. There is something in it' : 'A knitting needle, in a keyhole'),
    kind: 'act',
    click: (turn) => {
      if (!turning(turn.state)) {
        turn.say(
          'It sticks out by the length of a finger. I do not touch it. It is the only bell that this door has.',
        );
        return;
      }
      turn.cue('key-turns-near');
      turn.vary('lock-keyhole', [
        [
          'It is dark in there, because there is a key in it, and it is not on my side. It goes round by half a turn. When I bend down to it, it goes back.',
          'I have his end of it before me, the thin one. I can not get hold of it with my fingers.',
        ],
        'Half a turn, and back. It goes a little further each time. I can see the end of it, and nothing that I have on me is as thin as that.',
      ]);
    },
    use: { needle: pushKey },
  },
];

const kitchen: Here[] = [
  {
    id: 'last-wall',
    area: kitchenArea('kitchen', 'whiteWall', 0),
    label: 'What is written on the wall',
    kind: 'look',
    click: (turn) =>
      turn.say('Many happy returns, Hester. It is in a frame. I know who told him what day it was.'),
  },
  {
    id: 'last-buttery',
    area: kitchenArea('kitchen', 'butteryDoor', 0),
    label: 'The buttery, and a bar across it',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Barred. She sat in there for a whole night, and was offended for three days. I had been so glad of that.',
      ),
  },
  {
    id: 'last-hearth-below',
    area: kitchenArea('kitchen', 'hearth', 0),
    label: 'The kitchen fire',
    kind: 'look',
    click: (turn) => turn.say('It has been banked up for the night by somebody who knows how to do that.'),
  },
  {
    id: 'last-steps',
    area: kitchenArea('kitchen', 'steps', 0),
    label: 'The steps up to the study',
    kind: 'go',
    click: (turn) => turn.go({ view: 'room' }),
  },
  {
    id: 'last-cellar-door',
    area: kitchenArea('kitchen', 'cellarDoor', 0),
    label: (s) => (turning(s) ? 'The cellar door. A key is turning in it' : 'The cellar door'),
    kind: 'go',
    click: (turn) => turn.go({ view: 'lock' }),
    use: {
      needle: (turn) => {
        turn.go({ view: 'lock' });
        pushKey(turn);
      },
      prop: (turn) =>
        turn.say(
          'There is no stone here for it. It would slide, and then it would lie in front of the door, and that is all.',
        ),
    },
  },
  {
    id: 'last-back-door',
    area: kitchenArea('kitchen', 'backDoor', 0),
    label: 'The back door, three bolts',
    kind: 'look',
    click: (turn) =>
      turn.say('I try the bolts. I have been so afraid for this door that I know it better than my own.'),
  },
  {
    id: 'last-dresser',
    area: kitchenArea('kitchen', 'dresser', 0),
    label: 'The dresser',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Nine plates, and room for a tenth. That was the one that fell, a hundred years on. It is a long time until then.',
      ),
  },
  {
    id: 'last-knitting',
    area: kitchenArea('kitchen', 'herChair', 0),
    label: (s) =>
      s.flags.needle === 'basket' ? 'Hester\u2019s chair, and her knitting' : 'Hester\u2019s chair',
    kind: 'act',
    click: (turn) => {
      if (turn.state.flags.needle !== 'basket') {
        turn.say(
          'Three needles, and a grey sleeve. I have pushed the stitches together, so that they do not run.',
        );
        return;
      }
      turn.cue('takes-needle');
      turn.set({ needle: 'carried' });
      turn.give('needle');
      turn.say(
        'Her knitting lies on it. It is a sleeve, and there are four needles in it. They are steel, as long as my hand, and no thicker than a straw.',
        'I take one. I have read what happens to people who touch her things. It can not be helped.',
      );
    },
  },
  {
    id: 'last-table',
    area: kitchenArea('kitchen', 'table', 0),
    label: 'The kitchen table',
    kind: 'look',
    click: (turn) => {
      const { herWay } = turn.state.flags;
      turn.say(
        herWay === 'cart'
          ? 'One cup, and it stands the right way up. Beside it a slip of paper, in a square hand: \u201cSoup in the larder. Back tonight, if the carrier is sober. See that he eats.\u201d It does not say to whom.'
          : 'One cup, and it stands the right way up. Under the saucer there is a slip of paper, in a square hand: \u201cI am upstairs. See that he eats.\u201d It does not say to whom.',
      );
    },
  },
];

const at =
  (view: string) =>
  (spot: Here): Spot => ({ ...spot, view });

export const kitchenSpots: Spot[] = [...kitchen.map(at('kitchen')), ...lock.map(at('lock'))];
