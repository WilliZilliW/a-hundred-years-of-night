import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { areaOf } from './layout';

type Spot = HotspotDef<HouseFlags>;

const before = ({ flags }: State) => flags.river !== 'in';
const after = ({ flags }: State) => flags.river === 'in';

/** A flame has never yet been wrong about who is there. */
function lightIt(turn: HouseTurn): void {
  turn.give('candle');
  turn.set({ echo: 'known' });
  turn.cue('match');
  turn.say('I take one out of the bundle, and light it, and hold it in at arm\u2019s length.');
  turn.cue('flame-stands');
  turn.tell('The flame leans inwards a little. Then it stands up, as straight as a soldier.');
  turn.say(
    'If I have learnt one thing this month, it is that. When somebody is there, it goes down.',
    'I hold my breath. So do a dozen others. I breathe out, and they all breathe out.',
    'I have been standing here for a quarter of an hour, being afraid of my own lungs.',
  );
}

export const mouthSpots: Spot[] = [
  {
    id: 'dark-inside',
    view: 'mouth',
    when: before,
    area: areaOf('mouth', 'dark', 0),
    label: ({ flags }) =>
      flags.echo === 'known' ? 'Into the passage' : 'Something is breathing in the dark',
    kind: 'go',
    click: (turn) => {
      if (turn.state.flags.echo === 'known') {
        turn.go({ view: 'passage' });
        turn.vary('first-passage', [
          [
            'It is dry. It goes down a little, and always to the left. Argus gets thinner and thinner behind me.',
          ],
          [],
        ]);
        return;
      }
      turn.cue('hill-breathes');
      turn.vary('breathing', [
        'I listen. It is deep, and not quite even, like somebody old who has come up a flight of stairs. There is another one behind it, and another behind that.',
        'My throat has gone dry, and I cough. A dozen throats cough back, one after another. The last of them is a long way in.',
        [
          'I hold my breath, to hear it better. It stops.',
          'Either that was all me, or it is something that has learnt to do as I do. I have met that one. I want to be told by somebody who has never been wrong.',
        ],
      ]);
    },
    use: {
      candles: (turn) => {
        if (turn.state.flags.echo === 'known') turn.say('I have one lit. The others are for further in.');
        else lightIt(turn);
      },
      candle: (turn) => turn.say('It burns quite straight. It only wants to be carried in.'),
    },
  },
  {
    id: 'passage-drowned',
    view: 'mouth',
    when: after,
    area: areaOf('mouth', 'dark', 0),
    label: 'The passage',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'The whole lake is going in there, like somebody who is late. I have nothing more to do in it.',
      ),
  },
  {
    id: 'argus-mouth',
    view: 'mouth',
    when: after,
    area: areaOf('mouth', 'argusMouth', 0),
    label: ({ flags }) =>
      flags.rope === 'dog' ? 'Argus, with the rope round him' : 'Argus. He can hardly stand',
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.rope === 'dog')
        turn.say(
          'He looks at the knot, and then at me. He thinks that it ought to have been the other way about.',
        );
      else
        turn.vary('argus-mouth', [
          'The water is up to his ribs. He is leaning on me, and I am leaning on him, and one of us is mistaken.',
          'He can swim in a pond, for a stick. He can not climb twenty feet of wet rock.',
        ]);
    },
    use: {
      'rope-end': (turn) => {
        turn.set({ rope: 'dog' });
        turn.drop('rope-end');
        turn.cue('rope-tied');
        turn.say(
          'Round his chest, behind the forelegs, and the knot on his back. My fingers have gone, and I do it with my teeth. He holds quite still.',
        );
      },
      candles: (turn) => turn.say('They are wet.'),
    },
  },
  {
    id: 'rope-in',
    view: 'mouth',
    when: after,
    area: areaOf('mouth', 'ropeMouth', 20),
    label: ({ flags }) =>
      flags.rope === 'oak' ? 'The rope. It is streaming in with the water' : 'Up the rope, to the edge',
    kind: 'go',
    click: (turn) => {
      const { rope } = turn.state.flags;
      if (rope === 'oak') {
        turn.set({ rope: 'end' });
        turn.give('rope-end');
        turn.cue('take-rope');
        turn.say(
          'I get hold of it, and have one foot on the rock, and then I look down at him.',
          'He can not climb a rope. And when I am up there, there will be nobody down here who can tie a knot.',
        );
      } else if (rope === 'end')
        turn.vary('not-without', [
          'Not without him. He came in there after me, and nobody had asked him to.',
          'I have the end of it in my hand. He goes on it first.',
        ]);
      else {
        turn.cue('climb-up');
        turn.go({ view: 'edge' });
        turn.tell(
          'I do not know how I get up. There is grass, and I am lying on it, and it is raining on my face.',
        );
        turn.tell('The rope goes over the edge beside my head. It jerks.');
      }
    },
  },
  {
    id: 'rope-up',
    view: 'mouth',
    when: before,
    area: areaOf('mouth', 'ropeMouth', 20),
    label: 'The rope, up to the edge',
    kind: 'go',
    click: (turn) => {
      turn.cue('climb-up');
      turn.go({ view: 'edge' });
    },
  },
  {
    id: 'pebbles',
    view: 'mouth',
    when: before,
    area: areaOf('mouth', 'pebbles', 0),
    label: 'Loose stones',
    kind: 'act',
    click: (turn) => {
      turn.cue('pebble');
      turn.vary('pebbles', [
        'I send one in with my foot. Chink, it says, and chink, and chink, twenty times, and each time a little further off.',
        'Another. Everything that makes a sound in there makes it a dozen times over. The first is always the real one.',
      ]);
    },
  },
  {
    id: 'ravine-arch',
    view: 'mouth',
    area: areaOf('mouth', 'arch', 0),
    label: 'The arch',
    kind: 'look',
    click: (turn) =>
      turn.vary('ravine-arch', [
        'Rock does not break in arches. I look for a joint, or the mark of a tool, and there is none.',
        'It has been inside the hill until last week. It did not need to look like a door to anybody.',
      ]),
  },
  {
    id: 'sill',
    view: 'mouth',
    area: areaOf('mouth', 'sill', 0),
    label: 'The water, below the sill',
    kind: 'look',
    click: (turn) => {
      if (after(turn.state))
        turn.say('There is no sill any more. It is only where the brown water turns white.');
      else
        turn.vary('sill', [
          'Two hands below the sill. I look at it for a while, and it is a hand and three fingers.',
          'If it comes over, it will have only one way to go.',
        ]);
    },
  },
];
