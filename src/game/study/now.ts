import type { HotspotDef } from '../../engine/core/types';
import { leaveThird, lookAtThird } from '../cellar/above';
import { comeDown } from '../kitchen/now';
import { heardVoice } from '../kitchen/state';
import { type HouseFlags, type HouseTurn, inChapter, presence, type State, since } from '../state';
import { areaOf } from './layout';

type Spot = HotspotDef<HouseFlags>;

const now = (spot: Omit<Spot, 'variants'>): Spot => ({ ...spot, variants: ['now'] });
const bent = (s: State) => s.flags.bent;
/** The evenings after. The door is braced, and what matters is downstairs. */
const dayAfter = since(2);
const third = inChapter(3);

const canWrite = ({ flags }: State) =>
  ({
    1: flags.braced === 3 && !flags.written,
    2: heardVoice(flags) && !flags.ninthWritten,
    3: flags.quiet && !flags.tenthWritten,
  })[flags.chapter];

const doorLines: Record<number, string[]> = {
  1: [
    'It gives under my hand and comes back. Nobody is pushing. It leans.',
    'I put my shoulder to it. It lets me, the way a big dog lets you. Then it leans again.',
  ],
  2: [
    'The top bolt has a bend in it now. It is as thick as my thumb.',
    'It leans. It has all night, and I have a door eleven years old.',
  ],
  3: [
    'There is a gap down the edge, as wide as a finger. The air in it is cold, and it comes in breaths.',
    'I hold my hand to the gap. In. Out. I take my hand away.',
  ],
  4: [
    'The middle bolt is drawing its screws. One turn. A rest. One turn.',
    'It wants something across it, and it wants it soon.',
  ],
  5: [
    'It stands. Boards, two props, and a stone I once told them to leave out.',
    'I lay my hand on the wood. Only wood.',
  ],
};

