import type { GameState, Turn } from '../engine/core/types';
import { CELLAR, type CellarFlags } from './cellar/state';
import { KITCHEN, type KitchenFlags } from './kitchen/state';
import { STUDY, type StudyFlags } from './study/state';

export type Time = 'before' | 'now' | 'later';

/** Every fact in the house. A chapter adds its own, and those of the earlier ones stay. */
export type HouseFlags = {
  /** The page of the diary that is being lived. */
  chapter: 1 | 2 | 3;
} & StudyFlags &
  KitchenFlags &
  CellarFlags;

export type State = Readonly<GameState<HouseFlags>>;
export type HouseTurn = Turn<HouseFlags>;

export const START: HouseFlags = { chapter: 1, ...STUDY, ...KITCHEN, ...CELLAR };

/** The rooms, and the view from which all of each can be seen. */
export const HUBS = { study: 'room', kitchen: 'kitchen', cellar: 'cellar' } as const;
export type RoomId = keyof typeof HUBS;

const KITCHEN_VIEWS = ['kitchen', 'butterydoor', 'backdoor', 'whitewall', 'buttery'];
const CELLAR_VIEWS = ['cellar', 'trap', 'stones'];

export function roomOf(view: string): RoomId {
  if (CELLAR_VIEWS.includes(view)) return 'cellar';
  return KITCHEN_VIEWS.includes(view) ? 'kitchen' : 'study';
}

/** The clock does not reach the great cellar. There it is always tonight, whatever the hands say. */
export const paintedTime = ({ view, variant }: State): Time =>
  roomOf(view) === 'cellar' ? 'now' : (variant as Time);

export const isHub = (view: string): boolean => HUBS[roomOf(view)] === view;

/** Something is really there. The candles sink, and only then. */
export function presence({ variant, flags }: State): boolean {
  if (variant !== 'now') return false;
  if (flags.chapter === 3) return flags.lid === 'loose';
  if (flags.chapter === 2) return flags.breath === 'theirs' || flags.voice === 'asked';
  return (flags.bent && !flags.ran) || (flags.planks !== 'inside' && flags.braced < 3);
}

export const inChapter =
  (chapter: HouseFlags['chapter']) =>
  ({ flags }: State): boolean =>
    flags.chapter === chapter;

/** From this chapter on. */
export const since =
  (chapter: HouseFlags['chapter']) =>
  ({ flags }: State): boolean =>
    flags.chapter >= chapter;
