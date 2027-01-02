import type { GameState, Turn } from '../engine/core/types';
import { CELLAR, type CellarFlags } from './cellar/state';
import { HOUSEHOLD, type HouseholdFlags } from './household/state';
import { KITCHEN, type KitchenFlags } from './kitchen/state';
import { LAST, type LastFlags } from './last/state';
import { OTHER, type OtherFlags } from './other/state';
import { RAVINE, type RavineFlags } from './ravine/state';
import { RUN, type RunFlags } from './run/state';
import { SHORE, type ShoreFlags } from './shore/state';
import { STEPS, type StepsFlags } from './steps/state';
import { STUDY, type StudyFlags } from './study/state';
import { besieged, WIND, type WindFlags } from './upstairs/state';

export type Time = 'before' | 'now' | 'later';
export type Chapter = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

/** Every fact in the house. A chapter adds its own, and those of the earlier ones stay. */
export type HouseFlags = {
  /** The page of the diary that is being lived. */
  chapter: Chapter;
} & StudyFlags &
  KitchenFlags &
  CellarFlags &
  WindFlags &
  RavineFlags &
  HouseholdFlags &
  ShoreFlags &
  RunFlags &
  OtherFlags &
  StepsFlags &
  LastFlags;

export type State = Readonly<GameState<HouseFlags>>;
export type HouseTurn = Turn<HouseFlags>;

export const START: HouseFlags = {
  chapter: 1,
  ...STUDY,
  ...KITCHEN,
  ...CELLAR,
  ...WIND,
  ...RAVINE,
  ...HOUSEHOLD,
  ...SHORE,
  ...RUN,
  ...OTHER,
  ...STEPS,
  ...LAST,
};

/** The rooms, and the view from which all of each can be seen. The ravine is no room, and has to be walked through step by step. */
export const HUBS = {
  study: 'room',
  kitchen: 'kitchen',
  cellar: 'cellar',
  upstairs: 'bedroom',
  ravine: 'edge',
  household: 'hers',
  shore: 'sea',
  run: 'run',
  other: 'gstudy',
  steps: 'grey',
  last: 'ruin',
} as const;
export type RoomId = keyof typeof HUBS;

/** No two rooms may have a view of the same name. */
export const VIEWS: Record<Exclude<RoomId, 'study'>, string[]> = {
  kitchen: ['kitchen', 'butterydoor', 'backdoor', 'whitewall', 'buttery'],
  cellar: ['cellar', 'trap', 'stones'],
  upstairs: ['bedroom', 'ledge', 'roof'],
  ravine: ['edge', 'mouth', 'passage', 'behind', 'pit', 'narrow', 'above', 'dark'],
  household: ['hers', 'hertable'],
  shore: ['sea', 'strand', 'novel', 'leaves'],
  run: ['run', 'runclock', 'runkitchen'],
  other: ['gfront', 'gstudy', 'gkitchen', 'gguest', 'ghers', 'dawn'],
  steps: ['grey', 'daykitchen', 'bound', 'arm', 'wool'],
  last: ['ruin', 'olddoor', 'lock', 'first', 'page', 'ruinafter'],
};

export function roomOf(view: string): RoomId {
  for (const [room, views] of Object.entries(VIEWS)) if (views.includes(view)) return room as RoomId;
  return 'study';
}

/** The clock does not reach the great cellar. There it is always tonight, whatever the hands say. And the torn leaf has been lying out for a long time. */
export const paintedTime = ({ view, variant }: State): Time =>
  roomOf(view) === 'cellar' ? 'now' : view === 'leaves' ? 'later' : (variant as Time);

/** Before the other house there is no way back, on the morning after there is nowhere else to be, and she has told him to sit still. Nor is there one out of the ruin. */
const ALONE = ['gfront', 'dawn', 'bound', 'arm', 'wool', 'ruinafter'];

/** By daylight, in December and in the ruin. There are no candles in these, and only one sun. */
export const byDay = (view: string): boolean =>
  ['dawn', 'grey', 'daykitchen', 'ruin', 'ruinafter'].includes(view);

/** Out of doors, where somebody has found a book. Nobody else is there. */
export const inRuin = (view: string): boolean => view === 'ruin' || view === 'ruinafter';

export const isHub = (view: string): boolean => HUBS[roomOf(view)] === view || ALONE.includes(view);

/** Something is really there. The candles sink, and only then. */
export function presence({ view, variant, flags }: State): boolean {
  // The mist is not one of them, and nor is she. When the years run away nobody is left to come, and in the other house no candle burns.
  if (variant !== 'now' || (flags.chapter >= 7 && flags.chapter <= 9)) return false;
  // It stands at the old door, and has all the time that there is.
  if (flags.chapter === 11) return flags.last === 'page' && !inRuin(view);
  // It is on the step, and by then it has lifted the latch.
  if (flags.chapter === 10)
    return (flags.steps === 'evening' && flags.latchLifted) || flags.steps === 'bound';
  // Something stands outside, and the door is not shut.
  if (flags.chapter === 6)
    return flags.watch === 'second' && flags.backDoor !== 'home' && roomOf(view) === 'kitchen';
  // Under the hill they do not all sink. They bow one after another, where it goes by.
  if (flags.chapter === 5) return flags.river === 'comes' && (view === 'pit' || view === 'above');
  if (flags.chapter === 4) return besieged(flags);
  if (flags.chapter === 3) return flags.lid === 'loose';
  if (flags.chapter === 2) return flags.breath === 'theirs' || flags.voice === 'asked';
  return (flags.bent && !flags.ran) || (flags.planks !== 'inside' && flags.braced < 3);
}

export const inChapter =
  (chapter: Chapter) =>
  ({ flags }: State): boolean =>
    flags.chapter === chapter;

/** From this chapter on. */
export const since =
  (chapter: Chapter) =>
  ({ flags }: State): boolean =>
    flags.chapter >= chapter;

/** Up to this chapter, and with it. */
export const until =
  (chapter: Chapter) =>
  ({ flags }: State): boolean =>
    flags.chapter <= chapter;