export const nowSpots: Spot[] = [
  // The room
  now({
    id: 'right-wall',
    view: 'room',
    area: areaOf('room', ['gardenDoor', 'keyWall', 'sideWindow']),
    label: 'The garden door',
    kind: 'go',
    click: (turn) => {
      turn.go({ view: 'door' });
      if (turn.state.flags.bent) return;
      turn.say('All three bolts are home. I saw to that at dusk, and again at ten.');
      turn.cue('bend');
      turn.set({ bent: true, pressure: 1 });
      turn.tell(
        'It is bending. Nothing strikes it, and there is no sound at all. It comes in towards me like a sail.',
      );
      turn.cue('clock-stops');
      turn.tell('And the clock has stopped.');
    },
    use: {
      planks: (turn) => {
        turn.go({ view: 'door' });
        brace(turn);
      },
    },
  }),
  now({
    id: 'cabinet',
    view: 'room',
    area: areaOf('room', 'cabinet'),
    label: 'Cabinet',
    kind: 'go',
    click: (turn) => turn.go({ view: 'cabinet' }),
    use: {
      key: (turn) => {
        turn.go({ view: 'cabinet' });
        unlock(turn);
      },
    },
  }),
  now({
    id: 'clock',
    view: 'room',
    area: areaOf('room', 'clock'),
    label: (s) => (s.flags.bent && !s.flags.ran ? 'The clock. It has stopped' : 'The clock'),
    kind: 'go',
    click: (turn) => turn.go({ view: 'clock' }),
  }),
  now({
    id: 'end-window',
    view: 'room',
    area: areaOf('room', 'endWindow'),
    label: (s) => (s.flags.blind > 0 ? 'The blind. It has crept up' : 'The blind'),
    kind: 'act',
    click: (turn) => {
      if (inChapter(2)(turn.state)) {
        turn.vary('blind-second', [
          'Down, and hooked. It has not crept up tonight. I wonder what it is waiting for.',
          'Still down. Last night it would not stay where I put it, and tonight there is nobody up here to notice.',
        ]);
        return;
      }
      if (turn.state.flags.blind === 0) {
        turn.vary('blind-down', [
          'Down, and hooked. I do that before I light anything.',
          'Down. The hook is on. I have looked at the hook twice.',
        ]);
        return;
      }
      turn.set({ blind: 0 });
      turn.cue('blind');
      if (third(turn.state)) {
        turn.vary('blind-third', [
          'It has crept up again, by a hand. I pull it down. It stayed down last night. I try to think what was different about last night.',
          'Up again. I pull it down, and look at the hook, and the hook looks at me.',
        ]);
        return;
      }
      turn.vary('blind-up', [
        'It is a hand higher than I left it. I pull it down and set the hook.',
        'Higher again. I pull it down. The hook was on. I would swear to the hook.',
        'I pull it down without looking at what is behind it.',
      ]);
    },
  }),
  now({
    id: 'to-kitchen',
    view: 'room',
    when: dayAfter,
    area: areaOf('room', 'innerDoor'),
    label: 'The old door, and the steps down to the kitchen',
    kind: 'go',
    click: comeDown,
  }),
  now({
    id: 'inner-door',
    view: 'room',
    when: inChapter(1),
    area: areaOf('room', 'innerDoor'),
    label: (s) =>
      s.flags.alarm === 'here' || s.flags.alarm === 'still' ? 'The handle is turning' : 'The old door',
    kind: 'act',
    click: innerDoor,
  }),
  now({
    id: 'inner-stop',
    view: 'room',
    area: areaOf('room', 'innerStop'),
    label: 'Stone behind the old door',
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.lid === 'held') {
        turn.vary('inner-stop-third', [
          'I look at it on all four sides. There is no mark on it. It is only a stone, and nobody has told it what night it is.',
          'Worn hollow, by people who held this door shut and never thought of the one below it.',
        ]);
        return;
      }
      turn.vary('inner-stop', [
        'A stone set in the floor behind the old door, a hand high. Its face is worn hollow. You do not wear a stone like that by opening a door.',
        'You wear it by holding one shut. Something has been stood against it, night after night, by people who are not here to ask.',
      ]);
    },
  }),
  now({
    id: 'hearth',
    view: 'room',
    area: areaOf('room', 'hearth'),
    label: 'Hearth',
    kind: 'look',
    click: (turn) => {
      if (dayAfter(turn.state))
        turn.vary('hearth-second', [
          'Somebody has made up the fire while I slept, and filled the basket. I had not heard a thing.',
          'Birch, split small. She carries it up herself, and says that the exercise is good for her.',
        ]);
      else if (!turn.state.flags.bent) turn.say('Embers, and an empty log basket. I meant to fetch more.');
      else if (turn.state.flags.braced === 3) turn.say('It has caught again by itself. I will not ask how.');
      else
        turn.vary('hearth', [
          'There is timber in the cellar. The cellar is two floors and two locks away, and the door is already moving.',
          'The basket is empty and the poker is as long as my arm. The door is longer.',
        ]);
    },
  }),
  now({
    id: 'mirror',
    view: 'room',
    area: areaOf('room', 'mirror'),
    label: 'Pier-glass',
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.returned)
        turn.vary('mirror-late', [
          'I look for the door in it first, and for myself second.',
          'We are both still here, the old man in the glass and I. He looks as if he knows how it ends.',
        ]);
      else turn.say('Old glass. It makes the room deeper than it is, and me thinner.');
    },
  }),
  now({
    id: 'rug',
    view: 'room',
    area: areaOf('room', 'rug'),
    label: 'The dog\u2019s rug',
    kind: 'look',
    click: (turn) => {
      const { flags } = turn.state;
      if (dayAfter(turn.state))
        turn.say('Cold. Argus went down ahead of me. He has been keeping to her side of the house.');
      else if (flags.cabinetOpen) turn.say('I put my hand in the hollow. It is warm.');
      else if (flags.returned)
        turn.say(
          'There is a hollow in it, as if something had just got up. The dog has been upstairs since supper.',
        );
      else
        turn.say(
          'He is upstairs with my sister tonight. He went without being asked. He has more sense than I have.',
        );
    },
  }),
  now({
    id: 'shelf',
    view: 'room',
    area: areaOf('room', 'shelf'),
    label: 'Bookshelf',
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.bent && turn.state.flags.braced < 3)
        turn.vary('shelf-bent', [
          'I could have the boards out of it. Inch pine. They would fold.',
          'Books are heavier than the shelf that holds them. Neither is heavier than what is outside.',
        ]);
      else turn.say('Histories, mostly. I have stopped reading the last chapters.');
    },
  }),
  now({
    id: 'armchair',
    view: 'room',
    area: areaOf('room', 'armchair'),
    label: 'Armchair',
    kind: 'act',
    click: (turn) => {
      const { flags } = turn.state;
      if (third(turn.state)) {
        turn.vary('armchair-third', [
          'I have slept in it for two days. My neck and I are no longer on speaking terms.',
          ...(turn.state.flags.confessed === 'no'
            ? []
            : [
                'I sit in it with my eyes open, she says, and it knocks. I had thought that I was somewhere else at the time.',
              ]),
        ]);
      } else if (dayAfter(turn.state)) {
        turn.say('I have slept in it since morning. My neck has a good deal to say about that.');
      } else if (!flags.bent) {
        turn.say('My chair. It has the shape of me by now, and I of it.');
      } else if (flags.braced === 3) {
        turn.say('I could sit down. I believe I will, when I have written this out.');
      } else {
        turn.cue('chair-slides');
        turn.set({ floorMet: true });
        turn.vary('chair', [
          'I drive the chair up against the door. It comes straight back to me across the flags. They are worn as smooth as soap, and there is nothing for it to catch on.',
          'The chair slides again. It is not the chair. It is the floor. There is nothing there to hold anything.',
        ]);
      }
    },
  }),
  now({
    id: 'table',
    view: 'room',
    area: areaOf('room', 'table'),
    label: 'Table',
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.bent && turn.state.flags.braced < 3)
        turn.say(
          'Oak. It took four men to bring it in. There is one of me, and I would want it on the other side of the room.',
        );
      else turn.say('Oak. Four men brought it in, and one of them never came back for his money.');
    },
  }),
  now({
    id: 'candles',
    view: 'room',
    area: areaOf('room', 'candleB'),
    label: 'Candles',
    kind: 'look',
    click: (turn) => {
      if (dayAfter(turn.state))
        turn.say(
          'New ones. I did not put them in, and I did not light them. She has been in here while I slept.',
        );
      else if (presence(turn.state))
        turn.say(
          'They have sunk to two beads. There is no draught. It is as if something else were using up the air.',
        );
      else if (turn.state.flags.alarm === 'opened')
        turn.say(
          'Tall and steady. They stood just so when my sister came. They are better judges than I am.',
        );
      else if (turn.state.flags.ran)
        turn.say('Burning straight up. I watch them now more than I watch the door.');
      else turn.say('New tonight. Last night I put in two new ones as well.');
    },
  }),
  now({
    id: 'diary',
    view: 'room',
    area: areaOf('room', 'diary'),
    label: (s) => (canWrite(s) ? 'Write the page' : 'My diary'),
    kind: 'look',
    click: (turn) => turn.cue('journal'),
  }),

  // By the door
  now({
    id: 'door-floor',
    view: 'door',
    area: areaOf('door', 'doorFloor', 0),
    label: (s) => (s.flags.stop === 'set' ? 'Stone in the floor' : 'Floor'),
    kind: 'look',
    click: (turn) => {
      if (lookAtThird(turn)) return;
      const { flags } = turn.state;
      if (flags.stop === 'set')
        turn.vary('stop-now', [
          `I set that stone ${third(turn.state) ? 'the other night' : dayAfter(turn.state) ? 'last night' : 'an hour ago'}. I have also been stubbing my foot on it for eleven years. Both are true.`,
          'It is worn already, on the side towards the door. I do not look into that too closely.',
        ]);
      else if (flags.floorMet)
        turn.say(
          'Smooth flags. Behind the old door there is a stone to stand things against. There is none here.',
        );
      else turn.say('Flags, worn smooth by a good deal more than eleven years of feet.');
    },
    use: {
      stop: (turn) =>
        turn.say(
          'The mortar here has been dry for eleven years. This stone needed to go in while it was wet.',
        ),
      chisel: leaveThird,
      planks: brace,
    },
  }),
  now({
    id: 'garden-door',
    view: 'door',
    area: areaOf('door', 'gardenDoor', 0),
    label: 'The garden door',
    kind: 'act',
    click: (turn) => {
      const { pressure } = turn.state.flags;
      if (pressure > 0 && pressure < 5) turn.cue('door-leans');
      turn.vary(`door-${pressure}`, doorLines[pressure] ?? []);
    },
    use: { planks: brace },
  }),
  now({
    id: 'bolts',
    view: 'door',
    when: (s) => s.flags.braced === 0,
    area: areaOf('door', 'bolts', 0),
    label: 'Bolts',
    kind: 'act',
    click: (turn) => {
      const { bolts } = turn.state.flags;
      if (bolts === 0) {
        turn.set({ bolts: 1 });
        turn.say('Three bolts, top, middle and foot. They are all that is between us. I leave them alone.');
      } else if (bolts === 1) {
        turn.set({ bolts: 2 });
        turn.say('My hand is on the top bolt. I do not remember putting it there. I take it away.');
      } else {
        turn.cue('bolts-drawn');
        turn.say('Top. Middle. Foot. The door swings in, and there is nobody on the lawn. There is noth');
        turn.cue('blackout');
        turn.set({ bolts: 0 });
        turn.go({ view: 'room' });
        turn.cue('wake');
        turn.tell(
          'I am in my chair. The candles are an inch shorter.',
          'All three bolts are shut. I did not shut them.',
        );
      }
    },
    use: { planks: brace },
  }),
  now({
    id: 'key-wall',
    view: 'door',
    area: areaOf('door', 'keyWall', 0),
    label: (s) => (s.flags.keyStone === 'empty' ? 'Crack in the plaster' : 'Wall'),
    kind: 'look',
    click: (turn) => {
      const { flags } = turn.state;
      if (flags.keyStone === 'empty')
        turn.say(
          `A crack in the plaster, about the size of one stone. I have looked at it every evening for eleven years, since ${third(turn.state) ? 'the day before yesterday' : dayAfter(turn.state) ? 'yesterday' : 'this afternoon'}.`,
        );
      else if (flags.ran && !flags.cabinetOpen)
        turn.vary('key-wall', [
          'It is in there, a hand\u2019s depth behind the plaster. But this wall holds the door frame. I would be digging the door out for them.',
          'Not from this side, and not tonight. There was a time when this wall was only half a wall.',
        ]);
      else
        turn.say('Plaster, over the last wall the builders put up. It has always sounded a little hollow.');
    },
  }),
  now({
    id: 'side-window',
    view: 'door',
    area: areaOf('door', 'sideWindow', 0),
    label: 'Small window',
    kind: 'look',
    click: (turn) => {
      const { flags } = turn.state;
      if (flags.braced === 3)
        turn.vary('window-after', [
          'Bars, and one pane gone. The glass is on the floor, on my side.',
          'I hold a candle up to it. One light looks back. That is how many there should be.',
        ]);
      else if (presence(turn.state) && flags.planks !== 'inside')
        turn.say('The candles have sunk almost to nothing. The two lights in the glass have not.');
      else
        turn.vary('window', [
          'My two candles, looking back at me out of the dark glass.',
          'Two small lights. They sit rather close together for candles. It is old glass, and does that.',
        ]);
    },
  }),
  now({
    id: 'first-prop',
    view: 'door',
    when: (s) => s.flags.braced === 1,
    area: areaOf('door', 'spareProps', 0),
    label: 'First prop',
    kind: 'act',
    click: prop,
  }),
  now({
    id: 'second-prop',
    view: 'door',
    when: (s) => s.flags.braced === 2,
    area: areaOf('door', 'spareProps', 0),
    label: 'Second prop',
    kind: 'act',
    click: prop,
  }),

  // The cabinet
  now({
    id: 'cabinet-door',
    view: 'cabinet',
    when: (s) => !s.flags.cabinetOpen,
    area: areaOf('cabinet', 'cabinet', 0),
    label: 'Cabinet door',
    kind: 'act',
    click: (turn) => {
      const first = !turn.state.flags.cabinetMet;
      turn.set({ cabinetMet: true });
      turn.cue('locked');
      if (first)
        turn.say(
          'Locked, as it has been since the day the builders left. They gave me the cabinet and no key, and by the time I wrote to them there was no firm to write to. I have never seen the inside.',
        );
      else
        turn.vary('cabinet', [
          'I ordered it so that nobody could force it. I was pleased about that at the time.',
          'Locked. Whatever they left in there, it is heavy. The floor has sunk a little under it.',
        ]);
    },
    use: { key: unlock },
  }),
  now({
    id: 'planks',
    view: 'cabinet',
    when: (s) => s.flags.cabinetOpen && s.flags.planks === 'inside',
    area: areaOf('cabinet', 'cabinet', 0),
    label: 'Boards and props',
    kind: 'take',
    click: (turn) => {
      turn.set({ planks: 'carried' });
      turn.give('planks');
      turn.cue('take-planks');
      turn.say('Three boards and two props, shod with iron. I get my arms round them.');
      turn.tell('Behind me the candles go down.');
    },
  }),
  now({
    id: 'empty-cabinet',
    view: 'cabinet',
    when: (s) => s.flags.planks !== 'inside',
    area: areaOf('cabinet', 'cabinet', 0),
    label: 'Empty cabinet',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Empty. On the back wall, in chalk, as fresh as if it were still noon: PROPS IN HERE WHEN DONE.',
      ),
  }),

  // The clock
  now({
    id: 'case-now',
    view: 'clock',
    when: (s) => !s.flags.bent,
    area: areaOf('clock', 'pendulum', 0),
    label: 'Pendulum',
    kind: 'look',
    click: (turn) => turn.say('Going, and I leave it so. It loses a minute a day. Always the same minute.'),
  }),
  now({
    id: 'hands-now',
    view: 'clock',
    when: (s) => !s.flags.ran,
    area: areaOf('clock', 'dial', 0),
    label: 'Hands',
    kind: 'act',
    click: (turn) => {
      if (bent(turn.state))
        turn.say(
          'Stopped at ten past two, when the door moved. The hands are stiff. They will not be told. The weights are up, though. It only wants starting.',
        );
      else
        turn.say(
          'Ten past two. There are three marks on the dial that have nothing to do with hours. It was in the house before me, and I have never got an answer about them.',
        );
    },
  }),
  now({
    id: 'pendulum',
    view: 'clock',
    when: (s) => s.flags.bent && !s.flags.ran,
    area: areaOf('clock', 'pendulum', 0),
    label: 'Pendulum. It hangs still',
    kind: 'act',
    click: (turn) => {
      turn.say('I give it a push, as you would a child on a swing.');
      turn.go({ view: 'room' });
      turn.cue('clock-runs');
      turn.set({ ran: true });
      turn.go({ variant: 'later' });
      turn.cue('reel');
      // He does not understand what he sees. That comes later, when the player has looked closer.
      turn.tell(
        'No.',
        'The candles were lit. My hand was on the pendulum. That was a moment ago. What is this?',
        'It cannot be my room. But that is my table, and that is my chair.',
        'I am asleep, then, or I have a fever. I bite my hand to wake myself. It hurts, and I am still standing here.',
        'I shout for my sister. She was asleep upstairs. I shout until I have no breath left.',
      );
      turn.cue('no-answer');
      turn.cue('stone-falls');
      turn.tell(
        'I cry out. It is only a stone, out of the wall, over by the garden door.',
        'The door is not in the wall either. It is lying on the floor. Who has done this? When?',
      );
    },
  }),
];

