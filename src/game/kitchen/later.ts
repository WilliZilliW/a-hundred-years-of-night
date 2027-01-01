import type { HotspotDef } from '../../engine/core/types';
import { type HouseFlags, inChapter, until } from '../state';
import { areaOf } from './layout';
import { leaded, wished } from './state';

type Spot = HotspotDef<HouseFlags>;

const later = (spot: Omit<Spot, 'variants'>): Spot => ({ ...spot, variants: ['later'] });

/** A hundred years on. What he has mended stands, and what she wrote has come out of the wall. */
export const laterSpots: Spot[] = [
  later({
    id: 'steps-later',
    view: 'kitchen',
    area: areaOf('kitchen', 'steps'),
    label: 'Steps up to the study',
    kind: 'go',
    click: (turn) => turn.go({ view: 'room' }),
  }),
  later({
    id: 'cellar-later',
    view: 'kitchen',
    when: inChapter(2),
    area: areaOf('kitchen', 'cellarDoor'),
    label: 'Cellar door',
    kind: 'look',
    click: (turn) =>
      turn.vary('cellar-later', [
        'Shut. I look at it for some time before I know what is wrong with it. Nothing is. It is just as I left it tonight.',
        'The same nail heads, the same scratch under the lock. There is a hand of dust on everything else in this room.',
      ]),
  }),
  later({
    id: 'buttery-later',
    view: 'kitchen',
    area: areaOf('kitchen', 'butteryDoor'),
    label: (s) => (leaded(s.flags) ? 'The buttery. Its door is standing' : 'Where the buttery door was'),
    kind: 'go',
    click: (turn) => turn.go({ view: 'buttery' }),
  }),
  later({
    id: 'burst-door',
    view: 'kitchen',
    when: (s) => !leaded(s.flags),
    area: areaOf('kitchen', 'burstDoor'),
    label: 'Broken door on the floor',
    kind: 'look',
    click: (turn) =>
      turn.vary('burst-door', [
        'The buttery door, in two pieces, on the kitchen floor. It opens inwards. It has gone outwards.',
        'Her bolt is still on it, and still shot.',
      ]),
  }),
  later({
    id: 'hearth-later',
    view: 'kitchen',
    area: areaOf('kitchen', 'hearth'),
    label: 'Hearth',
    kind: 'look',
    click: (turn) =>
      turn.say('A jackdaw\u2019s nest has come down the chimney, and has taken its time about it.'),
  }),
  later({
    id: 'white-wall-later',
    view: 'kitchen',
    area: areaOf('kitchen', 'whiteWall'),
    label: 'White wall. The whitewash has come off',
    kind: 'go',
    click: (turn) => turn.go({ view: 'whitewall' }),
  }),
  later({
    id: 'chair-later',
    view: 'kitchen',
    area: areaOf('kitchen', 'herChair'),
    label: (s) => (s.flags.hesterOut && !s.flags.agreed ? 'Two chairs' : 'A chair'),
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.agreed)
        turn.say(
          'One chair, turned to the hearth. The other one is over by the back door. That was a long evening, then.',
        );
      else if (turn.state.flags.hesterOut)
        turn.say(
          'Two frames now, side by side, turned to the hearth. There was one. I do not remember carrying the other down.',
        );
      else
        turn.say(
          'The frame of a chair, turned to the hearth. The seat has gone. She always sat with her back to the room.',
        );
    },
  }),
  later({
    id: 'back-door-later',
    view: 'kitchen',
    when: until(3),
    area: areaOf('kitchen', 'backDoor'),
    label: 'Back door',
    kind: 'look',
    click: (turn) =>
      turn.vary('back-door-later', [
        'Shut, with all its bolts home. It has kept its side of the bargain. They never came in that way.',
        'Oak and iron, and a hundred years of nobody opening it.',
      ]),
  }),
  later({
    id: 'dresser-later',
    view: 'kitchen',
    area: areaOf('kitchen', 'dresser'),
    label: (s) => (s.flags.plateFell ? 'Dresser' : 'Dresser, with one plate on it'),
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.plateFell) {
        turn.say('An empty rack. I would sooner that it had not waited for me.');
        return;
      }
      turn.set({ plateFell: true });
      turn.cue('plate-falls');
      turn.say(
        'There was one plate left on the rack. It had stood there for a hundred years, until somebody looked at it.',
      );
    },
  }),
  later({
    id: 'table-later-kitchen',
    view: 'kitchen',
    area: areaOf('kitchen', 'table'),
    label: 'Kitchen table',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It has gone down on its knees at the far end, like a cow getting up in a field. It never got up.',
      ),
  }),

  // The buttery
  later({
    id: 'bars-later',
    view: 'buttery',
    area: areaOf('buttery', 'bars', 0),
    label: (s) => (leaded(s.flags) ? 'Three bars' : 'Two bars, and a gap'),
    kind: 'look',
    click: (turn) => {
      if (leaded(turn.state.flags))
        turn.vary('bars-held', [
          'Three bars, three collars of lead. The middle one was poured by somebody who had never done it before.',
          'There are scratches on the middle bar, a great many, all at the height of the collar. The collar has not moved.',
        ]);
      else {
        turn.set({ barSeen: true });
        turn.vary('bars-gone', [
          'Two bars, each in its collar of lead, and as firm as the day they went in. The middle one has gone. There was no lead round that one.',
          'The hole that it stood in is as smooth as an egg-cup. It has been turned round in there, over and over, by something that was not in a hurry.',
        ]);
      }
    },
  }),
  later({
    id: 'slab-later',
    view: 'buttery',
    area: areaOf('buttery', 'slab', 0),
    label: 'Stone slab',
    kind: 'look',
    click: (turn) =>
      turn.say('Still as cold as a well. That is the one thing in the house that has kept its word.'),
  }),
  later({
    id: 'fallen-bar',
    view: 'buttery',
    when: (s) => !leaded(s.flags),
    area: areaOf('buttery', 'fallenBar', 6),
    label: 'Iron bar on the slab',
    kind: 'look',
    click: (turn) => {
      turn.set({ barSeen: true });
      turn.say(
        'The middle bar. There is a crust of mortar on its foot. They ran out of lead, I suppose, and used what they had.',
      );
    },
  }),
  later({
    id: 'spectacles',
    view: 'buttery',
    when: (s) => !leaded(s.flags),
    area: areaOf('buttery', 'spectacles', 6),
    label: 'Spectacles',
    kind: 'look',
    click: (turn) =>
      turn.vary('spectacles', [
        'A pair of spectacles, folded, under the window. Both glasses are whole.',
        'She takes them off when she needs both hands for something.',
      ]),
  }),

  // The wall
  later({
    id: 'lines',
    view: 'whitewall',
    area: areaOf('whitewall', 'writing', 0),
    label: 'Pencil lines',
    kind: 'look',
    click: (turn) => {
      const { flags } = turn.state;
      if (wished(flags)) {
        turn.vary('lines-answered', [
          [
            'The first line is mine. The others are hers, one for every year, and she has not wasted a word on any of them.',
            '\u201c57. How did he know where I should stand?\u201d \u201c58. Still there.\u201d \u201c59. Went round it with the brush.\u201d \u201c60. Still there.\u201d',
          ],
          'It goes on like that. She never mentioned it. I never asked her why she did that piece of wall herself.',
        ]);
        if (flags.hesterOut)
          turn.vary('twelfth', [
            'And there is a twelfth. \u201c68. Two cups.\u201d',
            'And the twelfth. \u201c68. Two cups.\u201d',
          ]);
        return;
      }
      if (flags.dayKnown) {
        turn.vary('lines-again', [
          'Fifty-seven to sixty-seven. He did not say, he did not say. I go down them with my finger, and there is no twelfth line.',
          'She pressed harder in the first years.',
        ]);
        return;
      }
      turn.set({ dayKnown: true });
      turn.say(
        'The whitewash has come down in plates, and there is pencil under it, in my sister\u2019s square hand. Eleven lines.',
        '\u201c9 November. 57. He did not say.\u201d \u201c9 November. 58. He did not say.\u201d It goes on like that, down to sixty-seven.',
      );
      turn.cue('sinks-in');
      turn.say(
        'Her birthday. She has had one every year, and written it down, and painted it over in the spring.',
        'It is the ninth of November tonight. She is sixty-eight. There is no twelfth line.',
      );
    },
  }),
  later({
    id: 'string-later',
    view: 'whitewall',
    area: areaOf('whitewall', 'stringPencil', 0),
    label: 'A nail, and a bit of string',
    kind: 'look',
    click: (turn) => turn.say('A nail, with a bit of string on it. The pencil has gone the way of pencils.'),
  }),
];
