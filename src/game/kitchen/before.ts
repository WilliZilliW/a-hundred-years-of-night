import type { HotspotDef } from '../../engine/core/types';
import { type HouseFlags, type HouseTurn, inChapter, type State } from '../state';
import { areaOf } from './layout';
import { leaded, wished } from './state';

type Spot = HotspotDef<HouseFlags>;

const before = (spot: Omit<Spot, 'variants'>): Spot => ({ ...spot, variants: ['before'] });
const hot = (s: State) => s.flags.ladle === 'hot';

/** The same noon as in the study. The builders have left a fire, a ladle and a clean wall. */
export const beforeSpots: Spot[] = [
  before({
    id: 'steps-before',
    view: 'kitchen',
    area: areaOf('kitchen', 'steps'),
    label: 'Steps up to the study',
    kind: 'go',
    click: (turn) => {
      if (hot(turn.state)) {
        turn.say(
          'Not up those stairs with a ladle of melted lead. It would be cold by the top, and I should be at the bottom.',
        );
        return;
      }
      turn.go({ view: 'room' });
    },
  }),
  before({
    id: 'cellar-before',
    view: 'kitchen',
    when: inChapter(2),
    area: areaOf('kitchen', 'cellarDoor'),
    label: 'Cellar door',
    kind: 'look',
    click: (turn) =>
      turn.vary('cellar-before', [
        'Somebody has chalked a cross on it, and under the cross: NOT THIS. I never asked them for that.',
        'There are no boot marks in front of it. There is lime on the floor everywhere else.',
      ]),
  }),
  before({
    id: 'buttery-before',
    view: 'kitchen',
    area: areaOf('kitchen', 'butteryDoor'),
    label: 'Opening to the buttery',
    kind: 'go',
    click: (turn) => turn.go({ view: 'buttery' }),
    use: {
      hot: (turn) => {
        turn.go({ view: 'buttery' });
        pour(turn);
      },
    },
  }),
  before({
    id: 'brazier',
    view: 'kitchen',
    area: areaOf('kitchen', 'brazier'),
    label: 'Brazier',
    kind: 'look',
    click: (turn) => {
      if (hot(turn.state)) turn.say('It has done what I wanted of it. The kettle can have it back.');
      else
        turn.vary('brazier', [
          'A basket of charcoal, white in the middle, with a kettle at the edge. There are bright grey drops on the flags all round it.',
          'The grey drops are lead. They have been melting it here, and spilling it, and I dare say swearing.',
        ]);
    },
    use: {
      lead: melt,
      ladle: melt,
      hot: (turn) => turn.say('It is hot enough. It wants pouring, not cooking.'),
    },
  }),
  before({
    id: 'white-wall-before',
    view: 'kitchen',
    area: areaOf('kitchen', 'whiteWall'),
    label: (s) => (wished(s.flags) ? 'The wall with my line on it' : 'Bare wall beside the hearth'),
    kind: 'go',
    click: (turn) => turn.go({ view: 'whitewall' }),
    use: {
      pencil: (turn) => {
        turn.go({ view: 'whitewall' });
        write(turn);
      },
    },
  }),
  before({
    id: 'back-door-before',
    view: 'kitchen',
    area: areaOf('kitchen', 'backDoor'),
    label: 'Back door, and a window leaning beside it',
    kind: 'go',
    click: (turn) => turn.go({ view: 'backdoor' }),
  }),
  before({
    id: 'crates',
    view: 'kitchen',
    area: areaOf('kitchen', 'dresser'),
    label: 'Crates',
    kind: 'look',
    click: (turn) =>
      turn.vary('crates', [
        'Crates, sent on ahead. KITCHEN, in my sister\u2019s square hand. THIS WAY UP. NOT THIS ONE, ALBERT.',
        'She packed for both of us. I was reading.',
      ]),
  }),
  before({
    id: 'dinner',
    view: 'kitchen',
    area: areaOf('kitchen', 'table'),
    label: 'Boards on trestles',
    kind: 'look',
    click: (turn) =>
      turn.vary('dinner', [
        'Three caps, a loaf, a plumb line. They have gone out to eat in the sun, as they always have.',
        'I could take the loaf. They would blame Albert.',
      ]),
  }),

  // The back door
  before({
    id: 'shut-door-before',
    view: 'backdoor',
    area: areaOf('backdoor', 'backDoor', 0),
    label: 'Back door',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'The one thing down here that they have not touched. The foreman wrote that he would not know how to better it, and that he would sooner not try.',
      ),
  }),
  before({
    id: 'old-window',
    view: 'backdoor',
    when: (s) => s.flags.lead === 'window',
    area: areaOf('backdoor', 'oldWindow', 0),
    label: 'Old window in its lead',
    kind: 'take',
    click: (turn) => {
      turn.set({ lead: 'carried' });
      turn.give('lead');
      turn.cue('strip-lead');
      turn.say(
        'They took this out of the buttery and put bars in its place. Half the panes have gone, and only the lead holds the rest. It peels off like the rind of a cheese.',
      );
      if (turn.state.flags.barMet || turn.state.flags.barSeen)
        turn.say('I roll up a yard of it. There is more than enough here for one bar.');
      else turn.say('I roll up a yard of it. My pockets have always known more than I do.');
    },
  }),
  before({
    id: 'bare-window',
    view: 'backdoor',
    when: (s) => s.flags.lead !== 'window',
    area: areaOf('backdoor', 'oldWindow', 0),
    label: 'What is left of the old window',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It has sat down on itself. There was nothing holding it up but the lead, and I have the lead.',
      ),
  }),

  // The buttery
  before({
    id: 'bars-before',
    view: 'buttery',
    area: areaOf('buttery', 'bars', 0),
    label: 'Barred window',
    kind: 'look',
    click: (turn) =>
      turn.vary('bars-before', [
        'The two outer bars stand in collars of lead, bright as new coins. I try them. They might have grown there.',
        'Through it I can see the garden, and a thorn no higher than my knee.',
      ]),
    use: {
      hot: pour,
      lead: coldLead,
      ladle: emptyLadle,
    },
  }),
  before({
    id: 'middle-bar',
    view: 'buttery',
    area: areaOf('buttery', 'middleBar', 0),
    label: (s) => (leaded(s.flags) ? 'Middle bar, set in lead' : 'Middle bar, held by a wedge'),
    kind: 'look',
    click: (turn) => {
      const { flags } = turn.state;
      if (leaded(flags))
        turn.vary('bar-leaded', [
          'Three collars. The third is not as neat as the others. It is the only one I would put my name to.',
          'I give it a pull. It does not so much as notice.',
        ]);
      else if (flags.barSeen)
        turn.say(
          'A wedge of wood, and on the wall in red chalk: OUT OF LEAD. MORTAR FOR THIS ONE. I have seen what the mortar comes to.',
        );
      else
        turn.vary('bar-wedged', [
          'The middle bar stands loose in its hole, with a wedge of wood beside it. On the wall, in red chalk: OUT OF LEAD. MORTAR FOR THIS ONE.',
          'It turns when I take hold of it. Mortar will stop that, for as long as mortar lasts.',
        ]);
    },
    use: {
      hot: pour,
      lead: coldLead,
      ladle: emptyLadle,
    },
  }),
  before({
    id: 'slab-before',
    view: 'buttery',
    area: areaOf('buttery', 'slab', 0),
    label: 'Stone slab',
    kind: 'look',
    click: (turn) =>
      turn.say('Stone, on brick piers. It is as cold as a well, even at noon. Butter will like it here.'),
  }),
  before({
    id: 'ladle',
    view: 'buttery',
    when: (s) => s.flags.ladle === 'slab',
    area: areaOf('buttery', 'ladle', 0),
    label: 'Iron ladle',
    kind: 'take',
    click: (turn) => {
      turn.set({ ladle: 'carried' });
      turn.give('ladle');
      turn.cue('take-ladle');
      turn.say(
        'A long iron ladle, with a bright skin in the bowl of it, like the skin on cold gravy. That is lead.',
      );
    },
  }),

  // The wall
  before({
    id: 'bare-wall',
    view: 'whitewall',
    area: areaOf('whitewall', 'writing', 0),
    label: (s) => (wished(s.flags) ? 'My line' : 'Bare plaster'),
    kind: 'look',
    click: (turn) => {
      const { flags } = turn.state;
      if (wished(flags))
        turn.vary('my-line', [
          '\u201c9 November. Many happy returns, Hester.\u201d It looks very black there. I hope that nobody wipes it off.',
          'She will not see it for four months. I find that I should like to watch.',
        ]);
      else if (flags.dayKnown)
        turn.say(
          'Here is where she stands, every ninth of November. The plaster is hardly dry. There is not a mark on it yet.',
        );
      else
        turn.say(
          'New plaster, hardly dry, and as clean as a sheet of paper. It is the only clean thing in the room.',
        );
    },
    use: { pencil: write },
  }),
  before({
    id: 'flat-pencil',
    view: 'whitewall',
    when: (s) => s.flags.pencil === 'ledge',
    area: areaOf('whitewall', 'flatPencil', 0),
    label: 'Carpenter\u2019s pencil',
    kind: 'take',
    click: (turn) => {
      turn.set({ pencil: 'carried' });
      turn.give('pencil');
      turn.cue('take-pencil');
      turn.say('A flat pencil, sharpened with a knife and bitten at the other end.');
    },
  }),
];