function innerDoor(turn: HouseTurn): void {
  const { alarm } = turn.state.flags;
  if (alarm === 'opened') {
    turn.say('Shut, and the plate is where I left it. I will eat when this is done.');
    return;
  }
  if (alarm === 'none' || alarm === 'due') {
    turn.vary('inner-door', [
      'The passage and the stairs, and my sister asleep at the top of them. I will not be the one to wake her.',
      'This door is as old as the house, and it has never moved an inch that I did not ask it to.',
    ]);
    return;
  }
  const waiting = alarm !== 'gone';
  turn.set({ alarm: 'opened' });
  turn.cue('inner-door-opens');
  turn.say(
    waiting
      ? 'I pull it open before I can think better of it. Nobody. A skirt going round the turn of the stairs.'
      : 'I open it a hand\u2019s width. The passage is empty.',
    'There is a plate on the floor with a cloth over it. She has brought me my supper, and not dared to knock.',
  );
}

function unlock(turn: HouseTurn): void {
  turn.set({ cabinetMet: true, cabinetOpen: true, pressure: 4 });
  turn.drop('key');
  turn.cue('unlock');
  turn.say(
    'It turns as if it had been oiled yesterday.',
    'Boards. And two props, shod with iron at both ends. On the back wall, in chalk: PROPS IN HERE WHEN DONE.',
  );
  turn.cue('creak');
  turn.tell('Behind me a screw drops on the flags and rolls. The middle bolt.');
}

