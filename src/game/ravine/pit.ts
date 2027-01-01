import { apart } from '../../engine/core/apart';
import type { HotspotDef, Reply } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { intoTheDark } from './dark';
import { areaOf } from './layout';
import { wave } from './passage';

type Spot = HotspotDef<HouseFlags>;

const quiet = ({ flags }: State) => flags.river !== 'in';
const flooded = ({ flags }: State) => flags.river === 'in';

const OWN = 'That is the one that I see by. There are fourteen others in the bundle.';

/** A stone as large as a loaf, and sixty seconds of nothing. */
function throwStone(turn: HouseTurn): void {
  if (turn.state.flags.fathom) {
    turn.vary('void', [
      'I do not throw any more stones into it. I do not want it to think that I am asking for something.',
      'It has no smell. Every hole in the ground that I have ever met had a smell.',
    ]);
    return;
  }
  turn.set({ fathom: true });
  turn.cue('throw-stone');
  turn.say('I find a stone as large as a loaf, and take two steps, and throw it as far out as I can.');
  turn.cue('no-landing');
  turn.tell('I count. I get to sixty.');
  turn.say(
    'I do not say that it is a long way down. I only say that I have not been told that there is a down.',
    'I have fifteen candles, and I want to see what I am standing beside.',
  );
}

/** Past the tooth of rock, with his face to the wall. It costs him a key. */
function goRound(turn: HouseTurn): void {
  const { lights: ring } = turn.state.flags;
  if (ring < 2) {
    turn.vary('light-first', [
      'The ledge is as broad as my foot there, and I have only one hand for it. I want a light that stays where it is, and there is a niche for one just here.',
      'Not without a light behind me. There is a niche for it.',
    ]);
    return;
  }
  if (ring >= 3) {
    turn.vary('round-again', [
      'I have been round it once. Nobody has asked me to do it again.',
      'No. I know what it costs.',
    ]);
    return;
  }
  turn.say('I go sideways, with my face to the wall, and my cheek on it, and I think about bread.');
  turn.cue('key-falls');
  turn.tell('Something catches. Something gives. I hear it strike the edge, once, very small and clear.');
  turn.cue('no-landing');
  turn.tell('I stand on one leg, and listen for it. It does not land.');
  turn.set({ cellarKey: 'lost' });
  turn.say(
    'It was the key to the cellar. It was in my waistcoat pocket, and it was to stay there.',
    'I have got out of the way of losing things. There is always the clock. There is no clock in here.',
  );
  turn.cue('round-the-pit');
  turn.set({ lights: 3 });
  turn.drop('candles');
  turn.go({ view: 'pit' });
  turn.say(
    'A niche every ten steps, and a candle in every niche, all the way round, and I am back where I began. I have one left. It is in my hand.',
    'On the far side I heard a clock strike four. I stopped, and listened. It was mine. It was over my head.',
  );
}

/** What he came for. */
function lookUp(turn: HouseTurn): void {
  const { lights: ring, squareSeen } = turn.state.flags;
  if (ring < 4) {
    const replies: Reply[] =
      ring < 3
        ? [
            'I hold my candle up as far as I can reach, and I see my arm.',
            'There must be a roof. Something has been holding up my house for all these years.',
          ]
        : [
            'I hold the candle up, and see my arm. I hold it lower, and see my other arm. There are fourteen lights out there, and it is the fifteenth that I see.',
            'It is a poor light that shines in one\u2019s own eyes. I will not blow it out. I am not so fond of the dark as that. But I could do with having it somewhere else.',
          ];
    turn.vary(ring < 3 ? 'look-up' : 'look-up-lit', replies);
    return;
  }
  turn.go({ view: 'above' });
  if (squareSeen) return;
  turn.set({ squareSeen: true });
  turn.cue('eyes-open');
  turn.tell('It comes slowly. There is a roof of rock, drawn in from every side, like the inside of a bell.');
  turn.tell('In the middle of it there is a square.');
  turn.say(
    'It is black, and it is made of wood. I know that wood. I have knelt on the other side of it.',
    'It knocked, on the tenth. I knocked on it, and I was answered. I look for what it can have been standing on.',
  );
  turn.cue('no-landing');
  turn.tell('There is nothing under it. There is nothing under it all the way down.');
  turn.cue('goes-round');
  turn.tell('The candles sink. One after another, round to the left, and they stand up again behind it.');
  turn.say(
    'Something is going round, on the inside, and trying each of them. It goes round twice. There are fifteen niches, and there are fifteen candles.',
  );
  turn.cue('howl');
  turn.tell(
    'Argus lifts up his head and howls. It comes back from below, and there it is very like a laugh.',
  );
  turn.set({ river: 'comes' });
  turn.cue('roar-far');
  turn.tell('And behind me, in the passage, something has begun to hum.');
}

