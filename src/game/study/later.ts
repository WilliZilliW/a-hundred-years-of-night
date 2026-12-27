import type { HotspotDef } from '../../engine/core/types';
import { areaOf } from './layout';
import type { StudyFlags } from './state';

type Spot = HotspotDef<StudyFlags>;

const later = (spot: Omit<Spot, 'variants'>): Spot => ({ ...spot, variants: ['later'] });

/** A hundred years on. He can look and touch, and nothing there can be kept. */
export const laterSpots: Spot[] = [
  later({
    id: 'right-wall-later',
    view: 'room',
    area: areaOf('room', ['gardenDoor', 'keyWall', 'sideWindow']),
    label: (s) => (s.flags.braced === 3 ? 'The garden door. It is standing' : 'Where the garden door was'),
    kind: 'go',
    click: (turn) => turn.go({ view: 'door' }),
  }),
  later({
    id: 'cabinet-later',
    view: 'room',
    area: areaOf('room', 'cabinet'),
    label: 'What is left of the cabinet',
    kind: 'go',
    click: (turn) => turn.go({ view: 'cabinet' }),
  }),
  later({
    id: 'clock-later',
    view: 'room',
    area: areaOf('room', 'clock'),
    label: 'The clock',
    kind: 'go',
    click: (turn) => turn.go({ view: 'clock' }),
  }),
  later({
    id: 'window-later',
    view: 'room',
    area: areaOf('room', 'endWindow'),
    label: 'Window',
    kind: 'look',
    click: (turn) =>
      turn.vary('window-later', [
        'There is no garden. There is no dark, either. It is the grey you see when you shut your eyes in daylight.',
        'I listen at the gap where a pane is missing. Nothing. Not even the kind of nothing that is somebody holding still.',
      ]),
  }),
  later({
    id: 'inner-door-later',
    view: 'room',
    area: areaOf('room', 'innerDoor'),
    label: 'The old door',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It leans in its frame. Beyond it there is a passage, and no stairs. I do not call this time.',
      ),
  }),
  later({
    id: 'inner-stop-later',
    view: 'room',
    area: areaOf('room', 'innerStop'),
    label: 'Stone behind the old door',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'The stone behind the old door has not moved by a hair. That door is still up. The other one had no stone.',
      ),
  }),
  later({
    id: 'hearth-later',
    view: 'room',
    area: areaOf('room', 'hearth'),
    label: 'Hearth',
    kind: 'look',
    click: (turn) => turn.say('Rust, and a bird\u2019s nest. No bird.'),
  }),
  later({
    id: 'mirror-later',
    view: 'room',
    area: areaOf('room', 'mirror'),
    label: 'Pier-glass',
    kind: 'look',
    click: (turn) =>
      turn.say('The silver has gone. It shows me the wall behind it, and not a great deal of myself.'),
  }),
  later({
    id: 'shelf-later',
    view: 'room',
    area: areaOf('room', 'shelf'),
    label: 'Bookshelf',
    kind: 'look',
    click: (turn) => turn.say('One long heap. The bindings have let go of everything they knew.'),
  }),
  later({
    id: 'armchair-later',
    view: 'room',
    area: areaOf('room', 'armchair'),
    label: 'Armchair',
    kind: 'look',
    click: (turn) => turn.say('Springs. I find that I am a little offended.'),
  }),
  later({
    id: 'table-later',
    view: 'room',
    area: areaOf('room', 'table'),
    label: 'Heap of paper',
    kind: 'look',
    click: (turn) =>
      turn.vary('paper', [
        'Paper gone as soft as felt. It comes apart when I breathe on it.',
        'There is one line I can still make out. It is on my own paper, and it is not in my hand.',
      ]),
  }),

  // By the door
  later({
    id: 'fallen-door',
    view: 'door',
    when: (s) => s.flags.braced < 3,
    area: { x: 250, y: 780, w: 740, h: 170 },
    label: 'The garden door',
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.stop === 'set')
        turn.vary('fallen-door-stop', [
          'It lies tilted, across the stone I set. The stone has not moved. There was nothing between the stone and the door.',
          'The stone held. It had nothing to hold.',
        ]);
      else
        turn.vary('fallen-door', [
          'It lies on its face on the flags. All three bolts are still shot. It was not forced. It was leaned on until it lay down.',
          'It fell because nothing held it. I had three bolts, and nothing behind them.',
        ]);
    },
  }),
  later({
    id: 'doorway',
    view: 'door',
    when: (s) => s.flags.braced < 3,
    area: areaOf('door', 'gardenDoor', 0),
    label: 'Doorway',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'A hole in the wall with grey in it. Whatever came in this way has long since gone out again. I hope that it went out.',
      ),
  }),
  later({
    id: 'standing-door',
    view: 'door',
    when: (s) => s.flags.braced === 3,
    area: areaOf('door', 'gardenDoor', 0),
    label: 'The garden door',
    kind: 'look',
    click: (turn) =>
      turn.vary('standing-door', [
        'It is standing. A hundred years, and it is standing.',
        'The boards have gone grey, and the iron feet have rusted to the stone. I did that. Tonight, with my own hands.',
      ]),
  }),
  later({
    id: 'stop-later',
    view: 'door',
    when: (s) => s.flags.stop === 'set' && s.flags.braced === 3,
    area: areaOf('door', 'stop', 0),
    label: 'Stone in the floor',
    kind: 'look',
    click: (turn) => turn.say('The stone, up to its shoulders in dust. It has not given at all.'),
  }),
  later({
    id: 'hollow',
    view: 'door',
    area: areaOf('door', 'markedStone', 0),
    label: (s) =>
      s.flags.keyStone === 'empty'
        ? 'Empty hollow'
        : s.flags.rust
          ? 'Red stain in the hollow'
          : 'A key, in the hollow behind the stone',
    kind: 'act',
    click: (turn) => {
      const { flags } = turn.state;
      if (flags.keyStone === 'empty')
        turn.say('Empty. In the dust there is a clean patch in the shape of a key.');
      else if (flags.rust)
        turn.say(
          'A red stain in the shape of a key. It must have been whole once. It must have been put in there whole.',
        );
      else {
        turn.set({ rust: true });
        turn.cue('rust');
        turn.say(
          'A cabinet key. I close my fingers on it, and there is nothing in them but red dust.',
          'A hundred years too late. All that time it was in my own wall.',
        );
      }
    },
  }),
  later({
    id: 'fallen-stone',
    view: 'door',
    area: areaOf('door', 'fallenStone', 10),
    label: 'Fallen stone',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'The stone that fell. There is a mark cut in its face, no longer than my thumb. A small flame. Masons sign their work.',
      ),
  }),
  later({
    id: 'small-window-later',
    view: 'door',
    area: areaOf('door', 'sideWindow', 0),
    label: 'Small window',
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.braced === 3)
        turn.say(
          'One pane is out. The dirt on the others is a hundred years thick, except for five clean stripes, low down, such as fingers leave.',
        );
      else
        turn.say(
          'Blind with dirt. I can see where somebody has rubbed a place clean to look through. The place is on the outside.',
        );
    },
  }),

  // The cabinet
  later({
    id: 'ruin',
    view: 'cabinet',
    area: areaOf('cabinet', 'cabinet', 0),
    label: 'Ruined cabinet',
    kind: 'look',
    click: (turn) => {
      const { flags } = turn.state;
      if (flags.planks !== 'inside')
        turn.say(
          'The door hangs open on one hinge. Nothing inside but dust, and four round marks where iron stood for a while.',
        );
      else if (flags.cabinetOpen)
        turn.say(
          'The door hangs open. Four iron shoes stand in the dust in a row. The props that wore them have rotted away.',
        );
      else
        turn.vary('ruin', [
          'The door has fallen in. Four iron shoes lie in the rubble, side by side, such as you put on the ends of a pair of props.',
          'Nobody ever opened it. The lock is still locked, on a door that is not there.',
        ]);
    },
  }),
];
