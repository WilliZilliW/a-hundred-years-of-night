import type { HotspotDef } from '../../engine/core/types';
import { areaOf as kitchenArea } from '../kitchen/layout';
import type { HouseFlags, HouseTurn, State } from '../state';
import { areaOf as studyArea } from '../study/layout';
import { areaOf } from './layout';
import { besieged, crept, grown, ready } from './state';

type Spot = HotspotDef<HouseFlags>;
type Night = HouseFlags['night'];

/** A spot of the night itself. Nothing in it moves before he does. */
const night = (spot: Omit<Spot, 'variants'>, ...when: Night[]): Spot => ({
  ...spot,
  variants: ['now'],
  when: (s) =>
    (when.length > 0 ? when.includes(s.flags.night) : besieged(s.flags)) && (spot.when?.(s) ?? true),
});

/** He sits down and waits for it. Whatever is not ready gives way, and then it is early evening again. */
export function waitForIt(turn: HouseTurn): void {
  const { flags } = turn.state;
  turn.cue('wind-drops');
  turn.tell('I sit down. The wind drops, all at once, as one puts down something heavy.');
  turn.cue('pushes');
  if (ready(flags)) {
    turn.set({ night: 'push' });
    turn.tell(
      'It pushes at the garden door. It rests, and makes a low sound, and pushes again.',
      'The boards hold. Above the boards there is only door, and the door is bending.',
    );
    return;
  }
  turn.tell('It pushes at the garden door. It rests, and makes a low sound, and pushes again.');
  if (!crept(flags)) {
    turn.cue('door-gives');
    turn.tell('It is not the boards that give. It is the door above them. There is a han');
    wake(turn, { doorSeen: true }, 'It went in at the top.');
  } else if (!grown(flags)) {
    turn.cue('stone-drops');
    turn.tell(
      'I go up and lean on the stone, and it goes, and there is a great quiet. I am on my way down when',
    );
    turn.cue('glass-breaks');
    turn.tell('That was glass. That was the empty bedroom. It has come up the wall, and I do not know h');
    wake(turn, { glassSeen: true }, 'It came in upstairs.');
  } else {
    turn.cue('stone-drops');
    turn.tell('The stone goes, and then the pipe, with the rose and all that was in it. It is quiet.');
    turn.cue('own-voice');
    turn.tell('Then somebody calls to my sister, from the yard. I know the voice. It is mine.');
    turn.cue('one-bolt-more');
    turn.tell('I shout down to her that I am up here. So does he. A bolt is drawn. And another. And th');
    wake(turn, { openSeen: true }, 'She opened it. Nobody broke anything.');
  }
}

/** The page breaks off there. Nothing that he has done is lost. */
function wake(turn: HouseTurn, seen: Partial<HouseFlags>, line: string): void {
  turn.cue('blackout');
  turn.set(seen);
  turn.go({ view: 'room' });
  turn.cue('wake');
  turn.tell(
    'I am in my chair, and the wind is still getting up. It has not come yet.',
    'Half a page of my diary is crossed out. I can read the last line of it.',
  );
  turn.say(`\u201c${line}\u201d`);
}

/** He comes down through the hatch. By then it is in the leaves. */
export function comeThroughHatch(turn: HouseTurn): void {
  turn.go({ view: 'bedroom' });
  if (turn.state.flags.night !== 'glass') return;
  turn.set({ night: 'climb' });
  turn.cue('leaves-move');
  turn.tell(
    'Two lights are coming up through the leaves. They come slowly, because of the thorns.',
    'They sit rather close together for candles.',
  );
}

function pushPipe(turn: HouseTurn): void {
  turn.say(
    'I put my arm out through the broken pane, and my shoulder after it, and set both hands to the pipe.',
  );
  turn.cue('pipe-falls');
  turn.set({ night: 'voice' });
  turn.tell(
    'It goes. All of it goes, the pipe and the rose and what is in the rose, out into the dark and down.',
  );
  turn.cue('own-voice');
  turn.say({ speaker: 'A voice in the yard', text: 'Hester. I have fallen. Open the door.' });
  turn.tell('It is a good likeness. I would have opened to it myself.');
}

