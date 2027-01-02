import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { ruinArea } from './layout';

type Spot = HotspotDef<HouseFlags>;
type Here = Omit<Spot, 'view'>;

/** The first words of the game. Nobody says whose they are. */
export function arrive(turn: HouseTurn): void {
  turn.tell('A ruin, on a rock, above a great deal of water. It is not on the map.');
  turn.say(
    'I have come here to fish, and there are no fish. I have met nobody since the bridge.',
    'I have an hour of light left.',
  );
}

/** The first page, and with it the first night. */
function openBook(turn: HouseTurn): void {
  turn.cue('book-opens');
  turn.say(
    'It is a diary. The leather has gone soft, and the pages are crumpled in one place, as if they had been held very tightly.',
    'I sit down on the stone with my coat on. I mean to read one page.',
  );
  turn.cue('first-page');
  turn.go({ view: 'room' });
  beginTonight(turn);
}

/** What the game once began with. */
export function beginTonight(turn: HouseTurn): void {
  turn.tell(
    'Ten past two in the morning. The house is quiet, in the way that somebody is quiet who is listening.',
  );
  turn.cue('latch');
  turn.tell('That was the garden door.');
}

const lifted =
  (n: HouseFlags['lifted']) =>
  ({ flags }: State): boolean =>
    flags.lifted === n;

const prologue: Here[] = [
  {
    id: 'ruin-far',
    area: ruinArea('ruin', 'farSide', 0),
    label: 'Water',
    kind: 'look',
    click: (turn) =>
      turn.vary('ruin-far', [
        'The river comes over the edge on the other side, and goes down. One can not see where to.',
        'One hears it all the time. After a quarter of an hour one does not hear it any more.',
      ]),
  },
  {
    id: 'ruin-trees',
    area: { x: 470, y: 200, w: 330, h: 300 },
    label: 'Trees',
    kind: 'look',
    click: (turn) =>
      turn.say('Apple trees, and quite wild. They stand in a row. So somebody has planted them.'),
  },
  {
    id: 'ruin-wall',
    area: ruinArea('ruin', 'fragment', 0),
    label: 'A piece of wall',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It is as high as a house, and as broad as a bed, and there is half a window in it. Behind it there is nothing. The rock stops there.',
      ),
  },
  {
    id: 'ruin-bush',
    area: ruinArea('ruin', 'bush', 0),
    label: 'A bramble',
    kind: 'look',
    click: (turn) =>
      turn.say('It is taller than I am, and quite bare. It must have been dead for a long time.'),
  },
  {
    id: 'ruin-rubble',
    area: ruinArea('ruin', 'rubble', 0),
    label: 'Fallen stones',
    kind: 'look',
    click: (turn) =>
      turn.say('They all lie the same way, with their heads to the water, as if it had called them.'),
  },
  {
    id: 'ruin-splinters',
    area: ruinArea('ruin', 'splinters', 14),
    label: 'Splinters',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Good wood, with a bit of polish left on it. It may have been a table. I can not find the other half of it.',
      ),
  },
  {
    id: 'stone-below',
    when: (s) => !lifted(2)(s),
    area: ruinArea('ruin', 'stoneBelow', 8),
    label: (s) => (s.flags.lifted === 0 ? 'A stone under a stone' : 'A flat stone'),
    kind: 'act',
    click: (turn) => {
      if (turn.state.flags.lifted === 0) {
        turn.say('It is flat, and it lies quite level. There is another one on top of it.');
        return;
      }
      turn.cue('lifts-stone');
      turn.set({ lifted: 2 });
      turn.say(
        'Under it there is a hollow, and it is dry. Somebody has laid a book in it. Or it has fallen there, and very neatly.',
      );
    },
  },
  {
    id: 'stone-above',
    when: lifted(0),
    area: ruinArea('ruin', 'stoneAbove', 4),
    label: 'A stone on a stone',
    kind: 'act',
    click: (turn) => {
      turn.cue('lifts-stone');
      turn.set({ lifted: 1 });
      turn.say('It is the only one that lies as if it had been put there. I put it in the grass.');
    },
  },
  {
    id: 'ruin-find',
    when: lifted(2),
    area: ruinArea('ruin', 'find', 20),
    label: 'A book',
    kind: 'act',
    click: openBook,
  },
];

const WATCH = 'A quarter of an hour. I hold my watch to my ear. It goes as it always does.';

/** The same place, and the same evening. Three things are not as they were, and nobody points them out. */
const after: Here[] = [
  {
    id: 'after-far',
    area: ruinArea('ruinafter', 'farSide', 0),
    label: 'Water',
    kind: 'look',
    click: (turn) =>
      turn.vary('after-far', [
        WATCH,
        'It falls and falls, and has done so all the time. I had thought that it was the wind, in there.',
      ]),
  },
  {
    id: 'after-trees',
    area: { x: 0, y: 80, w: 230, h: 380 },
    label: 'His apple trees',
    kind: 'look',
    click: (turn) =>
      turn.say('I count them. There is one for every year, and one that he has not written about.'),
  },
  {
    id: 'after-wall',
    area: ruinArea('ruinafter', 'fragment', 0),
    label: 'The wall beside the garden door',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It has the small window in it. One can look through that from both sides now. I look for a stone with a flame on it, and where it should be there is a gap.',
      ),
  },
  {
    id: 'after-rose',
    area: ruinArea('ruinafter', 'bush', 0),
    label: 'A rose',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It is taller than I am, and there are more flowers on it than I can count. One smells it as far as the edge.',
      ),
  },
  {
    id: 'after-rubble',
    area: ruinArea('ruinafter', 'rubble', 0),
    label: 'Fallen stones',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'I turn one or two of them over, and look at the back of them. They are all blank. I do not know what I would have done otherwise.',
      ),
  },
  {
    id: 'after-beside',
    area: ruinArea('ruinafter', 'beside', 16),
    label: (s) => (s.flags.herWay === 'wax' ? 'A cup, upside down on its saucer' : 'Another book'),
    kind: 'look',
    click: (turn) =>
      turn.say(
        turn.state.flags.herWay === 'wax'
          ? 'There is not a chip in it. I turn it the right way up. A little later I turn it back again.'
          : 'It is bound in oilcloth, and ruled for figures. Flour, candles, string. It goes on for three years longer than his.',
      ),
  },
  {
    id: 'after-diary',
    area: ruinArea('ruinafter', 'find', 10),
    label: 'His diary',
    kind: 'act',
    click: (turn) => {
      turn.cue('pages-turn');
      turn.set({ last: 'end' });
      turn.go({ view: 'first' });
      turn.say(
        'I turn back to the first page.',
        'They all stand there. It is a good plain hand.',
        'And there is room in the margin.',
      );
      turn.cue('journal');
    },
  },
];

const at =
  (view: string) =>
  (spot: Here): Spot => ({ ...spot, view });

export const prologueSpots: Spot[] = prologue.map(at('ruin'));
export const afterSpots: Spot[] = after.map(at('ruinafter'));
