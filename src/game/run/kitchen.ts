import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { kitchenAreaOf as areaOf } from './layout';
import { aYear } from './night';

type Spot = HotspotDef<HouseFlags>;

/** In this year the apples have gone, and the writing has gone out of the paper. */
const old = ({ flags }: State): boolean => flags.years >= 4;

/** Back to the study. It takes as long as the way down. */
export function goUp(turn: HouseTurn): void {
  turn.cue('down-the-passage');
  turn.say('I go back up, and along the passage. I hold on to what I have in my hands.');
  turn.go({ view: 'run' });
  aYear(turn);
}

function note(turn: HouseTurn): void {
  if (old(turn.state)) {
    turn.vary('her-note-blank', [
      'It is white, on both sides. The ink has gone. I hold it up to the light as long as there is any, and there is the mark of the cup, and where she pressed hard.',
      'There is nothing on it any more. I lay it under the cup again, as she did.',
    ]);
    return;
  }
  const { must, trust } = turn.state.flags;
  turn.vary('her-note', [
    [
      'It is Hester\u2019s hand, and she has been in a hurry.',
      {
        speaker: 'Hester has written',
        text: '\u201cI have called you, and I have shaken you by the shoulder, and you did not turn your head. Your eyes are open. I have put your coat over you. I have done the elbow.\u201d',
      },
      {
        speaker: 'Hester has written',
        text:
          trust === 'hester'
            ? '\u201cYou said at breakfast that you trust me. Then do it now, and wake up.\u201d'
            : must === 'go'
              ? '\u201cYou have been looking at the calendar all the week, as if there were something that you wanted to tell me. Tell me now.\u201d'
              : '\u201cIf this is one of your jokes, I do not think much of it.\u201d',
      },
      {
        speaker: 'Hester has written',
        text: '\u201cI am going with the carrier, and I shall come back with somebody. There is cold mutton in the larder. H.\u201d',
      },
      'I turn it over. There is nothing on the other side. I do not understand it. I was up and about the whole time.',
    ],
    'She has called me, and shaken me, and put my coat over me, and gone for help. I have read it three times. She does not say when.',
  ]);
}

function freeBell(turn: HouseTurn, how: string): void {
  turn.set({ wireEnd: 'free' });
  turn.cue('bell-off');
  turn.say(
    how,
    'The end of the wire slides back into the wall, as far as the knot, and stays there. It is loose now.',
  );
  aYear(turn);
}

