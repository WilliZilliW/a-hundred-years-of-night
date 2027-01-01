import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { areaOf } from './layout';

type Spot = HotspotDef<HouseFlags>;

/** The nineteenth of November. It begins where no other page does: out of doors. */
export function openFifth(turn: HouseTurn): void {
  turn.cue('page-turns');
  // What he carried on the other evenings has stayed at home.
  for (const item of turn.state.items) turn.drop(item);
  turn.set({ chapter: 5, blind: 0, night: 'over', sleeve: 'free' });
  turn.go({ view: 'edge', variant: 'now' });
  turn.give('rope');
  turn.give('candles');
  turn.cue('page-opens');
  turn.tell(
    'Eight days, and nothing has been at any of the doors.',
    'Half the side of the ravine came down on the night of the wind, and stopped the river. It has been rising since.',
  );
  turn.say(
    'There is a hole in the rock where the side came down. I can see it from here. By tomorrow it will be under water.',
    'Everything that has come to my doors this month has come from this direction. I have told Hester that I am going to look at the water.',
  );
}

const before = ({ flags }: State) => flags.river !== 'in';
const after = ({ flags }: State) => flags.river === 'in' && !flags.nineteenthWritten;
const done = ({ flags }: State) => flags.nineteenthWritten;

/** Argus does not let him go, and he is right. */
function overTheEdge(turn: HouseTurn): void {
  const { rope, sleeve, echo } = turn.state.flags;
  if (rope === 'coil') {
    turn.vary('no-rope', [
      'Twenty feet down, and wet rock all the way. That is what I brought the rope for.',
      'The rope first. It wants something at this end that will still be here when I come back.',
    ]);
    return;
  }
  if (sleeve !== 'let-go') {
    if (sleeve === 'free') {
      turn.set({ sleeve: 'held' });
      turn.cue('dog-pulls');
      turn.tell('I take hold of the rope. Something takes hold of me.');
      turn.say(
        'It is Argus. He has sat down, with my left cuff in his teeth, and he is pulling, quite gently, the other way.',
      );
    }
    turn.talk('sleeve');
    return;
  }
  turn.cue('climb-down');
  turn.go({ view: 'mouth' });
  if (echo !== 'none') return;
  turn.set({ echo: 'heard' });
  turn.tell('He begins to cry as soon as my head is below the edge.');
  turn.cue('hill-breathes');
  turn.tell('I stand on the sill, and hold on to the rope. Something in there is breathing.');
}

/** A yard up, and a yard down, until he lets the tree do the holding. */
function haul(turn: HouseTurn): void {
  const { rope, haul: won } = turn.state.flags;
  if (rope === 'dog') {
    turn.cue('haul-slips');
    turn.vary('haul-slips', [
      [
        'I pull, and he comes up a yard. Then my hands open by themselves, and he goes down a yard.',
        'I can win it. I can not keep it.',
      ],
      'A yard up, and a yard down. He does not make a sound. I have no arms left to do it with. I want something else that can hold.',
    ]);
  } else if (won === 0) {
    turn.set({ haul: 1 });
    turn.cue('haul');
    turn.tell('A yard. I lean back, and the oak holds him while I breathe.');
  } else if (won === 1) {
    turn.set({ haul: 2 });
    turn.cue('haul');
    turn.tell('Another yard. I hear claws, looking for something to stand on.');
  } else theEnd(turn);
}

/** The page is not written at the table. It stops where he does. */
function theEnd(turn: HouseTurn): void {
  turn.cue('haul');
  turn.cue('nose');
  turn.tell('A nose comes over the edge, and then a good deal of wet dog, all at once.');
  turn.tell('He is lying on my arm. I tell him that I did not mean it, what I sai');
  turn.cue('blackout');
  turn.set({ nineteenthWritten: true });
  turn.cue('wake');
  turn.cue('journal');
}

