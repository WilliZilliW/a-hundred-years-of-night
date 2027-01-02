import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, State } from '../state';
import { studyArea } from './layout';
import { findsHim } from './night';

type Spot = HotspotDef<HouseFlags>;
type Here = Omit<Spot, 'view'>;

const found = ({ flags }: State): boolean => flags.heap;

const morning: Here[] = [
  {
    id: 'dawn-mirror',
    area: studyArea('room', 'mirror', 0),
    label: 'The mirror',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'I am in it. I need a shave, and I am very white, and I am in it. I did not know that one could be glad of that.',
      ),
  },
  {
    id: 'dawn-clock',
    area: studyArea('room', 'clock', 0),
    label: 'The clock',
    kind: 'look',
    click: (turn) =>
      turn.vary('dawn-clock', [
        'It goes, and it is right, to the minute. My watch says so, and for once the two of them are of one mind. The weights hang where they hung last night, each on its chain.',
        'I look into the case. There is a wisp of green down in the corner, as if somebody had rubbed a copper wire there. I shut the door of it.',
      ]),
  },
  {
    id: 'dawn-shelf',
    area: studyArea('room', 'shelf', 0),
    label: 'Books',
    kind: 'look',
    click: (turn) => turn.say('One of them stands out by a finger\u2019s width. I leave it like that.'),
  },
  {
    id: 'dawn-window',
    area: studyArea('room', 'endWindow', 0),
    label: 'The window. The blind is up',
    kind: 'look',
    click: (turn) =>
      turn.vary('dawn-window', [
        'The sun is just coming up, over the gardens, and it comes up as it used to, so slowly that one can not see it. There is frost on all of it. I had forgotten that it was a wilderness, and that I liked it.',
        'I stand there, and wait for it to go faster. It does not.',
      ]),
  },
  {
    id: 'dawn-cabinet',
    area: studyArea('room', 'cabinet', 0),
    label: 'The cabinet',
    kind: 'look',
    click: (turn) => turn.say('Empty, and the chalk is chalk.'),
  },
  {
    id: 'dawn-garden-door',
    area: studyArea('room', 'gardenDoor', 0),
    label: 'The garden door',
    kind: 'look',
    click: (turn) =>
      turn.vary('dawn-garden-door', [
        'It has held. I knock on it, three times, from this side, and not loud. Then I am ashamed of myself.',
        'Everything is where I put it. I know that it is good work. I have it from somebody who has tried it.',
      ]),
  },
  {
    id: 'dawn-wall',
    area: studyArea('room', ['markedStone', 'keyWall'], 0),
    label: 'The wall where the key was',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'I lay my ear to the plaster, and then my hand. Behind it there is a stone with a flame cut in it. I have seen it with my own eyes. And I have seen it without.',
      ),
  },
  {
    id: 'dawn-slit',
    area: studyArea('room', 'sideWindow', 12),
    label: 'The small window',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'I look up at it, as one does. There is nobody there, and it is broad daylight. I nod to it all the same.',
      ),
  },
  {
    id: 'dawn-hearth',
    area: studyArea('room', 'hearth', 0),
    label: 'The hearth',
    kind: 'look',
    click: (turn) => turn.say('It has burnt out in the night. Of itself, in one night, as a fire does.'),
  },
  {
    id: 'dawn-door',
    area: studyArea('room', 'innerDoor', 0),
    label: (s) =>
      s.flags.homeDoor === 'ajar' ? 'The door to the passage. It stands open' : 'The door to the passage',
    kind: 'act',
    click: (turn) => {
      const { homeDoor, heap } = turn.state.flags;
      if (homeDoor === 'ajar')
        turn.vary('dawn-door-open', [
          'It is open. I can hear her in the kitchen, with the wood. She is talking to somebody, quite quietly, as one talks to a guest. I do not go and look.',
          'There is a draught on the stairs. She is right. I leave it open.',
        ]);
      else if (heap) turn.talk('morning');
      else
        turn.say(
          'It is shut. I could have sworn that it moved. I do not open it. First I want to have my dog beside me.',
        );
    },
  },
  {
    id: 'dawn-candles',
    area: studyArea('room', 'candleB', 14),
    label: 'The candles',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Both of them have burnt down to the socket. They were new at eleven. That is nine hours and a half, and a candle knows nothing of anything else.',
      ),
  },
  {
    id: 'dawn-page',
    area: studyArea('room', 'diary', 0),
    label: 'My diary',
    kind: 'act',
    click: (turn) => {
      const { flags } = turn.state;
      if (flags.seventeenthWritten) {
        turn.cue('journal');
        return;
      }
      if (flags.homeDoor !== 'ajar') {
        turn.say(
          flags.heap
            ? 'Not yet. Hester is standing outside the door with the tea.'
            : 'It lies open. The last thing in it is from last night, and then there is a good deal of ink. I can not write now. I want to see to Argus first.',
        );
        return;
      }
      turn.set({ seventeenthWritten: true });
      turn.cue('write');
      turn.cue('journal');
    },
  },
  {
    id: 'dawn-chair',
    area: { x: 1390, y: 690, w: 480, h: 250 },
    label: 'My chair',
    kind: 'look',
    click: (turn) =>
      turn.vary('dawn-chair', [
        'It is still warm. I have sat in it all night, then. There was somebody in it the whole time.',
        'I walk round it once, and look at it from behind. Then I know how he looked, and I do not do it again.',
      ]),
  },
  {
    id: 'dawn-argus',
    area: { x: 272, y: 812, w: 248, h: 112 },
    label: (s) => (found(s) ? 'A little heap of grey dust' : 'Argus'),
    kind: 'look',
    click: (turn) => {
      if (!found(turn.state)) {
        findsHim(turn);
        return;
      }
      turn.vary('dawn-heap', [
        'It is as long as he was. It is the only thing that has come back with me. I wish that it had been anything else.',
        'I have moved the fire-irons, so that nobody knocks against it.',
      ]);
    },
  },
];

export const dawnSpots: Spot[] = morning.map((spot) => ({
  ...spot,
  view: 'dawn',
  when: (s) => s.flags.other === 'home' && (spot.when?.(s) ?? true),
}));
