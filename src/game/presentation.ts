import { loadSettings } from '../engine/core/settings';
import type { Presentation } from '../engine/play';
import type { Picture } from '../engine/view/picture';
import { movingIn as movingInCellar } from './cellar/moving';
import * as cellar from './cellar/sight';
import { createCues } from './cues';
import { movingIn as movingInHousehold } from './household/moving';
import * as household from './household/sight';
import { journal } from './journal';
import { movingIn as movingInKitchen } from './kitchen/moving';
import * as kitchen from './kitchen/sight';
import { LightUniforms, type Moving, oilLook } from './looks';
import { Mood } from './mood';
import { movingIn as movingInRavine } from './ravine/moving';
import * as ravine from './ravine/sight';
import { CELLAR_LIGHTS, RAVINE_LIGHTS, RoomArt, RUN_LIGHTS, SHORE_LIGHTS, UPSTAIRS_LIGHTS } from './room-art';
import { house } from './rules';
import * as run from './run/sight';
import { movingIn as movingInShore } from './shore/moving';
import * as shore from './shore/sight';
import { loops, sounds } from './sounds';
import { type HouseFlags, type RoomId, roomOf, type State } from './state';
import { movingIn as movingInStudy } from './study/moving';
import * as study from './study/sight';
import { lost } from './study/state';
import { movingIn as movingInUpstairs } from './upstairs/moving';
import * as upstairs from './upstairs/sight';

const icon = (room: string, id: string) => `${import.meta.env.BASE_URL}art/${room}/icons/${id}.webp`;

const rooms = {
  study: new RoomArt<study.Sight>('study', study.partsOf),
  kitchen: new RoomArt<kitchen.Sight>('kitchen', kitchen.partsOf),
  cellar: new RoomArt<cellar.Sight>('cellar', cellar.partsOf, CELLAR_LIGHTS),
  upstairs: new RoomArt<upstairs.Sight>('upstairs', upstairs.partsOf, UPSTAIRS_LIGHTS),
  ravine: new RoomArt<ravine.Sight>('ravine', ravine.partsOf, RAVINE_LIGHTS),
  household: new RoomArt<household.Sight>('household', household.partsOf),
  shore: new RoomArt<shore.Sight>('shore', shore.partsOf, SHORE_LIGHTS),
  run: new RoomArt<run.Sight>('run', run.partsOf, RUN_LIGHTS),
};
const moving: Record<RoomId, (state: State) => Moving> = {
  study: (state) => movingInStudy(state, (view, time) => rooms.study.swing(view, time)),
  kitchen: movingInKitchen,
  cellar: movingInCellar,
  upstairs: movingInUpstairs,
  ravine: movingInRavine,
  household: movingInHousehold,
  shore: (state) => movingInShore(state, (view, time) => rooms.shore.swing(view, time)),
  // The sun goes round by itself, and everything else holds still for it.
  run: () => ({}),
};
type Changes = Record<string, string | number> | undefined;
const paint: Record<RoomId, (state: State, changes: Changes) => Picture> = {
  study: (state, changes) =>
    rooms.study.paint({ ...study.sightOf(state), ...(changes as Partial<study.Sight>) }),
  kitchen: (state, changes) =>
    rooms.kitchen.paint({ ...kitchen.sightOf(state), ...(changes as Partial<kitchen.Sight>) }),
  cellar: (state, changes) =>
    rooms.cellar.paint({ ...cellar.sightOf(state), ...(changes as Partial<cellar.Sight>) }),
  upstairs: (state, changes) =>
    rooms.upstairs.paint({ ...upstairs.sightOf(state), ...(changes as Partial<upstairs.Sight>) }),
  ravine: (state, changes) =>
    rooms.ravine.paint({ ...ravine.sightOf(state), ...(changes as Partial<ravine.Sight>) }),
  household: (state, changes) =>
    rooms.household.paint({ ...household.sightOf(state), ...(changes as Partial<household.Sight>) }),
  shore: (state, changes) =>
    rooms.shore.paint({ ...shore.sightOf(state), ...(changes as Partial<shore.Sight>) }),
  // Here a cue says what year it is to be, and the picture follows from that.
  run: (state, changes) =>
    rooms.run.paint(
      run.sightOf({ ...state, flags: { ...state.flags, ...(changes as Partial<HouseFlags>) } }),
    ),
};
/** The first morning, and the last one. */
const slowly = (from: State, to: State): boolean =>
  roomOf(to.view) === 'run' &&
  (roomOf(from.view) !== 'run' || (to.flags.run === 'held' && from.flags.run === 'runs'));
/** He wakes, and it takes him a while to see where. */
const wakes = (from: State, to: State): boolean => roomOf(from.view) === 'run' && to.view === 'room';

const mood = new Mood();
const light = new LightUniforms(mood, (state) => moving[roomOf(state.view)](state));

export const presentation: Presentation<HouseFlags> = {
  title: 'A Hundred Years of Night',
  tagline: 'A diary, a house, and one long night. The first eight chapters.',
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
      ahead: async () => {
        for (const room of Object.values(rooms)) await room.load();
      },
      paint: (state, changes) => paint[roomOf(state.view)](state, changes),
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
    chisel: icon('kitchen', 'chisel'),
    lump: icon('upstairs', 'lump'),
    rose: icon('upstairs', 'rose'),
    bell: icon('upstairs', 'bell'),
    rope: icon('ravine', 'rope'),
    candles: icon('ravine', 'candles'),
    candle: icon('ravine', 'candle'),
    'rope-end': icon('ravine', 'rope-end'),
    ewer: icon('household', 'ewer'),
    fat: icon('household', 'fat'),
    novel: icon('shore', 'novel'),
    hairpin: icon('shore', 'hairpin'),
    leaf: icon('shore', 'leaf'),
    scissors: icon('run', 'scissors'),
    'bell-wire': icon('run', 'wire'),
    'dog-ring': icon('run', 'dogring'),
    weight: icon('run', 'weight'),
  },
  sounds,
  loops,
  cues: createCues(mood),
  follow: (state) => light.follow(state, loadSettings(house.id, window.localStorage).soft),
  // The first sight of the empty house comes slowly out of the dark.
  arrival: (from, to) =>
    from.variant === 'now' && lost(to) ? 2600 : slowly(from, to) || wakes(from, to) ? 1800 : undefined,
  journal,
  journalTitle: 'Diary',
  hintsTitle: 'In the margin',
  hintsIntro: 'Somebody has been writing here. The hand is not his. Ask, and there is a little more of it.',
};
