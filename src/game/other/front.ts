import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags } from '../state';
import { frontArea } from './layout';
import { perhapsOpen } from './night';

type Spot = HotspotDef<HouseFlags>;
type Here = Omit<Spot, 'view'>;

/** From far to near, like everywhere. */
const before: Here[] = [
  {
    id: 'ring',
    area: { x: 1400, y: 90, w: 500, h: 250 },
    label: 'A ring of red fire',
    kind: 'look',
    click: (turn) =>
      turn.vary('ring', [
        'There is no sun here. There is a ring of fire, as wide as a county, and it burns without a sound and does not warm anything. In the middle of it there is nothing at all.',
        'I hold up my hand, to put the ring on my finger, as one does with the moon. I can see the ring. I can not see the hand.',
      ]),
  },
  {
    id: 'beast',
    area: { x: 1500, y: 420, w: 400, h: 330 },
    label: 'Something that sits among the mountains',
    kind: 'look',
    click: (turn) =>
      turn.vary('beast', [
        'It sits there with its hands on its knees. It has the head of a beast, and it holds it low, like somebody who reads. It is as high as a mountain, and I can not see that it breathes.',
        'It has not moved. I do not think that it has ever had to.',
        'It looks at the house. They all do. There are seats all the way round.',
      ]),
  },
  {
    id: 'arms',
    area: { x: 16, y: 380, w: 200, h: 370 },
    label: 'Something with a great many arms',
    kind: 'look',
    click: (turn) =>
      turn.vary('arms', [
        'I count the arms, and get as far as I want to.',
        'It may have been made by somebody. I should not like to have been the one who sat for it.',
      ]),
  },
  {
    id: 'plain',
    area: { x: 1480, y: 850, w: 420, h: 110 },
    label: 'The plain',
    kind: 'look',
    click: (turn) =>
      turn.vary('plain', [
        'It goes as far as the mountains, and it is as flat as a table that has been cleared. There is not one track on it. There is not one of mine.',
        'I can not go back over it. I do not know how I came.',
      ]),
  },
  {
    id: 'turrets',
    area: { x: 640, y: 16, w: 460, h: 190 },
    label: 'Turrets like flames',
    kind: 'look',
    click: (turn) =>
      turn.vary('turrets', [
        'Like flames that somebody has told to stand still. I have often asked myself where he had them from, the man who built my house. I think that he had been here.',
        'There is a gap in the parapet, over the garden door. I made that.',
      ]),
  },
  {
    id: 'empty-window',
    area: frontArea([2.35, 3.95, 5.35, 7.1]),
    label: 'The window of the empty bedroom',
    kind: 'look',
    click: (turn) =>
      turn.vary('empty-window', [
        'It is torn out, and the bars are bent. I did that with my shoulder, in a night in November, and I was pleased with it. Here it is as well, down to the last splinter.',
        'I do not want to go up there. And I have no weight to climb with.',
      ]),
  },
  {
    id: 'her-window',
    area: frontArea([-1.95, -0.85, 5.45, 6.95]),
    label: 'A window with a light in it',
    kind: 'look',
    click: (turn) =>
      turn.vary('her-window', [
        'Everything here is green, or else it is red. That one window is yellow. It is Hester\u2019s.',
        'She has a fire. I do not know how she does it. I look at it for a while, and it is the first thing for a long time that is any warmer than I am.',
      ]),
  },
  {
    id: 'pipe-end',
    area: frontArea([4.1, 4.8, 7.2, 8.3]),
    label: 'The end of a pipe',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It used to go all the way down, past the window, and something had climbed up it. I put my shoulder to it, and it came away with all that was hanging on it. This is what is left.',
      ),
  },
  {
    id: 'garden-door-there',
    area: frontArea([2.55, 3.85, 1.25, 2.95]),
    label: 'The garden door',
    kind: 'act',
    click: (turn) => {
      if (turn.state.flags.knockedThere) {
        turn.say('I do not knock again. He is frightened enough.');
        return;
      }
      turn.set({ knockedThere: true });
      turn.say(
        'It hangs a little out of its hinges, at the top. That is how they left it. I have no shoulder to push with. I have knuckles, it seems.',
      );
      turn.cue('knocks-there');
      turn.tell('I knock, three times. Inside, something falls down, and rolls.');
      turn.say(
        'It does not open. Somebody has put boards across it, and two props, and there is a stone in the floor to hold them. It is very good work.',
        'I know that knock. I have only never heard it from this side.',
      );
      perhapsOpen(turn);
    },
  },
  {
    id: 'fallen-stone-there',
    area: frontArea([2.3, 4.2, 0.0, 1.05], 0),
    label: 'A long stone, across the step',
    kind: 'look',
    click: (turn) =>
      turn.vary('fallen-stone-there', [
        'It is the coping stone from the roof. I had it in my arms. It lies here as it lies at home, across the step, only that it is larger. Everything is larger here.',
        'There is something under it. I knew that there would be, and I do not look.',
        'It is my own work, and it lies well. I leave it alone.',
      ]),
  },
  {
    id: 'slit-there',
    area: frontArea([5.0, 5.55, 1.95, 2.7], 14),
    label: 'The small window',
    kind: 'look',
    click: (turn) => {
      if (turn.state.flags.lookedIn) {
        turn.say('No. He has seen me once, and it did him no good.');
        return;
      }
      turn.set({ lookedIn: true });
      turn.say('I put my face to the bars.');
      turn.cue('he-looks-up');
      turn.tell(
        'A man, by two candles. He lifts his head. He looks straight at me, and loses all his colour.',
      );
      turn.say(
        'I have written about that. I never knew that one could see it from out here.',
        'I wanted to call out to him that it is only I.',
      );
      perhapsOpen(turn);
    },
  },
  {
    id: 'rose-there',
    area: frontArea([4.35, 5.25, 0.0, 1.0], 0),
    label: 'The stump of a rose',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It has been torn off as high as my knee. Down at the ground there is one leaf on it, and the leaf is not stone. I do not touch it.',
      ),
  },
  {
    id: 'great-entrance',
    area: frontArea([-4.5, -2.1, 0.95, 4.35]),
    label: 'The great entrance',
    kind: 'act',
    click: (turn) =>
      turn.vary('great-entrance', [
        'It has never been opened. Not in all the years that I have had it, and nobody in the village could tell me that it ever had been. We go in by the back.',
        'It is shut. That is what it has always been good at. There are two other ways of looking into this house, and I know them both.',
        'I lay my ear to it. It is like laying it to a hill.',
      ]),
  },
];

export const frontSpots: Spot[] = before.map((spot) => ({
  ...spot,
  view: 'gfront',
  when: (s) => s.flags.other === 'front' && (spot.when?.(s) ?? true),
}));