function ring(turn: HouseTurn): void {
  turn.say('I take hold of the crank with both hands. Once. Twice. Three times.');
  turn.cue('bell-three');
  turn.tell('A long way down, a bell. And then nothing, for as long as one can hold one\u2019s breath.');
  turn.set({ night: 'rung' });
  turn.cue('two-heels');
  turn.tell(
    'A heel comes down on the kitchen floor, twice.',
    'The candle comes up. Out in the yard somebody says my sister\u2019s name once more, and does not finish it.',
  );
}

/** It is over, and he goes down to her. */
export function comeDownAfter(turn: HouseTurn): void {
  turn.set({ night: 'over' });
  turn.go({ view: 'kitchen' });
  // What he told her about the trapdoor decides how long she listened to it.
  if (turn.state.flags.confessed === 'told') {
    turn.tell('She is sitting with her back to the door. All three bolts are home.');
    turn.say(
      { speaker: 'Hester', text: 'Somebody out there has fallen.' },
      '\u201cI have not been out.\u201d',
      { speaker: 'Hester', text: 'No. You rang.' },
      {
        speaker: 'Hester',
        text: 'It laughs, you said. I thought of that. It is a great help to be told things.',
      },
    );
  } else {
    turn.tell('She is sitting with her back to the door. Two of the bolts are drawn.');
    turn.say(
      { speaker: 'Hester', text: 'You said that you had fallen.' },
      '\u201cI have not been out.\u201d',
      { speaker: 'Hester', text: 'No. You rang.' },
      'I shoot the two bolts home over her head. The middle one had stuck. It has stuck for eleven years, and I have been meaning to see to it.',
      { speaker: 'Hester', text: 'You will leave that bolt alone.' },
    );
  }
  turn.say('\u201cYour rose has gone,\u201d I say. \u201cIt went down with the pipe.\u201d', {
    speaker: 'Hester',
    text: 'It will come again from the root. They do. Go up and write, before you fall over.',
  });
}

