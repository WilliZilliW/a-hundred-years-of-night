import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { areaOf } from './layout';
import { begun, besieged, crept, grown, hung } from './state';

type Spot = HotspotDef<HouseFlags>;

/** Before he sits down. What there is to do in the night itself is in `night.ts`. */
const now = (spot: Omit<Spot, 'variants'>): Spot => ({
  ...spot,
  variants: ['now'],
  when: (s) => !besieged(s.flags) && (spot.when?.(s) ?? true),
});
const after = (s: State) => begun(s.flags);

/** Down to the study. The clock is there, and it is never further away than this. */
export function goDown(turn: HouseTurn): void {
  turn.go({ view: 'room' });
}

export const nowSpots: Spot[] = [
  now({
    id: 'stair-door',
    view: 'bedroom',
    area: areaOf('bedroom', 'stairDoor'),
    label: 'Stairs down to the study',
    kind: 'go',
    click: goDown,
  }),
  now({
    id: 'rungs',
    view: 'bedroom',
    area: areaOf('bedroom', 'rungs'),
    label: 'Iron rungs, and the hatch to the roof',
    kind: 'go',
    click: (turn) => {
      turn.go({ view: 'roof' });
      if (after(turn.state)) return;
      turn.vary('roof-now', [
        'I put my shoulder to the hatch, and the wind takes it out of my hands. I set the lantern down where it has something to lean on.',
        'The roof. It blows from the north, and a little from everywhere else.',
      ]);
    },
  }),
  now({
    id: 'window-up',
    view: 'bedroom',
    area: areaOf('bedroom', 'window'),
    label: (s) =>
      after(s) ? 'Window, and nothing in it' : grown(s.flags) ? 'Window, full of leaves' : 'Window',
    kind: 'go',
    click: (turn) => {
      turn.go({ view: 'ledge' });
      if (after(turn.state)) return;
      if (grown(turn.state.flags))
        turn.vary('lean-out-leaves', [
          'I have to put the leaves aside with both hands to get my head out. In November they are mostly thorns.',
          'I lean out, with my sleeves pulled down over my hands.',
        ]);
      else
        turn.vary('lean-out', [
          'I push up the sash and lean out. There is nothing under me but wall, for the height of two men and a half.',
          'I lean out, and hold on to something.',
        ]);
    },
  }),
  now({
    id: 'grate',
    view: 'bedroom',
    area: areaOf('bedroom', 'grate'),
    label: 'Grate, and my candle',
    kind: 'look',
    click: (turn) =>
      turn.vary('grate', [
        'A small iron grate, and the black is still on it. It has never been lit. This is the room for guests.',
        'We have never had a guest. I stand my candle on the shelf over it, and it looks surprised to be asked.',
      ]),
  }),
  now({
    id: 'crank',
    view: 'bedroom',
    area: areaOf('bedroom', 'crank'),
    label: (s) => (hung(s.flags) ? 'Bell crank' : 'Bell crank, without a bell'),
    kind: 'act',
    click: (turn) => {
      const { flags } = turn.state;
      if (after(turn.state)) {
        turn.say('I rest my hand on it. It is still warm, or my hand is.');
        return;
      }
      if (hung(flags)) {
        turn.cue('bell-far');
        turn.vary('crank-hung', [
          'It goes stiffly, and then it goes. Two floors down a bell rings. I hear a chair pushed back, and I call down the stairs that it is only I.',
          'It rings. \u201cI am not coming up again for that,\u201d says my sister, a long way down.',
        ]);
        return;
      }
      turn.cue('crank');
      turn.vary('crank', [
        'A brass crank, to ring for the kitchen. It turns, and there is nothing on the end of it. I was going to have bells put in.',
        'Then I asked myself who would come when they rang, and I wrote to the man and told him that I did not want them.',
      ]);
    },
    use: {
      bell: (turn) =>
        turn.say('It is the other end of the wire that wants a bell. This end only wants somebody to pull.'),
    },
  }),
  now({
    id: 'bedstead',
    view: 'bedroom',
    area: areaOf('bedroom', 'bedstead'),
    label: 'Iron bedstead',
    kind: 'look',
    click: (turn) =>
      turn.vary('bedstead', [
        'A bedstead in four pieces. It came with the rest of our things, and nobody has ever put it together.',
        'I could jam it in the window. It would keep out a large dog, if the dog was not very much in earnest.',
      ]),
  }),
  now({
    id: 'dead-rose',
    view: 'bedroom',
    when: (s) => s.flags.rose === 'sack',
    area: areaOf('bedroom', 'sack'),
    label: 'Sack, with a label',
    kind: 'look',
    click: (turn) =>
      turn.vary('dead-rose', [
        [
          'A sack with a root in it, as dry as a pipe stem. There is a label, in my sister\u2019s square hand. THE ROSE FROM HOME. TO GO IN THE GROUND AT ONCE.',
          'It has stood in this corner for eleven years. She must have asked me where it was. I do not remember that she asked me.',
        ],
        'I snap a twig of it. It is brown all the way through. At once, she wrote.',
      ]),
  }),
  now({
    id: 'candle-ends',
    view: 'bedroom',
    when: (s) => hung(s.flags),
    area: areaOf('bedroom', 'sill'),
    label: 'Candle ends',
    kind: 'look',
    click: (turn) =>
      turn.vary('candle-ends', [
        'Candle ends, in a row, on the window-sill. I count nineteen. That is how often the wind has rung for her in eleven years.',
        'She came up every time, and stood here with a light, and looked at an empty room. Then she went down again. She has never said a word about it.',
      ]),
  }),

  // Leaning out
  now({
    id: 'pipe',
    view: 'ledge',
    area: areaOf('ledge', 'pipe', 30),
    label: (s) =>
      after(s)
        ? 'Where the pipe was'
        : grown(s.flags)
          ? 'Rainwater pipe, and the rose behind it'
          : 'Rainwater pipe',
    kind: 'act',
    click: (turn) => {
      const { flags } = turn.state;
      if (after(turn.state))
        turn.say(
          'Holes, one under another, where the irons were. Nothing will come up that way now that I would not be glad to see.',
        );
      else if (grown(flags)) {
        turn.cue('pipe-grates');
        turn.vary('pipe-loose', [
          'The stem has gone in between the pipe and the wall, as thick as my wrist, and then it has gone on growing. One iron after another has come out of the stone.',
          'I give it a push. It leans away from the house, and thinks about it, and comes back. It is the rose that is holding it up. I shall not waste it on the wind.',
        ]);
      } else
        turn.vary('pipe-firm', [
          'A rainwater pipe. I had it put up in our third year, for the damp, and then I forgot it. I take hold of it and pull. It holds. I paid for it to hold.',
          'It would carry a man. I had never thought of it in that way before.',
          'A crowbar would not shift it. It would want something that got in behind it and did not stop pushing for ten years.',
        ]);
    },
    use: { rose: (turn) => alive(turn) },
  }),
  now({
    id: 'wall-foot',
    view: 'ledge',
    area: areaOf('ledge', 'trench', 0),
    label: (s) => (grown(s.flags) ? 'Foot of the wall. Something has grown there' : 'Foot of the wall'),
    kind: 'look',
    click: (turn) => {
      const { flags } = turn.state;
      if (after(turn.state))
        turn.vary('foot-after', [
          'The pipe lies across the grass in three pieces, with the rose wound round it. I look for anything else that might be lying there, and there is only a place where the grass is flat.',
          'The root is still in the ground. It is as thick as my leg, and it has been broken off at the knee.',
        ]);
      else if (grown(flags))
        turn.vary('foot-grown', [
          'It comes up out of the ground as thick as my leg, and it has had eleven years of my rainwater.',
          'She puts the hips in a cup on the kitchen table every winter. I had thought that they were for cooking.',
        ]);
      else
        turn.vary('foot-bare', [
          'Grass, a long way down. There was a drain dug there once. It was filled in before I ever saw it.',
          'The grass is thicker along the wall, where the drain is. Nothing else has ever been asked to grow there.',
        ]);
    },
    use: { rose: (turn) => alive(turn) },
  }),

  // The roof
  now({
    id: 'hatch',
    view: 'roof',
    area: areaOf('roof', 'hatch'),
    label: 'Hatch, and the rungs down',
    kind: 'back',
    click: (turn) => turn.go({ view: 'bedroom' }),
  }),
  now({
    id: 'corner-stone',
    view: 'roof',
    area: areaOf('roof', ['cornerStone', 'cornerWord'], 0),
    label: (s) => (crept(s.flags) ? 'Coping stone at the corner' : 'Coping stone that has crept out'),
    kind: 'act',
    click: (turn) => {
      if (crept(turn.state.flags))
        turn.vary('corner-firm', [
          'It lies in lime, like all the rest of them but one, and it will lie there until the Last Day.',
          'I lean on it. I might as well lean on the county.',
        ]);
      else {
        turn.cue('stone-grates');
        turn.vary('corner-crept', [
          [
            'The stone at the corner has come out over the edge by the breadth of my hand. There is a sheet of lead under it. The others lie in lime.',
            'Lead is never quite still. It stretches in the sun, and forgets to shrink again. Give it a hundred summers and it will walk off the roof, and take the stone along.',
          ],
          'I lean on it, and it moves, as if it had been waiting for years to be asked. There is nothing under it but the water butt.',
        ]);
      }
    },
  }),
  now({
    id: 'door-stone',
    view: 'roof',
    area: areaOf('roof', ['doorStone', 'doorWord'], 0),
    label: (s) =>
      after(s)
        ? 'Gap in the coping'
        : crept(s.flags)
          ? 'The stone over the garden door. It has crept out'
          : 'Coping stone over the garden door',
    kind: 'act',
    click: (turn) => {
      const { flags } = turn.state;
      if (after(turn.state)) {
        turn.say(
          'I look down through the gap. The stone is lying on the step, in two pieces. There is nothing under it. I did not expect that there would be.',
        );
        return;
      }
      if (crept(flags)) {
        turn.cue('stone-grates');
        turn.vary('door-crept', [
          [
            'It has come out over the edge by the breadth of my hand. Straight below it is the step of the garden door, where Hester sits in the summer and shells her peas.',
            'Eleven summers. I do not think that I shall mention it to her.',
          ],
          'It would go if I leaned on it. I take my hands away, and put them in my pockets. Not before there is somebody under it.',
        ]);
        return;
      }
      turn.vary('door-firm', [
        'If I lie on my stomach I can look straight down on the step of the garden door. Whoever wants to push at the top of it has to stand just there.',
        'This one is bedded in lime. I put my shoulder to it. It does not know that I am here.',
      ]);
    },
    use: {
      lump: (turn) =>
        turn.say(
          'I could write it on the wall tonight, as large as I liked. The man who read such things has been gone for eleven years.',
        ),
    },
  }),
  now({
    id: 'turret',
    view: 'roof',
    area: areaOf('roof', 'turret', 0),
    label: 'Turret',
    kind: 'look',
    click: (turn) =>
      turn.vary('turret', [
        'There is one at every corner but the north, and each of them ends in a point like a candle flame. Nobody can tell me what they were for. They were here before the roof was.',
        'I walk round it. There is no door to it, and there never was one. It does not seem to have struck anybody as odd.',
      ]),
  }),
  now({
    id: 'beyond',
    view: 'roof',
    area: areaOf('roof', 'beyond', 0),
    label: 'Beyond the gardens',
    kind: 'look',
    click: (turn) =>
      turn.vary('beyond', [
        'The gardens, and then the wall, and then a place where the dark is thicker than it is elsewhere. That is the ravine. The river goes into it, and I have never found out where it comes out again.',
        after(turn.state)
          ? 'There is nothing on the lawn. Down by the ravine something white goes from one thorn to the next, and then there is nothing there either.'
          : 'Something white moves down there, along the edge, low, from one thorn to the next. Then another. They are not coming this way yet.',
      ]),
  }),
  now({
    id: 'lantern',
    view: 'roof',
    area: areaOf('roof', 'lantern'),
    label: 'My lantern',
    kind: 'look',
    click: (turn) =>
      after(turn.state)
        ? turn.say('The flame stands straight up in the glass. There is not a breath of wind.')
        : turn.vary('lantern', [
            'It ducks, and comes up again. That is the wind, and nothing but the wind. I have become something of a judge.',
            'The stable lantern. We have no horse. Hester says that a lantern does not know that.',
          ]),
  }),
];

/** The rose has come along from the time of the builders, green and wet. */
function alive(turn: HouseTurn): void {
  turn.say(
    'It is alive, and the ground is there. But it is the eleventh of November, it is dark, and the grass is not empty. By spring it might be as high as my knee.',
  );
}