/** It is in the gap by now, or it will be. He can look at it as long as he likes, and he does not like. */
const comesRound: Reply[] = [
  'They sink, and stand up again. It is on the far side.',
  'The one by the tooth of rock goes down, and comes up. It is taking its time. It is looking for a place where there is none.',
  'I do not think that I shall stay to count them.',
];

export const pitSpots: Spot[] = [
  {
    id: 'void',
    view: 'pit',
    when: quiet,
    area: areaOf('pit', 'void', 0),
    label: 'The pit',
    kind: 'act',
    click: throwStone,
    use: {
      candles: (turn) =>
        turn.say(
          'One at a time, into that? It would be like feeding a horse with peas. They ought to stand round the edge.',
        ),
      candle: (turn) => turn.say('I hold it out over the edge. It shows me how black it is.'),
    },
  },
  {
    id: 'roof-above',
    view: 'pit',
    when: quiet,
    area: areaOf('pit', 'roofAbove', 0),
    label: 'Up, over the pit',
    kind: 'look',
    click: lookUp,
    use: {
      candle: lookUp,
      candles: (turn) => turn.say('I have no arms of that length.'),
    },
  },
  {
    id: 'near-niches',
    view: 'pit',
    when: quiet,
    area: areaOf('pit', 'nearRight', 30),
    label: ({ flags }) =>
      flags.lights >= 1 ? 'A candle in a niche' : 'Niches in the wall, one on each side',
    kind: 'look',
    click: niches,
    use: { candles: setNear, candle: (turn) => turn.say(OWN) },
  },
  {
    id: 'near-niche-left',
    view: 'pit',
    when: quiet,
    area: areaOf('pit', 'nearLeft', 30),
    label: ({ flags }) =>
      flags.lights >= 1 ? 'A candle in a niche' : 'Niches in the wall, one on each side',
    kind: 'look',
    click: niches,
    use: { candles: setNear, candle: (turn) => turn.say(OWN) },
  },
  {
    id: 'to-ledge',
    view: 'pit',
    when: quiet,
    area: areaOf('pit', 'toLedge', 10),
    label: 'The ledge, round to the left',
    kind: 'go',
    click: (turn) => {
      if (turn.state.flags.river === 'comes') turn.say('Not now. Whatever is coming, it is coming this way.');
      else turn.go({ view: 'narrow' });
    },
    use: { candles: (turn) => turn.go({ view: 'narrow' }) },
  },
  {
    id: 'stars',
    view: 'pit',
    when: ({ flags }) => flags.lights >= 3,
    area: areaOf('pit', 'stars', 0),
    label: 'Small stars, all round the edge',
    kind: 'look',
    click: (turn) => {
      if (flooded(turn.state)) {
        turn.cue('goes-round-once');
        turn.vary('comes-round', comesRound);
      } else if (turn.state.flags.lights === 4)
        turn.say('They show me the whole of it now. It is as round as the dial of a clock.');
      else
        turn.vary('stars', [
          'They make the dark a good deal larger, and that is all that they do.',
          'They are no brighter for being looked at. It is the one in my hand that is bright.',
        ]);
    },
  },
  {
    id: 'trickle',
    view: 'pit',
    when: ({ flags }) => flags.lights >= 1 && flags.river !== 'in',
    area: areaOf('pit', 'trickle', 20),
    label: 'Water on the floor',
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.lights >= 3)
        turn.say(
          'It is as thin as paper, and it goes from wall to wall. It is raining up there. It was going to.',
        );
      else
        turn.vary('trickle', [
          'A thread of water has found its way down the passage after us. It goes to the edge, and over, and makes no sound about it.',
          'It was not there when we came.',
        ]);
    },
  },
  {
    id: 'argus-pit',
    view: 'pit',
    area: areaOf('pit', 'argusPit', 0),
    label: ({ flags }) =>
      flags.river === 'in'
        ? 'Argus, in the water'
        : flags.river === 'comes'
          ? 'Argus. He is pulling at my coat'
          : 'Argus',
    kind: 'look',
    click: (turn) => {
      const { river, lights: ring } = turn.state.flags;
      if (river === 'in')
        turn.say(
          'He goes in up to the chest, and turns round, and looks at me. His eyes are the brightest things in here.',
        );
      else if (river === 'comes')
        turn.say(
          'He has me by the coat, and he is pulling, the same way as this morning. This time I believe him.',
        );
      else
        turn.vary(`argus-pit-${Math.min(ring, 3)}`, [
          (
            {
              0: 'He lies down a yard from the edge, and puts his chin on it, and looks over. His ears are quite flat.',
              1: 'He is smelling along the floor, at something that glistens.',
              2: 'He has stopped smelling at it. He is drinking it.',
              3: 'He is standing in the water, with one foot up, and he looks at me, and along the passage, and at me.',
            } as Record<number, string>
          )[Math.min(ring, 3)] ?? '',
        ]);
    },
  },
  {
    id: 'pit-out',
    view: 'pit',
    when: quiet,
    area: { x: 560, y: 905, w: 620, h: 170 },
    label: ({ flags }) =>
      flags.river === 'comes' ? 'Back along the passage. It is humming' : 'Back into the passage',
    kind: 'go',
    click: (turn) => {
      if (turn.state.flags.river === 'comes') wave(turn);
      else turn.go({ view: 'passage' });
    },
  },
  {
    id: 'pit-out-wet',
    view: 'pit',
    when: flooded,
    area: { x: 560, y: 820, w: 620, h: 255 },
    label: 'Into the water, and up the passage',
    kind: 'go',
    click: intoTheDark,
  },
  {
    id: 'burning-still',
    view: 'pit',
    when: flooded,
    area: areaOf('pit', 'toLedge', 10),
    label: 'The nearest candle that still burns',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'I could fetch it. The water would have it before I had taken three steps, and then there would be another gap.',
      ),
  },
  // The narrow place
  {
    id: 'ledge-niche',
    view: 'narrow',
    area: areaOf('narrow', 'ledgeNiche', 20),
    label: ({ flags }) => (flags.lights >= 2 ? 'A candle in a niche' : 'A niche in the wall. It is empty'),
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.lights >= 2) turn.say('It burns quite quietly. It does not know where it is.');
      else
        turn.say(
          'Like the one in the passage. There is soot over it, and a little wax. They go on all the way round.',
        );
    },
    use: { candles: setLedge, candle: (turn) => turn.say(OWN) },
  },
  {
    id: 'tooth',
    view: 'narrow',
    area: areaOf('narrow', 'tooth', 20),
    label: 'A tooth of rock',
    kind: 'look',
    click: (turn) =>
      turn.vary('tooth', [
        'It sticks out at the height of my waistcoat pocket, just where the ledge is narrowest. I shall have to go past it with my face to the wall.',
        'I try to break it off. It has been there for longer than waistcoats have.',
      ]),
  },
  {
    id: 'round',
    view: 'narrow',
    area: areaOf('narrow', 'round', 0),
    label: 'Sideways, past the narrow place',
    kind: 'go',
    click: goRound,
    use: { candles: goRound },
  },
  {
    id: 'drop',
    view: 'narrow',
    area: areaOf('narrow', 'drop', 0),
    label: 'The pit',
    kind: 'look',
    click: (turn) =>
      turn.vary('drop', [
        'On one side of me there is a wall, and on the other side there is nothing, and it is nearer.',
        'I find that I am leaning. I did not decide to.',
      ]),
  },
  // Over his head
  {
    id: 'square',
    view: 'above',
    area: areaOf('above', 'square', 10),
    label: 'A square of black wood',
    kind: 'look',
    click: (turn) =>
      turn.vary('square', [
        'I had it under my knees on the tenth, and I thought that it was the bottom of something.',
        'There are two stones lying on the other side of it. I laid them there. It seemed a great weight, at the time.',
      ]),
  },
  {
    id: 'rock',
    view: 'above',
    area: areaOf('above', 'rock', 0),
    label: 'The roof of the pit',
    kind: 'look',
    click: (turn) => turn.say('My house stands on this. I have paid for eleven years to have it painted.'),
  },
];

