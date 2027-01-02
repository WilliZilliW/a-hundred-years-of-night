import type { HouseFlags } from '../state';

/** What the eighth page adds to the house: a night in which the years run away, and somebody who wants to hold them. */
export type RunFlags = {
  /** `runs`: it has begun, or is just about to. `held`: everything stands still. */
  run: 'none' | 'runs' | 'held';
  /** How many things he has done since eleven o'clock. Each has cost a year, and later a good many more. */
  years: number;
  /** How often he has slept through to the end, and woken in his chair at eleven. */
  slept: 0 | 1 | 2 | 3;
  /** How he came by the ring on Argus's collar. `alive`: the dog gave it to him. `dust`: there was no dog any more. */
  collar: 'on' | 'alive' | 'dust';
  scissors: 'table' | 'taken';
  /** The end of the bell wire that is in the kitchen. */
  wireEnd: 'fast' | 'free';
  /** The wire in the wall of the study. `pulled`: he has tried, and a bell has rung. */
  bellWire: 'wall' | 'pulled' | 'taken';
  weight: 'floor' | 'taken';
  /** What hangs over the wheel of the clock. */
  hung: 'none' | 'wire' | 'ring' | 'weight';
  glass: 'dusty' | 'wiped';
  /** He has seen who it is that lies there. */
  found: boolean;
  sixteenthWritten: boolean;
};

/** How it is at eleven o'clock. He comes back to this whenever he falls asleep. */
export const ELEVEN = {
  run: 'runs',
  years: 0,
  collar: 'on',
  scissors: 'table',
  wireEnd: 'fast',
  bellWire: 'wall',
  weight: 'floor',
  hung: 'none',
  glass: 'dusty',
} as const satisfies Partial<RunFlags>;

export const RUN: RunFlags = {
  ...ELEVEN,
  run: 'none',
  slept: 0,
  found: false,
  sixteenthWritten: false,
};

/** In this year the chains of the clock break, and the way down to the kitchen is as good as shut. */
export const BREAKS = 5;
/** And in this one he can not stay awake any longer. */
export const SLEEPS = 13;

/** The six pictures of the room. Nobody paints every year. */
export type Age = 1 | 2 | 3 | 4 | 5;
export const ageOf = ({ years }: Pick<RunFlags, 'years'>): Age =>
  years <= 2 ? 1 : years <= 4 ? 2 : years <= 6 ? 3 : years <= 8 ? 4 : 5;

export const running = ({ run, years }: Pick<RunFlags, 'run' | 'years'>): boolean =>
  run === 'runs' && years > 0;

/** It is eleven o'clock, and the whirring has just begun. */
export const evening = ({ run, years }: Pick<RunFlags, 'run' | 'years'>): boolean =>
  run === 'runs' && years === 0;

/** He has seen once how it goes on. */
export const knows = ({ slept, years }: Pick<HouseFlags, 'slept' | 'years'>): boolean =>
  slept > 0 || years >= BREAKS;
