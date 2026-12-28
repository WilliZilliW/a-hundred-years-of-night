import type { HouseFlags } from '../state';

/** The facts of the third chapter: the great cellar, the trapdoor in its floor, and the stones that hold it shut. */
export type CellarFlags = {
  /** He has seen the basin of water on the kitchen floor. */
  basinMet: boolean;
  /**
   * The trapdoor. It is `loose` when it has been opened and nothing lies on it yet. When it is `held`, the stone with
   * the flame lies on it, and stays.
   */
  lid: 'dust' | 'found' | 'loose' | 'held';
  /**
   * The stone with a stone on a stone cut in it. When it is only `laid`, it is back by the wall as soon as he turns
   * his back. It is `held` when it was laid in its own time.
   */
  pair: 'wall' | 'laid' | 'held';
  /**
   * Where his candle stands. He takes it with him to the trapdoor and leaves it there, and it is on the bottom step
   * again as soon as he has gone.
   */
  candle: 'step' | 'lid';
  /** He has seen that it went back. */
  wentBack: boolean;
  /** He has read what the foreman chalked on the inside of the cellar door. */
  chalk: boolean;
  /** He has seen the flame lean, a hundred years on. */
  leanSeen: boolean;
  /** He has seen that there was a third stone by the wall. */
  placeSeen: boolean;
  /** He knows where it is now. */
  thirdKnown: boolean;
  /** The mason's point and mallet. When he has used them they are `returned`, and he did not carry them. */
  chisel: 'bench' | 'carried' | 'returned';
  /** The empty ring is cut in the stone with the flame, in its own time. */
  ring: boolean;
  /** He has knocked on the lid, once. */
  knocked: boolean;
  /** What he has told his sister. */
  confessed: 'no' | 'told' | 'hid';
  /** She has knocked with her heel, and nothing has answered. */
  quiet: boolean;
  /** The page of the tenth of November. */
  tenthWritten: boolean;
};

export const CELLAR: CellarFlags = {
  basinMet: false,
  lid: 'dust',
  pair: 'wall',
  candle: 'step',
  wentBack: false,
  chalk: false,
  leanSeen: false,
  placeSeen: false,
  thirdKnown: false,
  chisel: 'bench',
  ring: false,
  knocked: false,
  confessed: 'no',
  quiet: false,
  tenthWritten: false,
};

/** Shut in all three times, one mark for each. */
export const sealed = (flags: HouseFlags): boolean =>
  flags.lid === 'held' && flags.pair === 'held' && flags.ring;
