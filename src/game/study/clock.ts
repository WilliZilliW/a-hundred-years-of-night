import type { HotspotDef } from '../../engine/core/types';
import { comeHomeThird } from '../cellar/above';
import type { HouseFlags, HouseTurn, State, Time } from '../state';
import { comeHomeFourth, goLaterFourth } from '../upstairs/evening';
import { areaOf, layout, onWall, project } from './layout';
import { lost, pressureFor } from './state';

/** Where the three marks sit on the dial: angle in degrees, clockwise from the top. */
export const MARKS: Record<Time, { angle: number; label: string; known: string }> = {
  before: { angle: 240, label: 'Mark: a stone laid on a stone', known: 'the builders' },
  now: { angle: 0, label: 'Mark: a flame', known: 'tonight' },
  later: { angle: 120, label: 'Mark: an empty ring', known: 'a hundred years on' },
};

const dial = layout.onWall.dial;
const middle = { u: (0.26 + 0.64) / 2, z: (1.74 + 2.12) / 2 };
/** Distance of the marks from the middle of the dial, in metres. */
export const MARK_RADIUS = 0.118;

export function markPoint(time: Time): [number, number] {
  const angle = (MARKS[time].angle * Math.PI) / 180;
  const u = middle.u + Math.sin(angle) * MARK_RADIUS;
  const z = middle.z + Math.cos(angle) * MARK_RADIUS;
  return project('clock', onWall('back', u, z, dial.d[1] ?? 0));
}

export function markArea(time: Time) {
  const [x, y] = markPoint(time);
  return { x: Math.round(x - 60), y: Math.round(y - 60), w: 120, h: 120 };
}

function visited(time: Time, { flags }: State): boolean {
  return time === 'before' ? flags.sawBefore : true;
}

function mark(time: Time): HotspotDef<HouseFlags> {
  const { label, known } = MARKS[time];
  return {
    id: `mark-${time}`,
    view: 'clock',
    when: (s) => s.flags.ran,
    area: markArea(time),
    label: (s) => (visited(time, s) ? `${label} (${known})` : label),
    kind: 'act',
    click: (turn) => turnTo(turn, time),
  };
}

export const clockSpots: HotspotDef<HouseFlags>[] = [
  {
    id: 'pendulum-later',
    view: 'clock',
    when: (s) => s.flags.ran,
    area: areaOf('clock', 'pendulum', 0),
    label: (s) => (s.variant === 'before' ? 'Dust sheet, and the pendulum under it' : 'Pendulum'),
    kind: 'look',
    click: (turn) => {
      const { variant, flags } = turn.state;
      if (variant === 'before')
        turn.vary('sheet', [
          'They have put a sheet over it to keep the lime out. It is going, under there. Nobody has wound it.',
          'I asked the builders about it once, by letter. They wrote back that it had been in the room when they came.',
        ]);
      else if (lost(turn.state))
        turn.say(
          'Still ticking. I hold on to the case until the floor keeps still. The hands will move now, and one of the marks is a flame, like a candle\u2019s. Let it go both ways.',
        );
      else if (variant === 'later')
        turn.vary('clock-later', [
          'The chains have gone. The weights are two green cones on the floor of the case. It is still ticking.',
          'It has nothing to go by, and it goes. It is the only thing here that does.',
        ]);
      else if (flags.braced === 3)
        turn.say('Ticking, a minute slow. I never thought that I should be glad of that minute.');
      else
        turn.say(
          'Going again. The hands move for me now. They stop at the marks as a boat stops at a landing.',
        );
    },
  },
  mark('before'),
  mark('now'),
  mark('later'),
];

