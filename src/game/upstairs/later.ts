import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn } from '../state';
import { areaOf } from './layout';
import { goDown } from './now';
import { crept, grown, hung } from './state';

type Spot = HotspotDef<HouseFlags>;

const later = (spot: Omit<Spot, 'variants'>): Spot => ({ ...spot, variants: ['later'] });

/** A hundred years on. What tonight did to the house is still lying there. */
export const laterSpots: Spot[] = [
  later({
    id: 'stair-door-later',
    view: 'bedroom',
    area: areaOf('bedroom', 'stairDoor'),
    label: 'What is left of the stairs down',
    kind: 'go',
    click: goDown,
  }),
  later({
    id: 'rungs-later',
    view: 'bedroom',
    area: areaOf('bedroom', 'rungs'),
    label: 'Iron rungs, and a hole where the hatch was',
    kind: 'go',
    click: (turn) => {
      turn.go({ view: 'roof' });
      turn.vary('roof-later', [
        'The rungs leave their rust on my hands. Above, there is no wind. There is only that grey, a little nearer.',
        'The roof, and no weather.',
      ]);
    },
  }),
  later({
    id: 'window-later-up',
    view: 'bedroom',
    area: areaOf('bedroom', 'window'),
    label: (s) => (grown(s.flags) ? 'Window, shut with thorns' : 'Broken window'),
    kind: 'go',
    click: (turn) => {
      turn.go({ view: 'ledge' });
      turn.vary('lean-out-later', [
        'I lean out as far as I dare. The sill crumbles under my hand.',
        'I lean out.',
      ]);
    },
  }),
  later({
    id: 'glass',
    view: 'bedroom',
    when: (s) => !grown(s.flags),
    area: areaOf('bedroom', 'glass'),
    label: 'Glass on the floor',
    kind: 'look',
    click: (turn) =>
      turn.vary('glass', [
        'The whole window, in pieces, and every piece is on the inside. It was not stones, and it was not weather. The frame has come in after the glass.',
        'There are four long scratches in the floor boards. They begin at the window, and they go to the stairs.',
      ]),
  }),
  later({
    id: 'grate-later',
    view: 'bedroom',
    area: areaOf('bedroom', 'grate'),
    label: 'Grate',
    kind: 'look',
    click: (turn) => turn.say('Rust. It has still never been lit.'),
  }),
  later({
    id: 'crank-later',
    view: 'bedroom',
    area: areaOf('bedroom', 'crank'),
    label: 'Bell crank',
    kind: 'act',
    click: (turn) => {
      if (hung(turn.state.flags)) {
        turn.cue('bell-far');
        turn.vary('crank-later-hung', [
          'It has gone green. I turn it with both hands, and a long way down, in a kitchen that has been empty for a hundred years, a bell rings.',
          'It rings. I stand and listen whether anybody gets up.',
        ]);
      } else {
        turn.cue('crank');
        turn.say(
          'Green brass. It still turns. Of everything in this house it is the thing that was used least.',
        );
      }
    },
  }),
  later({
    id: 'bedstead-later',
    view: 'bedroom',
    area: areaOf('bedroom', 'bedstead'),
    label: 'Iron bedstead',
    kind: 'look',
    click: (turn) =>
      turn.say('It has rusted together where it leans. So in the end it was put together after all.'),
  }),

  // Leaning out
  later({
    id: 'irons',
    view: 'ledge',
    when: (s) => !grown(s.flags),
    area: areaOf('ledge', 'pipe', 30),
    label: 'Irons in the wall',
    kind: 'look',
    click: (turn) =>
      turn.vary('irons', [
        'There was a pipe here. The irons are still in the wall, one under another, all the way down. It looks like a ladder. I suppose that it was one.',
        'None of them has come loose. That man knew his trade. I could wish that he had not.',
      ]),
  }),
  later({
    id: 'thicket',
    view: 'ledge',
    when: (s) => grown(s.flags),
    area: areaOf('ledge', 'pipe', 30),
    label: 'Stems',
    kind: 'look',
    click: (turn) =>
      turn.vary('thicket', [
        'Stems as thick as my arm, and thorns as long as my finger, from the ground to the roof. There are irons among them, holding nothing.',
        'It has been broken off once, near the root, and has come again. I can see the place. It was a long time ago, or it will be.',
      ]),
  }),
  later({
    id: 'foot-later',
    view: 'ledge',
    area: areaOf('ledge', 'trench', 0),
    label: 'Foot of the wall',
    kind: 'look',
    click: (turn) =>
      turn.vary('foot-later', [
        'Nettles, and then that grey. I cannot see where the one ends and the other begins.',
        'I drop a bit of mortar, and listen. I hear it land. That is something.',
      ]),
  }),

  // The roof
  later({
    id: 'hatch-later',
    view: 'roof',
    area: areaOf('roof', 'hatch'),
    label: 'The hole, and the rungs down',
    kind: 'back',
    click: (turn) => turn.go({ view: 'bedroom' }),
  }),
  later({
    id: 'corner-later',
    view: 'roof',
    area: areaOf('roof', ['cornerStone', 'cornerWord'], 0),
    label: (s) => (crept(s.flags) ? 'Coping stone at the corner' : 'Gap in the coping, at the corner'),
    kind: 'look',
    click: (turn) =>
      crept(turn.state.flags)
        ? turn.say(
            'It lies where they laid it. It was the corner that got the weather, and it has not minded.',
          )
        : turn.vary('corner-gap', [
            'The stone at the corner has gone. There is a strip of lead where it lay, pulled out over the edge like a tongue. It got there in the end, by itself.',
            'I look down. It fell on the water butt. That was the only thing that it ever hit.',
          ]),
  }),
  later({
    id: 'door-later-roof',
    view: 'roof',
    area: areaOf('roof', ['doorStone', 'doorWord'], 0),
    label: (s) =>
      crept(s.flags) ? 'Gap in the coping, over the garden door' : 'Coping stone over the garden door',
    kind: 'look',
    click: (turn) =>
      crept(turn.state.flags)
        ? turn.vary('door-gap', [
            'The stone over the garden door has gone, and the lead hangs out over the edge. It is a clean gap. It did not fall. Somebody gave it a push.',
            'I look down. The step is cracked across. Nobody has mended it.',
          ])
        : turn.vary('door-stands', [
            'It is the only thing up here that has not moved. It has sat over the garden door for a hundred years, and looked on.',
            'Lime. It is as good as the day it went in. I find that I hold it against them.',
          ]),
  }),
  later({
    id: 'turret-later',
    view: 'roof',
    area: areaOf('roof', 'turret', 0),
    label: 'Turret',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It is not a day older. I look at it from all sides, for the sake of finding a crack, and there is none.',
      ),
  }),
  later({
    id: 'beyond-later',
    view: 'roof',
    area: areaOf('roof', 'beyond', 0),
    label: 'Beyond the gardens',
    kind: 'look',
    click: (turn) =>
      turn.vary('beyond-later', [
        'There are no gardens. The ravine has come closer to the house. I do not know how a ravine does that.',
        'I count my steps from the parapet to the hatch, and then I count them again, so as to have something that is the same twice.',
      ]),
  }),
];