function brace(turn: HouseTurn): void {
  if (turn.state.flags.stop !== 'set') {
    turn.set({ floorMet: true });
    turn.cue('props-skid');
    turn.vary('skid', [
      'I set a prop against the door, and its iron foot skates away from me over the flags. It wants something to stand against, and this floor is as smooth as a plate.',
      'The prop skids again. There is nothing in this floor to hold it. The builders could have put something here, if anybody had let them.',
    ]);
    return;
  }
  turn.drop('planks');
  turn.set({ planks: 'up', braced: 1 });
  turn.cue('boards');
  turn.say('Three boards across, jammed in behind the bolts. Now the props.');
}

function prop(turn: HouseTurn): void {
  if (turn.state.flags.braced === 1) {
    turn.set({ braced: 2 });
    turn.cue('prop');
    turn.say('The first one goes in. Head to the board, iron foot to the stone. It bites.');
    return;
  }
  turn.cue('prop');
  turn.set({ braced: 3, pressure: 5 });
  turn.cue('scare');
  turn.tell('The second prop was already in. My hands had done it without me.');
  turn.cue('long-push');
  turn.tell('It pushes. Not hard. Long, as you would lean on a gate and look at a field.', 'It holds.');
  turn.cue('leaves');
  turn.tell(
    'Something goes away over the lawn. It does not hurry.',
    'I should write this down while I still believe it.',
  );
}