export const edgeSpots: Spot[] = [
  {
    id: 'page-stops',
    view: 'edge',
    when: done,
    area: { x: 260, y: 200, w: 1400, h: 640 },
    label: 'The page stops here',
    kind: 'look',
    click: (turn) => turn.cue('journal'),
  },
  {
    id: 'argus-edge',
    view: 'edge',
    when: ({ flags }) => flags.feet === 'none',
    area: areaOf('edge', 'argus', 0),
    label: ({ flags }) =>
      flags.sleeve === 'held'
        ? 'Argus. He has me by the sleeve'
        : flags.sleeve === 'let-go'
          ? 'Argus. He does not look at me'
          : 'Argus',
    kind: 'look',
    click: (turn) => {
      const { sleeve } = turn.state.flags;
      if (sleeve === 'held') turn.talk('sleeve');
      else if (sleeve === 'free')
        turn.vary('argus-edge', [
          'He is sitting on my left boot. He weighs more than he did this morning.',
          'He is not looking at the hole. He is looking at me, and that is worse.',
        ]);
      else
        turn.vary('argus-ashamed', [
          'He is lying flat in the grass with his chin on it. When I look at him, he looks at something else.',
          'I hold out my hand. He smells at it, to be civil.',
        ]);
    },
    use: {
      rope: (turn) =>
        turn.say('He has had a lead before. He ate it. And today it is he who is holding on to me.'),
    },
  },
  {
    id: 'rope-over-edge',
    view: 'edge',
    when: after,
    area: areaOf('edge', ['ropeEdge', 'hole'], 20),
    label: 'The rope, and Argus on the end of it',
    kind: 'act',
    click: haul,
  },
  {
    id: 'hole',
    view: 'edge',
    when: before,
    area: areaOf('edge', ['ropeEdge', 'hole'], 20),
    label: ({ flags }) => (flags.rope === 'coil' ? 'The hole in the cleft' : 'Down the rope, to the hole'),
    kind: 'go',
    click: overTheEdge,
    use: {
      rope: (turn) =>
        turn.say('It would be no trouble to throw it down there. It is the other end that I am thinking of.'),
      candles: (turn) => turn.say('Down there. Not from up here.'),
    },
  },
  {
    id: 'ash',
    view: 'edge',
    when: before,
    area: areaOf('edge', 'ash', 0),
    label: 'A young ash, at the very edge',
    kind: 'look',
    click: (turn) =>
      turn.vary('ash', [
        'The ground has gone from under it. Half its roots hang out over the edge, and feel about for something.',
        'It has a fine view, and it has not got long to look at it.',
      ]),
    use: {
      rope: (turn) =>
        turn.vary('ash-rope', [
          'It is the nearest. I have the rope halfway round it before I look down. It is holding on with nine fingers, and none of them are in the ground. I take the rope off again, gently.',
          'No. It has enough to carry with itself.',
        ]),
    },
  },
  {
    id: 'oak',
    view: 'edge',
    when: (s) => !done(s),
    area: areaOf('edge', 'oak', 0),
    label: ({ flags }) =>
      flags.rope === 'coil'
        ? 'The old oak'
        : flags.rope === 'turn'
          ? 'The old oak. It holds what I have won'
          : 'The old oak, with the rope round it',
    kind: 'act',
    click: (turn) => {
      const { rope } = turn.state.flags;
      if (rope === 'dog') {
        turn.set({ rope: 'turn' });
        turn.cue('rope-tied');
        turn.say(
          'I crawl to it with the rope over my shoulder, and take another turn round the trunk, and put my feet against it. Now it is not only I who hold him.',
        );
      } else if (rope === 'turn') turn.say('It creaks. I have never heard anything that I liked better.');
      else if (rope === 'coil')
        turn.vary('oak', [
          'It was standing here before there was a house, and I do not think that it has noticed any of us.',
          'It stands some way back from the edge. It may have known something.',
        ]);
      else turn.say('I pull at the knot with all my weight. The oak does not look up.');
    },
    use: {
      rope: (turn) => {
        turn.set({ rope: 'oak' });
        turn.drop('rope');
        turn.cue('rope-tied');
        turn.say(
          'Twice round, and a knot that my father taught me. It has held a bull. I let the other end down into the cleft, and it hangs just across the hole.',
        );
      },
    },
  },
  {
    id: 'lake',
    view: 'edge',
    when: (s) => !done(s),
    area: areaOf('edge', 'lake', 0),
    label: 'The water',
    kind: 'look',
    click: (turn) => {
      if (after(turn.state))
        turn.say('It has come up by the height of a man since three o\u2019clock. It is the rain.');
      else
        turn.vary('lake', [
          'It was a stream at the bottom of a wood. It is as brown as tea now, and there are tree-tops in it.',
          'It rises by a hand a day. It is two hands below the sill of the hole. I have measured it every morning, and I have not told anybody why.',
        ]);
    },
  },
  {
    id: 'house-far',
    view: 'edge',
    when: (s) => !done(s),
    area: areaOf('edge', 'house', 6),
    label: 'The house',
    kind: 'look',
    click: (turn) => {
      if (after(turn.state))
        turn.say('There is a light in the kitchen. I shout. In this rain I do not even hear it myself.');
      else
        turn.vary('house-far', [
          'I do not often see it from outside. It has more points than I remember. There is one light, and that is Hester, and bread.',
          'If I go in now, I shall not come out again, and tomorrow there will be no hole to look into.',
        ]);
    },
  },
  {
    id: 'springs',
    view: 'edge',
    when: (s) => !done(s),
    area: areaOf('edge', 'springs', 0),
    label: 'New springs',
    kind: 'look',
    click: (turn) =>
      turn.vary('springs', [
        'Four of them, out of the bare rock, where there was not so much as a damp place in October.',
        'The hill is letting go of something.',
      ]),
  },
  {
    id: 'clouds',
    view: 'edge',
    when: (s) => !done(s),
    area: areaOf('edge', 'clouds', 0),
    label: ({ flags }) => (flags.river === 'in' ? 'Rain' : 'Clouds'),
    kind: 'look',
    click: (turn) => {
      if (after(turn.state)) turn.say('I lie on my back for a moment, and drink it.');
      else
        turn.vary('clouds', [
          'It will rain before dark. It is a good sort of sky for staying at home.',
          'They are coming up from the west, one behind another, like people who have been told that there is something to see.',
        ]);
    },
  },
];