/** From far to near. She is not here. It looks as if she had only just gone out, and that was some years ago. */
const spots: Omit<Spot, 'view'>[] = [
  {
    id: 'below-steps',
    area: areaOf('runkitchen', 'steps'),
    label: 'The stairs, and the study above',
    kind: 'go',
    click: goUp,
  },
  {
    id: 'below-buttery',
    area: areaOf('runkitchen', 'butteryDoor'),
    label: 'The buttery',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'There is cold mutton in there, or there was. I do not look. I have no wish to know what has become of it, and I am not hungry. I have not been hungry since eleven o\u2019clock.',
      ),
  },
  {
    id: 'below-hearth',
    area: areaOf('runkitchen', 'hearth'),
    label: 'The kitchen fire',
    kind: 'look',
    click: (turn) =>
      turn.vary('below-hearth', [
        'It is out. It has never been out. She used to say that one might as well let the clock stop.',
        'I lay my hand on the stones. They are as cold as the floor.',
      ]),
  },
  {
    id: 'below-white-wall',
    area: areaOf('runkitchen', 'whiteWall'),
    label: 'The white wall',
    kind: 'look',
    click: (turn) =>
      turn.say('She has whitewashed it again. Nobody has written on it. I look quite closely.'),
  },
  {
    id: 'below-chair',
    when: ({ flags }) => flags.wireEnd === 'fast',
    area: areaOf('runkitchen', 'herChair', 6),
    label: 'Hester\u2019s chair',
    kind: 'look',
    click: (turn) =>
      turn.vary('below-chair', [
        'It is good and solid. She stands on it to reach the hams, and has forbidden me to do the same.',
        'I do not sit down in it. I have sat enough for one evening.',
      ]),
  },
  {
    id: 'below-backdoor',
    area: areaOf('runkitchen', 'backDoor'),
    label: 'The back door',
    kind: 'look',
    click: (turn) =>
      turn.vary('below-backdoor', [
        'It is locked from the outside. She has taken the key with her, so that nobody should get at me.',
        'I call through the keyhole. There is a wind, and it is summer, and it is not summer.',
      ]),
  },
  {
    id: 'below-bell',
    when: ({ flags }) => flags.wireEnd === 'fast',
    area: areaOf('runkitchen', 'bell', 16),
    label: 'The bell, and the wire that it hangs on',
    kind: 'act',
    click: (turn) =>
      freeBell(
        turn,
        'The wire is copper, and as sound as on the day when I put it up. I carry Hester\u2019s chair under it, and climb up, and take the bell off. I set it down on the seat.',
      ),
    use: {
      scissors: (turn) =>
        freeBell(
          turn,
          'I carry Hester\u2019s chair under it, and climb up, and cut the wire behind the bell. It is copper, and goes like thread. I set the bell down on the seat.',
        ),
      'dog-ring': (turn) =>
        turn.say('It would go on the wire. But the wire is wanted somewhere else, if it is wanted at all.'),
    },
  },
  {
    id: 'below-bell-off',
    when: ({ flags }) => flags.wireEnd === 'free',
    area: areaOf('runkitchen', 'chairAtDoor', 6),
    label: 'The bell, on Hester\u2019s chair',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It stands there, and says nothing. The other end of the wire is somewhere in the house, and nothing holds this one any more.',
      ),
  },
  {
    id: 'below-dresser',
    area: areaOf('runkitchen', 'dresser'),
    label: 'The dresser',
    kind: 'look',
    click: (turn) => {
      if (old(turn.state))
        turn.say('Every plate has a little drift of dust in it. It looks as if somebody had been served.');
      else turn.say('All the plates are there but one. She has washed up, before she went.');
    },
  },
  {
    id: 'below-window',
    area: areaOf('runkitchen', 'highWindow', 10),
    label: 'The high window',
    kind: 'look',
    click: (turn) =>
      turn.say('Nettles look in, and lie down, and look in again. I have been meaning to have them cut.'),
  },
  {
    id: 'below-table',
    area: areaOf('runkitchen', 'table', 0),
    label: 'The kitchen table',
    kind: 'look',
    click: (turn) => {
      if (old(turn.state))
        turn.say(
          'The apples have been gone for a long while. There are some pips in the bowl. There is a mouse\u2019s nest in the ball of wool.',
        );
      else
        turn.vary('below-table', [
          'She has been sitting here. There is a sheet of paper under a cup, and her scissors, and a ball of grey wool.',
          'The tea in the cup has dried to a brown ring. I had not known that it was so late.',
        ]);
    },
  },
  {
    id: 'below-note',
    area: areaOf('runkitchen', 'note', 20),
    label: 'A sheet of paper, under a cup',
    kind: 'look',
    click: note,
  },
  {
    id: 'below-scissors',
    when: ({ flags }) => flags.scissors === 'table',
    area: areaOf('runkitchen', 'scissors', 12),
    label: 'Hester\u2019s scissors',
    kind: 'take',
    click: (turn) => {
      turn.set({ scissors: 'taken' });
      turn.give('scissors');
      turn.cue('take-scissors');
      turn.say(
        old(turn.state)
          ? 'They have gone brown along the edges, and the rust comes off on my hand. But they open, and they shut. I hold them, and they do not get any worse.'
          : 'The big iron ones, that nobody else may touch. They lie beside a ball of grey wool. I shall lay them back, and she will see that I have had them all the same.',
      );
      aYear(turn);
    },
  },
];

export const kitchenSpots: Spot[] = spots.map((spot) => ({ ...spot, view: 'runkitchen' }));
