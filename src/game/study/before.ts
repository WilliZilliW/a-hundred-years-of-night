import type { HotspotDef } from '../../engine/core/types';
import { leaveThird, lookAtThird } from '../cellar/above';
import { type HouseFlags, inChapter, since, until } from '../state';
import { areaOf } from './layout';

type Spot = HotspotDef<HouseFlags>;

const before = (spot: Omit<Spot, 'variants'>): Spot => ({ ...spot, variants: ['before'] });

/** The builders' noon break. Nobody is ever seen, and the tea is always hot. */
export const beforeSpots: Spot[] = [
  before({
    id: 'right-wall-before',
    view: 'room',
    area: areaOf('room', ['gardenDoor', 'keyWall', 'sideWindow']),
    label: 'Opening in the wall',
    kind: 'go',
    click: (turn) => turn.go({ view: 'door' }),
  }),
  before({
    id: 'niche-far',
    view: 'room',
    area: areaOf('room', 'cabinet'),
    label: 'Niche',
    kind: 'go',
    click: (turn) => turn.go({ view: 'cabinet' }),
  }),
  before({
    id: 'clock-before',
    view: 'room',
    area: areaOf('room', 'clock'),
    label: 'The clock, under a sheet',
    kind: 'go',
    click: (turn) => turn.go({ view: 'clock' }),
  }),
  before({
    id: 'window-before',
    view: 'room',
    area: areaOf('room', 'endWindow'),
    label: 'Window',
    kind: 'look',
    click: (turn) => {
      turn.vary('window-before', [
        'No blind, and the sun on the seat. One of the bars is still wet with paint.',
        'A garden with nobody in it. I had forgotten that it could look like that.',
      ]);
    },
  }),
  before({
    id: 'to-kitchen-before',
    view: 'room',
    when: (s) => since(2)(s) && until(3)(s),
    area: areaOf('room', 'innerDoor'),
    label: 'The old door, and the steps down to the kitchen',
    kind: 'go',
    click: (turn) => {
      turn.go({ view: 'kitchen' });
      turn.vary('kitchen-before', [
        'The kitchen, at noon. Lime, wet stone, and a kettle that nobody is watching.',
        'Noon in the kitchen.',
      ]);
    },
  }),
  before({
    id: 'inner-door-before',
    view: 'room',
    when: inChapter(1),
    area: areaOf('room', 'innerDoor'),
    label: 'The old door',
    kind: 'look',
    click: (turn) =>
      turn.vary('inner-door-before', [
        'It was here before the builders. By the look of it, it was here before the wall.',
        'I open it and call. The passage says my own voice back to me, a little late.',
      ]),
  }),
  before({
    id: 'inner-stop-before',
    view: 'room',
    area: areaOf('room', 'innerStop'),
    label: 'Stone behind the old door',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'The stone behind the old door, worn as hollow as I know it. Whoever wore it had finished long before I came.',
      ),
  }),
  before({
    id: 'hearth-before',
    view: 'room',
    area: areaOf('room', 'hearth'),
    label: 'Hearth',
    kind: 'look',
    click: (turn) =>
      turn.say('Swept and cold. Somebody has hung his cap on the fender. He will be back for that.'),
  }),
  before({
    id: 'trestle',
    view: 'room',
    area: areaOf('room', 'table'),
    label: 'Trestle',
    kind: 'look',
    click: (turn) =>
      turn.vary('tea', [
        'Three mugs of tea, just poured. They have gone out to eat in the sun.',
        'The tea is still steaming.',
        'Still steaming. I have been away for hours.',
      ]),
  }),

  // The opening
  before({
    id: 'opening',
    view: 'door',
    area: areaOf('door', 'gardenDoor', 0),
    label: 'Props under the lintel',
    kind: 'act',
    click: (turn) => {
      turn.cue('wall-groans');
      turn.vary('props', [
        'Two props, shod with iron at both ends, hold up the wall over the opening. I try one. The wall groans, and dust comes down on my sleeve. Not these. Not yet.',
        'They are holding up the wall. When there is a door here they will be put away somewhere, and that is where I want them.',
      ]);
    },
  }),
  before({
    id: 'gap',
    view: 'door',
    area: areaOf('door', 'doorFloor', 0),
    label: (s) => (s.flags.stop === 'set' ? 'Stone in the floor' : 'Gap in the floor, wet mortar'),
    kind: 'look',
    click: (turn) => {
      if (lookAtThird(turn)) return;
      if (turn.state.flags.stop === 'set')
        turn.say(
          'It sits as if it had been meant to. By the time they are back from their dinner it will not come out again.',
        );
      else
        turn.say(
          'One flag has not been laid yet. The mortar is spread and wet, and marked out for something narrower than a flag.',
        );
    },
    use: {
      stop: (turn) => {
        turn.drop('stop');
        turn.set({ stop: 'set' });
        turn.cue('set-stone');
        turn.say(
          'I let it down into the mortar and lean on it until it stops moving.',
          'And now I remember it. Eleven years of it, in the dark, with my bare foot.',
        );
      },
      chisel: leaveThird,
    },
  }),
  before({
    id: 'dressed-stone',
    view: 'door',
    when: (s) => s.flags.stop === 'loose',
    area: areaOf('door', 'looseStone', 6),
    label: 'Dressed stone',
    kind: 'take',
    click: (turn) => {
      turn.set({ stop: 'carried' });
      turn.give('stop');
      turn.cue('lift-stone');
      turn.say(
        'A squared stone, a hand high. Somebody has chalked NOT WANTED on it. That was my doing. I wrote to them that it would spoil the floor.',
      );
    },
  }),
  before({
    id: 'other-stones',
    view: 'door',
    area: areaOf('door', 'keyWall', 0),
    label: 'Half-built wall',
    kind: 'act',
    click: (turn) => {
      if (turn.state.flags.lid === 'held')
        turn.vary('stones-third', [
          'No mark on any of these, but for the small flame that I put back myself. I had taken it for the name of a mason.',
          'Set hard, and as dumb as stones. I find that I like them for it.',
        ]);
      else
        turn.vary('stones', [
          'I try them one by one. Bedded in and set. There is no mark on any of these.',
          'Set hard. Whoever laid these meant them to stay.',
        ]);
    },
  }),
  before({
    id: 'marked-stone',
    view: 'door',
    when: (s) => s.flags.keyStone === 'in',
    area: areaOf('door', 'markedStone', 0),
    label: 'Stone with a mark on it',
    kind: 'act',
    click: (turn) => {
      turn.set({ keyStone: 'out' });
      turn.cue('pull-stone');
      turn.say(
        'A small flame, cut with a chisel. There is no mortar round this one. It comes out in my hands, and there is something behind it.',
      );
    },
  }),
  before({
    id: 'packet',
    view: 'door',
    when: (s) => s.flags.keyStone === 'out',
    area: areaOf('door', 'markedStone', 0),
    label: 'Something wrapped in paper',
    kind: 'take',
    click: (turn) => {
      turn.set({ keyStone: 'empty' });
      turn.give('key');
      turn.cue('take-key');
      turn.say(
        'The key, as good as new, in a twist of ruled paper.',
        'It is ruled like my diary. I buy those from a man in town whom I have not met yet. I dare say builders use all kinds of paper.',
        'I put the stone back as I found it.',
      );
    },
  }),
  before({
    id: 'small-window-before',
    view: 'door',
    area: areaOf('door', 'sideWindow', 0),
    label: 'Small window',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Clean new glass, and bars I asked for myself. I cannot remember now what I told them the bars were for.',
      ),
  }),

  // The niche
  before({
    id: 'niche',
    view: 'cabinet',
    area: areaOf('cabinet', 'cabinet', 0),
    label: 'Niche',
    kind: 'look',
    click: (turn) => {
      turn.vary('niche', [
        'A niche in the wall, and no door to it yet. In chalk, on the back: PROPS IN HERE WHEN DONE.',
        'So that is what they locked in. The props, when the wall no longer needed them. They would only have had to push the door to.',
      ]);
    },
    use: {
      key: (turn) =>
        turn.say(
          'There is no door here to unlock. There will be, and behind it there will be something worth having.',
        ),
    },
  }),
];
