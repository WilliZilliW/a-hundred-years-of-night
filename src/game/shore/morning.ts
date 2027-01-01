import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, State } from '../state';
import { areaOf } from '../study/layout';

type Spot = HotspotDef<HouseFlags>;

/** The leaf has been laid back, and it is the morning after. */
const after = ({ flags }: State) => flags.mist === 'home' && flags.decemberWritten;

/** From far to near, as in the room. Nothing has to be done here. It is a dark morning, and he goes round and looks. */
const spots: (Omit<Spot, 'view' | 'kind'> & { kind?: Spot['kind'] })[] = [
  {
    id: 'morning-clock',
    area: areaOf('room', 'clock', 0),
    label: 'The clock',
    click: (turn) =>
      turn.vary('morning-clock', [
        'It is nine by the kitchen, and by this it is twenty to ten. Nobody has touched it. I ought to know who has touched it.',
        'I hold my watch against it. It does not run fast. It runs as it likes, and when I look at it it runs as it should.',
      ]),
  },
  {
    id: 'morning-shelf',
    area: areaOf('room', 'shelf', 0),
    label: 'My books',
    click: (turn) =>
      turn.vary('morning-shelf', [
        'Her book is not there. The others have moved up. I have not looked under the chair for it.',
        'I know how it ends now. I have told Argus, who took it well.',
      ]),
  },
  {
    id: 'morning-window',
    area: areaOf('room', 'endWindow', 0),
    label: 'The blind. It is up by a hand',
    click: (turn) =>
      turn.vary('morning-window', [
        'That is as high as Hester puts it when she wants to see what the weather is doing, and not to be seen doing it.',
        'It rains. It is a good ordinary rain, with a beginning.',
      ]),
  },
  {
    id: 'morning-inner',
    area: areaOf('room', 'innerDoor', 0),
    label: 'The old door',
    click: (turn) =>
      turn.vary('morning-inner', [
        'She came down in the night, and laid a blanket over me, and made up the fire, and said nothing about it at breakfast. I have known her for sixty years.',
        turn.state.flags.trust === 'hester'
          ? 'I said at breakfast that I trust her. She asked me if I had a temperature.'
          : 'I asked her at breakfast if she remembered a hairpin. She said: \u201cWhich of them?\u201d',
      ]),
  },
  {
    id: 'morning-cabinet',
    area: areaOf('room', 'cabinet', 0),
    label: 'Cabinet',
    click: (turn) => turn.say('It is there, and there is nothing in it. I have got quite fond of that.'),
  },
  {
    id: 'morning-mirror',
    area: areaOf('room', 'mirror', 0),
    label: 'The mirror',
    click: (turn) =>
      turn.vary('morning-mirror', [
        'I have wished it good morning. It looks as if it needed it.',
        'There is an old man in it, with salt in his beard.',
      ]),
  },
  {
    id: 'morning-hearth',
    area: areaOf('room', 'hearth'),
    label: 'The fire',
    click: (turn) =>
      turn.vary('morning-hearth', [
        'There is a log on it that I have not put there.',
        'I hold my hands out to it. I have pushed up my sleeves, so as to keep one of them as it is.',
      ]),
  },
  {
    id: 'morning-side-window',
    area: areaOf('room', 'sideWindow', 20),
    label: 'My candles, in the new pane',
    click: (turn) =>
      turn.vary('morning-side-window', [
        'Two candles, and two lights. I move one of the candles, and one of the lights moves. I have done it three times.',
        'Two and two. I do not do any more sums today.',
      ]),
  },
  {
    id: 'morning-garden-door',
    area: areaOf('room', 'gardenDoor'),
    label: 'The garden door',
    click: (turn) =>
      turn.vary('morning-garden-door', [
        'Three bolts, three boards, two props, one stone. On this side of it there is a little grey sand on the floor. I have swept it into an envelope.',
        'I listen. There is nobody there. I am surprised to find that I mind.',
      ]),
  },
  {
    id: 'morning-argus',
    area: { x: 280, y: 810, w: 240, h: 120 },
    label: 'Argus',
    click: (turn) =>
      turn.vary('morning-argus', [
        'He sleeps. His feet are going. They are wet.',
        'I ask him how far we were. He opens one eye, and shuts it.',
      ]),
  },
  {
    id: 'morning-candles',
    area: areaOf('room', 'table', 0),
    label: 'The candles, and the table under them',
    click: (turn) =>
      turn.say(
        'One needs them until ten, at this time of the year. They stand straight, both of them, and throw two shadows of everything.',
      ),
  },
  {
    id: 'morning-diary',
    area: areaOf('room', 'diary', 0),
    label: 'My diary',
    kind: 'act',
    click: (turn) => turn.cue('journal'),
  },
  {
    id: 'morning-chair',
    area: areaOf('room', 'armchair', 0),
    label: 'My chair',
    click: (turn) =>
      turn.vary('morning-chair', [
        'I sit in it for a while with my feet under me. It is a good deal less comfortable than she made it look.',
        'The blanket is Hester\u2019s own. It is the one with the burn in it.',
      ]),
  },
];

export const morningSpots: Spot[] = spots.map((spot) => ({
  ...spot,
  kind: spot.kind ?? 'look',
  view: 'room',
  when: after,
}));
