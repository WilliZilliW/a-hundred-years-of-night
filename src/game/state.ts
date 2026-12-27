import type { GameState, Turn } from '../engine/core/types';
import { KITCHEN, type KitchenFlags } from './kitchen/state';
import { STUDY, type StudyFlags } from './study/state';

export type Time = 'before' | 'now' | 'later';

/** Every fact in the house. A chapter adds its own, and those of the earlier ones stay. */
export type HouseFlags = {
  /** The page of the diary that is being lived. */
  chapter: 1 | 2;
} & StudyFlags &
  KitchenFlags;

export type State = Readonly<GameState<HouseFlags>>;
export type HouseTurn = Turn<HouseFlags>;

export const START: HouseFlags = { chapter: 1, ...STUDY, ...KITCHEN };

/** The rooms, and the view from which all of each can be seen. */
export const HUBS = { study: 'room', kitchen: 'kitchen' } as const;
export type RoomId = keyof typeof HUBS;

const KITCHEN_VIEWS = ['kitchen', 'butterydoor', 'backdoor', 'whitewall', 'buttery'];

export function roomOf(view: string): RoomId {
  return KITCHEN_VIEWS.includes(view) ? 'kitchen' : 'study';
}

export const isHub = (view: string): boolean => HUBS[roomOf(view)] === view;

/** Something is really there. The candles sink, and only then. */
export function presence({ variant, flags }: State): boolean {
  if (variant !== 'now') return false;
  if (flags.chapter === 2) return flags.breath === 'theirs' || flags.voice === 'asked';
  return (flags.bent && !flags.ran) || (flags.planks !== 'inside' && flags.braced < 3);
}

export const inChapter =
  (chapter: HouseFlags['chapter']) =>
  ({ flags }: State): boolean =>
    flags.chapter === chapter;
