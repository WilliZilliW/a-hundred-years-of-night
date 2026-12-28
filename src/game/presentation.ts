import type { Presentation } from '../engine/play';
import { createCues } from './cues';
import { journal } from './journal';
import { movingIn as movingInKitchen } from './kitchen/moving';
import * as kitchen from './kitchen/sight';
import { LightUniforms, oilLook } from './looks';
import { Mood } from './mood';
import { RoomArt } from './room-art';
import { loops, sounds } from './sounds';
import { type HouseFlags, roomOf } from './state';
import { movingIn as movingInStudy } from './study/moving';
import * as study from './study/sight';
import { lost } from './study/state';

const icon = (room: string, id: string) => `${import.meta.env.BASE_URL}art/${room}/icons/${id}.webp`;

const rooms = {
  study: new RoomArt<study.Sight>('study', study.partsOf),
  kitchen: new RoomArt<kitchen.Sight>('kitchen', kitchen.partsOf),
};
const mood = new Mood();
const light = new LightUniforms(mood, (state) =>
  roomOf(state.view) === 'kitchen'
    ? movingInKitchen(state)
    : movingInStudy(state, (view, time) => rooms.study.swing(view, time)),
);

export const presentation: Presentation<HouseFlags> = {
  title: 'A Hundred Years of Night',
  tagline: 'A diary, a house, and one long night. The first two chapters.',
  warnings: [
    'This is a horror game. It has dread, darkness, sudden sounds and one sudden sight. There are no bright flashes.',
    'If you would rather not be startled, turn on \u201cGentler scares\u201d. You lose nothing of the story.',
  ],
  startLabel: 'Open the diary',
  continueLabel: 'Go on reading',
  arts: [
    {
      look: oilLook(light),
      load: (state, progress) => rooms[roomOf(state.view)].load(progress),
      ahead: () => rooms.study.load().then(() => rooms.kitchen.load()),
      paint: (state, changes) =>
        roomOf(state.view) === 'kitchen'
          ? rooms.kitchen.paint({ ...kitchen.sightOf(state), ...(changes as Partial<kitchen.Sight>) })
          : rooms.study.paint({ ...study.sightOf(state), ...(changes as Partial<study.Sight>) }),
    },
  ],
  icons: {
    key: icon('study', 'key'),
    stop: icon('study', 'stop'),
    planks: icon('study', 'planks'),
    lead: icon('kitchen', 'lead'),
    ladle: icon('kitchen', 'ladle'),
    hot: icon('kitchen', 'hot'),
    pencil: icon('kitchen', 'pencil'),
  },
  sounds,
  loops,
  cues: createCues(mood),
  follow: (state) => light.follow(state),
  // The first sight of the empty house comes slowly out of the dark.
  arrival: (from, to) => (from.variant === 'now' && lost(to) ? 2600 : undefined),
  journal,
  journalTitle: 'Diary',
  hintsTitle: 'In the margin',
  hintsIntro: 'Somebody has been writing here. The hand is not his. Ask, and there is a little more of it.',
};
