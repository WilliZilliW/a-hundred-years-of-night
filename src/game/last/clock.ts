import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, Time } from '../state';
import { MARKS, markArea } from '../study/clock';
import { notYet } from './before';
import { he, perhapsReady } from './evening';
import { studyArea } from './layout';

type Spot = HotspotDef<HouseFlags>;

/** Nobody has ever gone there with something in his pocket. */
function goBefore(turn: HouseTurn): void {
  const { flags } = turn.state;
  if (flags.keyHidden) {
    turn.say('It is in the wall, and it has been found. I leave that alone.');
    return;
  }
  if (flags.oldDoor < 2) {
    turn.say(
      he('Not with that door as it is. I should sit here with my eyes open, and could not lift a hand.'),
      'I take my finger from the dial.',
    );
    return;
  }
  if (flags.leaf === 'book') {
    turn.say(
      'It was wrapped in something when he found it. In a twist of ruled paper. I look for that first.',
    );
    return;
  }
  turn.cue('clock-to-before');
  turn.go({ variant: 'before', view: 'room' });
  turn.tell('Noon. Lime, and sawn wood, and rooks. He has described it so well that I know my way about.');
  turn.say(
    'He could never bring anything with him. I put my hand in my pocket, and the leaf is there.',
    'They have gone out to their dinner. I can hear them talk, in the sun, round the corner.',
  );
}

function comeBack(turn: HouseTurn): void {
  const why = notYet(turn.state);
  if (why) {
    turn.say(why);
    return;
  }
  if (turn.has('point-mallet')) {
    turn.say('I carry the point and the mallet down again, and lay them as they lay.');
    turn.drop('point-mallet');
  }
  turn.cue('clock-to-now');
  turn.set({ tools: 'boards', keyHidden: true });
  turn.go({ variant: 'now', view: 'room' });
  turn.tell('Night, and the two candles. They have not burnt down by a hair.');
  turn.say(
    he('You have been gone for no time at all.'),
    he(
      'It was the first week of November. I went to look at the stone with the flame on it, and there it was. I have never been so glad of anything.',
    ),
    'He says it as if he had to comfort me.',
  );
  perhapsReady(turn);
}

const mark = (time: Time): Spot => ({
  id: `last-mark-${time}`,
  view: 'clock',
  area: markArea(time),
  label: `${MARKS[time].label} (${MARKS[time].known})`,
  kind: 'act',
  click: (turn) => {
    if (turn.state.variant === time) turn.say('The hand is on that mark already.');
    else if (time === 'later')
      turn.vary('last-later', [
        'I have read about that. There was one line that he could still make out, on his own paper, and it was not in his hand. I had rather not know yet which one it is.',
        'No. I know what is there. He has seen it for me.',
      ]);
    else if (time === 'before') goBefore(turn);
    else comeBack(turn);
  },
});

export const clockSpots: Spot[] = [
  {
    id: 'last-pendulum',
    view: 'clock',
    area: studyArea('clock', 'pendulum', 0),
    label: (s) => (s.variant === 'before' ? 'Dust sheet, and the pendulum under it' : 'Pendulum'),
    kind: 'look',
    click: (turn) =>
      turn.say(
        turn.state.variant === 'before'
          ? 'It goes, under there. They told him that it had been in the room when they came. Nobody has ever asked who wound it.'
          : 'There is a hand\u2019s breadth of chain left. He used to wind it at this hour, and the key for that wants ten fingers. It will last as long as it has to.',
      ),
  },
  mark('before'),
  mark('now'),
  mark('later'),
];