function niches(turn: HouseTurn): void {
  if (turn.state.flags.lights >= 1) turn.say('It stands in its niche as if it had been measured for it.');
  else
    turn.vary('niches', [
      'Like the one in the passage, and with soot over them. Further off I can make out another on each side, and then my light comes to an end.',
      apart(
        'I count what I can see of them, and then I count the candles in my bundle. Fourteen, and the one in my hand.',
      ),
    ]);
}

function setNear(turn: HouseTurn): void {
  if (turn.state.flags.lights >= 1) {
    turn.say('These have theirs. The next one is round to the left, along the ledge.');
    return;
  }
  turn.set({ lights: 1 });
  turn.cue('candle-set');
  turn.say(
    'One on the left, and one on the right. They fit as if they had been sent for. It makes two small rooms, and the dark between them.',
  );
  turn.cue('thread');
  turn.tell('Something runs past my boot, very thin and quick, and over the edge.');
}

function setLedge(turn: HouseTurn): void {
  if (turn.state.flags.lights >= 2) {
    turn.say('This one has its candle. The others are further round.');
    return;
  }
  if (turn.state.flags.lights < 1) {
    turn.say(
      'I begin at the beginning. There is a niche on each side of the passage, and I want to see my way back.',
    );
    return;
  }
  turn.set({ lights: 2 });
  turn.cue('candle-set');
  turn.say('That is three. I can see where the ledge gets narrow now. I had been happier before.');
}
