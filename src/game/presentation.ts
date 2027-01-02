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
import { movingIn as movingInLast } from './last/moving';
import * as last from './last/sight';
import { LightUniforms, type Moving, oilLook } from './looks';
import { Mood } from './mood';
import type { Vision } from './other/cues';
import { movingIn as movingInOther } from './other/moving';
import * as other from './other/sight';
import { movingIn as movingInRavine } from './ravine/moving';
import * as ravine from './ravine/sight';
import {
  CELLAR_LIGHTS,
  LAST_LIGHTS,
  OTHER_LIGHTS,
  RAVINE_LIGHTS,
  RoomArt,
  RUN_LIGHTS,
  SHORE_LIGHTS,
  STEPS_LIGHTS,
  UPSTAIRS_LIGHTS,
} from './room-art';
import { house } from './rules';
import * as run from './run/sight';
import { movingIn as movingInShore } from './shore/moving';
import * as shore from './shore/sight';
import { loops, sounds } from './sounds';
import { type HouseFlags, inRuin, type RoomId, roomOf, type State } from './state';
import { movingIn as movingInSteps } from './steps/moving';
import * as steps from './steps/sight';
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
  other: new RoomArt<other.Sight>('other', other.partsOf, OTHER_LIGHTS),
  steps: new RoomArt<steps.Sight>('steps', steps.partsOf, STEPS_LIGHTS),
  last: new RoomArt<last.Sight>('last', last.partsOf, LAST_LIGHTS),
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
  other: (state) => movingInOther(state, (view, time) => rooms.other.swing(view, time)),
  // At her table there are the two candles, as in the third of her nights.
  steps: (state) =>
    state.view === 'wool'
      ? movingInHousehold(atHerTable(state))
      : movingInSteps(state, (view, time) => rooms.steps.swing(view, time)),
  last: (state) => movingInLast(state, (view, time) => rooms.last.swing(view, time)),
};
type Changes = Record<string, string | number> | undefined;
/** The wool is wound where the questions were asked. It is the same table, and the same picture of it. */
const atHerTable = (state: State): State => ({ ...state, view: 'hertable' });
/** Where the pictures of a place are. In the guest room of the other house there is a moment when he sees all of them at once. */
const artsOf = (view: string): { load: RoomArt<never>['load'] }[] =>
  view === 'gguest'
    ? [rooms.other, rooms.study, rooms.kitchen, rooms.household]
    : [rooms[view === 'wool' ? 'household' : roomOf(view)]];
/** The rooms stand in the order of the chapters. The one that the player is in comes before all others. */
const inOrder = (chapter: number) => {
  const all = Object.values(rooms);
  return new Set([all[chapter - 1] ?? rooms.study, ...all]);
};
let begun = 1;
/** What he sees all at once when he is waked: pictures that the player knows, and knows from where. */
const nightStudy = {
  time: 'now',
  door: 'boards2',
  floor: 'stop',
  looseStone: false,
  wall: 'crack',
  cabinet: 'empty',
  dial: 'mark',
  blind: 0,
  pendulum: 'hanging',
  rug: 'flat',
  plate: false,
  sideWindow: 'near',
  sky: 'night',
} as const;
const visions: Record<Vision, () => Picture> = {
  ewer: () => rooms.household.paint({ view: 'hers', time: 'now', scene: 'alone' }),
  bolts: () =>
    rooms.kitchen.paint({ view: 'backdoor', time: 'now', wall: 'framed', bolts: 'home', bell: 'hung' }),
  cup: () => rooms.household.paint({ view: 'hertable', time: 'now', cup: 'over' }),
  bars: () => rooms.study.paint({ ...nightStudy, view: 'room' }),
  door: () => rooms.study.paint({ ...nightStudy, view: 'door', door: 'shut3', floor: 'plain' }),
};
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
  other: (state, changes) => {
    const sight = { ...other.sightOf(state), ...(changes as Partial<other.Sight>) };
    return sight.vision ? visions[sight.vision]() : rooms.other.paint(sight);
  },
  steps: (state, changes) =>
    state.view === 'wool'
      ? rooms.household.paint({ view: 'hertable', time: 'now', cup: 'up' })
      : rooms.steps.paint({ ...steps.sightOf(state), ...(changes as Partial<steps.Sight>) }),
  last: (state, changes) => rooms.last.paint({ ...last.sightOf(state), ...(changes as Partial<last.Sight>) }),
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

/** The book has been read to the end, and there is water again. */
const looksUp = (from: State, to: State): boolean => to.view === 'ruinafter' && from.view !== to.view;

/**
 * Out in the ruin and on the last page it is the reader who speaks, in the hand from the margin. He goes on writing in the
 * diary until he lays down the pen, and after that the two have changed places there as well. The first page is his again.
 */
function hands({ view, flags }: State): Record<string, boolean> {
  const last = flags.chapter === 11;
  const reads = inRuin(view) || last;
  return {
    reader: reads,
    'my-page': reads && flags.last !== 'evening' && flags.last !== 'end',
    'his-answers': last,
  };
}
let shown: State | undefined;

const mood = new Mood();
const light = new LightUniforms(mood, (state) => moving[roomOf(state.view)](state));

export const presentation: Presentation<HouseFlags> = {
  title: 'A Hundred Years of Night',
  tagline: 'A diary, a house, and one long night.',
  warnings: [
    'This is a horror game. It has dread, darkness, sudden sounds and one sudden sight. There are no bright flashes.',
    'If you would rather not be startled, turn on \u201cGentler scares\u201d. You lose nothing of the story.',
  ],
  startLabel: 'Open the diary',
  continueLabel: 'Go on reading',
  arts: [
    {
      look: oilLook(light),
      load: async (state, progress) => {
        begun = state.flags.chapter;
        const [own, ...more] = artsOf(state.view);
        await Promise.all([own?.load(progress), ...more.map((room) => room.load())]);
      },
      ahead: async () => {
        for (const room of inOrder(begun)) await room.load();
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
    'green-ewer': icon('other', 'ewer'),
    'clothes-line': icon('steps', 'line'),
    hammer: icon('steps', 'hammer'),
    needle: icon('last', 'needle'),
    prop: icon('last', 'prop'),
    'blank-leaf': icon('last', 'blank-leaf'),
    packet: icon('last', 'packet'),
    'point-mallet': icon('kitchen', 'chisel'),
  },
  sounds,
  loops,
  cues: createCues(mood),
  follow: (state) => {
    shown = state;
    for (const [name, on] of Object.entries(hands(state)))
      document.documentElement.classList.toggle(name, on);
    light.follow(state, loadSettings(house.id, window.localStorage).soft);
  },
  // The first sight of the empty house comes slowly out of the dark.
  arrival: (from, to) =>
    from.variant === 'now' && lost(to)
      ? 2600
      : looksUp(from, to)
        ? 4200
        : slowly(from, to) || wakes(from, to)
          ? 1800
          : undefined,
  journal,
  journalTitle: 'Diary',
  hintsTitle: 'In the margin',
  /** The one who asks and the one who answers have changed places, and before the first page there is neither. */
  get hintsIntro() {
    if (shown?.view === 'ruin')
      return 'I make a note of what I might do. Ask, and there is a little more of it.';
    if (shown?.flags.last === 'end') return 'There is room here.';
    if (shown?.flags.chapter === 11)
      return 'This is his hand. I ask him beside the lines, and he answers. Ask, and there is a little more of it.';
    return 'Somebody has been writing here. The hand is not his. Ask, and there is a little more of it.';
  },
};