export const nightSpots: Spot[] = [
  // The study
  night({
    id: 'night-garden-door',
    view: 'room',
    area: studyArea('room', ['gardenDoor', 'keyWall', 'sideWindow']),
    label: 'The garden door. It is bending at the top',
    kind: 'act',
    click: (turn) => {
      if (turn.state.flags.night === 'push') {
        turn.cue('pushes');
        turn.vary('night-door', [
          'The boards hold, and the props, and the stone. It has found that out as well. It is trying higher up.',
          'There is nothing that I can do from this side. It is standing on the step.',
        ]);
      } else turn.say('It stands. Nobody is leaning on it now. They are busy elsewhere.');
    },
  }),
  night({
    id: 'night-up',
    view: 'room',
    area: upper(),
    label: 'Up the stairs',
    kind: 'go',
    click: (turn) => turn.go({ view: 'bedroom' }),
  }),
  night({
    id: 'night-down',
    view: 'room',
    area: lower(),
    label: 'Down to the kitchen',
    kind: 'act',
    click: (turn) =>
      turn.vary('night-down', [
        'She has the back door, and I have the rest. That was the bargain.',
        'If I come down those steps now, she will have two of us to listen to.',
      ]),
  }),
  night({
    id: 'night-clock',
    view: 'room',
    area: studyArea('room', 'clock'),
    label: 'The clock',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Whatever I could do about tonight in other years, I have done. What is left has to be done in this one.',
      ),
  }),
  night({
    id: 'night-candles',
    view: 'room',
    area: studyArea('room', 'candleB'),
    label: 'Candles',
    kind: 'look',
    click: (turn) => turn.say('Two beads, and no draught. It is here, then.'),
  }),
  night({
    id: 'night-diary',
    view: 'room',
    area: studyArea('room', 'diary'),
    label: 'My diary',
    kind: 'look',
    click: (turn) => turn.cue('journal'),
  }),

  // The empty bedroom
  night({
    id: 'night-stairs',
    view: 'bedroom',
    area: areaOf('bedroom', 'stairDoor'),
    label: 'Stairs down',
    kind: 'go',
    click: (turn) => {
      const { night: hour } = turn.state.flags;
      if (hour === 'climb') turn.say('And have that at my back? No.');
      else if (hour === 'voice') {
        turn.cue('own-voice-far');
        turn.vary('shout', [
          [
            'I shout down the stairs that I am up here.',
            { speaker: 'A voice in the yard', text: 'I am up here!' },
            'It has me to the life. All that she can hear is two old men shouting.',
          ],
          'It can shout as well as I can. It can knock. I must do something that it cannot.',
        ]);
      } else turn.go({ view: 'room' });
    },
  }),
  night({
    id: 'night-rungs',
    view: 'bedroom',
    area: areaOf('bedroom', 'rungs'),
    label: 'Iron rungs, and the hatch to the roof',
    kind: 'go',
    click: (turn) => {
      const { night: hour } = turn.state.flags;
      if (hour === 'climb') turn.say('There is nothing more to be done on the roof. It is coming in here.');
      else if (hour === 'voice') turn.say('From up there I could see it. She does not need me to see it.');
      else turn.go({ view: 'roof' });
    },
  }),
  night({
    id: 'night-window',
    view: 'bedroom',
    area: areaOf('bedroom', 'window'),
    label: (s) =>
      s.flags.night === 'climb'
        ? 'The pipe, outside the window'
        : s.flags.night === 'voice'
          ? 'Window, and nothing in it'
          : 'Window, full of leaves',
    kind: 'act',
    click: (turn) => {
      const { night: hour } = turn.state.flags;
      if (hour === 'climb') pushPipe(turn);
      else if (hour === 'voice') {
        turn.cue('own-voice-far');
        turn.vary('yard', [
          'I look out. It is too dark to see who is standing there. He is standing where I would stand.',
          [{ speaker: 'A voice in the yard', text: 'Hester. It is cold.' }, 'It has even got my cough.'],
        ]);
      } else turn.say('The leaves are quite still. There has been wind in them all the evening.');
    },
  }),
  night({
    id: 'night-crank',
    view: 'bedroom',
    area: areaOf('bedroom', 'crank'),
    label: 'Bell crank',
    kind: 'act',
    click: (turn) => {
      if (turn.state.flags.night === 'voice') ring(turn);
      else turn.say('Not yet. If I ring before she has any doubt, I shall have used it up.');
    },
  }),
  night({
    id: 'night-grate',
    view: 'bedroom',
    area: areaOf('bedroom', 'grate'),
    label: 'My candle',
    kind: 'look',
    click: (turn) => turn.say('A bead of light. The wick is standing straight up in it.'),
  }),

  // The roof
  night({
    id: 'night-hatch',
    view: 'roof',
    area: areaOf('roof', 'hatch'),
    label: 'Hatch, and the rungs down',
    kind: 'back',
    click: comeThroughHatch,
  }),
  night(
    {
      id: 'night-stone',
      view: 'roof',
      area: areaOf('roof', ['doorStone', 'doorWord'], 0),
      label: 'The stone over the garden door',
      kind: 'act',
      click: (turn) => {
        turn.say(
          'I look over. There is something on the step, and it is paler than the step. I lean on the stone.',
        );
        turn.cue('stone-falls-far');
        turn.set({ night: 'glass' });
        turn.tell(
          'It goes as if it had only been waiting to be asked. Nothing, and nothing, and then the step.',
        );
        turn.cue('glass-breaks');
        turn.tell('Glass, under my feet. That is the empty bedroom.');
      },
    },
    'push',
  ),
  night(
    {
      id: 'night-gap',
      view: 'roof',
      area: areaOf('roof', ['doorStone', 'doorWord'], 0),
      label: 'Gap in the coping',
      kind: 'look',
      click: (turn) => turn.say('There is nobody on the step now. There is glass breaking, downstairs.'),
    },
    'glass',
  ),
  night({
    id: 'night-corner',
    view: 'roof',
    area: areaOf('roof', ['cornerStone', 'cornerWord'], 0),
    label: 'Coping stone at the corner',
    kind: 'look',
    click: (turn) => turn.say('Lime. And they are not at that corner.'),
  }),
  night({
    id: 'night-beyond',
    view: 'roof',
    area: areaOf('roof', 'beyond', 0),
    label: 'The gardens',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'The lawn is paler than it ought to be, and it is not keeping still. I look at it for as long as I can.',
      ),
  }),
];

/** The door to the stairs is one door, and there are two ways behind it. */
export function upper() {
  const { x, y, w, h } = studyArea('room', 'innerDoor');
  return { x, y, w, h: Math.round(h * 0.55) };
}
export function lower() {
  const { x, y, w, h } = studyArea('room', 'innerDoor');
  const top = Math.round(h * 0.55);
  return { x, y: y + top, w, h: h - top };
}

/** Where she sits from the moment she has understood. */
export const AT_THE_DOOR = kitchenArea('kitchen', 'backDoor');
export const quietly = ({ flags }: State): boolean => !besieged(flags);