function coldLead(turn: HouseTurn): void {
  turn.say('Cold, it is only a grey ribbon. The other two were poured.');
}

function emptyLadle(turn: HouseTurn): void {
  turn.say('A ladle, and nothing in it. This wants filling before it is any use to a bar.');
}

function melt(turn: HouseTurn): void {
  const { lead, ladle } = turn.state.flags;
  if (lead !== 'carried') {
    turn.vary('hot-ladle', [
      'I warm the ladle through. The bright skin in the bowl of it runs together into one drop. One drop is no good to anybody.',
      'An empty ladle, very hot. I want lead, and more of it than this.',
    ]);
    return;
  }
  if (ladle !== 'carried') {
    turn.say('It would run away through the coals. It has to be melted in something, and carried in it.');
    return;
  }
  turn.drop('lead');
  turn.drop('ladle');
  turn.set({ lead: 'spent', ladle: 'hot' });
  turn.give('hot');
  turn.cue('melt');
  turn.say(
    'I coil the lead in the ladle and set it in the white of the coals. It sulks. Then it lets go all at once, and there is a small round looking-glass in the bowl.',
  );
}

function pour(turn: HouseTurn): void {
  turn.drop('hot');
  turn.set({ ladle: 'spent' });
  turn.cue('pour');
  turn.say(
    'I pull the wedge, hold the bar upright and pour. It spits, and smokes, and goes dull from the edge inwards. I count to a hundred.',
    'A drop of it lands on my thumb. I look at the burn, and the burn is an old one. I have always had it. I never could think where I got it.',
  );
}

function write(turn: HouseTurn): void {
  if (!turn.state.flags.dayKnown) {
    turn.say('A pencil, a clean wall, and nothing to say. It would not be the first time.');
    return;
  }
  turn.drop('pencil');
  turn.set({ pencil: 'used' });
  turn.cue('pencil');
  turn.say(
    'I write it at the height of her eyes. \u201c9 November. Many happy returns, Hester.\u201d',
    'It is noon, in July, and she has not even seen the house. I have never in my life been early for it before.',
  );
}