function turnTo(turn: HouseTurn, time: Time): void {
  const { variant, flags } = turn.state;
  if (variant === time) {
    turn.say('The hand is on that mark already.');
    return;
  }
  if (flags.braced === 1 || flags.braced === 2) {
    turn.say('Not with the door half done. There is a board across it, and nothing behind the board.');
    return;
  }
  if (flags.chapter === 2) {
    if (!flags.bolted) {
      turn.say('Somebody is opening my back door, and I stand here looking at a clock. Downstairs first.');
      return;
    }
    turn.set({ wentAway: true });
  }
  if (flags.chapter === 3 && flags.confessed === 'no') {
    turn.say(
      flags.lid === 'dust'
        ? 'It knocks under my sister\u2019s chair, and I stand here looking at a clock. Downstairs first.'
        : 'Not while there is a trapdoor down there with nothing on it. Downstairs first.',
    );
    return;
  }
  if (flags.night === 'rung') {
    turn.say('Not before I have been down to her.');
    return;
  }
  turn.cue(`clock-to-${time}`);
  if (time === 'now') comeBack(turn, variant as Time);
  else if (time === 'before') goBefore(turn);
  else goLater(turn);
}

function goBefore(turn: HouseTurn): void {
  const first = !turn.state.flags.sawBefore;
  turn.set({ sawBefore: true });
  turn.go({ variant: 'before', view: 'room' });
  if (first)
    turn.tell(
      'Daylight. In the middle of the night, daylight. Lime, and sawn wood, and rooks somewhere.',
      'I know that smell. This is the summer the builders were in. That was eleven years ago, and their tea is still hot.',
      'I stand quite still, as if I might frighten it off. The garden door has not been hung yet.',
      'They have gone out to their dinner, and I have the room to myself.',
    );
  else turn.vary('arrive-before', ['Noon again. The same noon.']);
}

function goLater(turn: HouseTurn): void {
  if (turn.state.flags.chapter === 4) {
    goLaterFourth(turn);
    return;
  }
  turn.go({ variant: 'later', view: 'room' });
  if (turn.state.flags.braced === 3)
    turn.vary('arrive-held', [
      'The same dust, the same grey. But the door is in the wall. It is standing.',
      'Still standing.',
    ]);
  else
    turn.vary('arrive-later', ['The grey again. Nothing has changed here that I have not changed myself.']);
}

function comeBack(turn: HouseTurn, from: Time): void {
  if (turn.state.flags.chapter === 4) {
    comeHomeFourth(turn);
    return;
  }
  if (turn.state.flags.chapter === 3) {
    comeHomeThird(turn);
    return;
  }
  if (turn.state.flags.chapter > 1) {
    turn.go({ variant: 'now', view: 'room' });
    turn.vary('arrive-second', [
      'The ninth of November, and no later than when I left it. The blind is down.',
      'Tonight. The candles have not burnt down by a hair.',
    ]);
    return;
  }
  const first = from === 'before' && !turn.state.flags.returned;
  const firstHome = turn.state.flags.blind === 0;
  const old = turn.state.flags.pressure;
  turn.set({
    returned: turn.state.flags.returned || from === 'before',
    blind: Math.min(turn.state.flags.blind + 1, 3) as HouseFlags['blind'],
    ...(first && turn.state.flags.alarm === 'none' ? { alarm: 'due' as const } : {}),
  });
  const pressure = pressureFor(turn.state.flags);
  turn.set({ pressure });
  turn.go({ variant: 'now', view: 'room' });
  if (firstHome)
    turn.tell(
      'Candles. I hold my hand to the flame until it hurts, to be sure of it.',
      'A board creaks upstairs. My sister, turning over in her sleep.',
      'I stand and listen until I can trust my own breath.',
      'I look for the dust on my sleeves, and there is none. I could call it a dream. I should very much like to.',
    );
  if (pressure > old && pressure === 2) {
    turn.say('By my watch I have been gone for no time at all.');
    turn.cue('creak');
    turn.tell('The top bolt has bent since I last looked.');
  } else if (pressure > old && pressure === 3) {
    turn.say('Tonight, and no later than when I left it.');
    turn.cue('creak');
    turn.tell(
      'There is a gap down the edge of the garden door. Cold air comes through it, and stops, and comes again.',
    );
  } else if (firstHome)
    turn.tell(
      'By my watch I have been gone for no time at all.',
      'The door is leaning, but it is still in the wall. It has not got in yet.',
    );
  else turn.vary('arrive-now', ['Tonight. The candles have not burnt down by a hair.', 'Tonight, still.']);
}