/** What he sees when he comes up there. The first time it is broken. */
export function climb(turn: HouseTurn): void {
  turn.go({ view: 'bedroom' });
  const { flags, variant } = turn.state;
  if (variant === 'later') {
    if (grown(flags)) {
      turn.vary('up-later-whole', [
        'The window is there, and it is green, or it would be if there were any light. Nothing has come in.',
        'The window is still shut.',
      ]);
      return;
    }
    if (!flags.glassSeen) {
      turn.set({ glassSeen: true });
      turn.say(
        'The stairs have rotted away, but the ends of the treads are still in the wall, like teeth. I go up by those, as I used to go up apple trees.',
      );
      turn.tell('The window of the empty bedroom has been broken. All the glass is on the inside.');
      return;
    }
    turn.vary('up-later', ['The empty bedroom. The glass crunches under my slippers.']);
    return;
  }
  if (variant === 'before') {
    turn.vary('up-before', [
      'The stairs have no rail yet. At the top there is a smell of new boards, and a room with nobody\u2019s name on it.',
      'The empty bedroom, at noon.',
    ]);
    return;
  }
  if (grown(flags))
    turn.vary('up-now-leaves', [
      'It is darker in here than it used to be. There are leaves against the glass, from top to bottom, and they are all moving.',
      'The empty bedroom. It rustles.',
    ]);
  else
    turn.vary('up-now', [
      'I go past Hester\u2019s door, and into the room opposite. We call it the empty bedroom. It has never been anything else.',
      'The empty bedroom.',
    ]);
}
