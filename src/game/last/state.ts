import type { HouseFlags } from '../state';

/** What the last page adds to the house: somebody else holds the pen. */
export type LastFlags = {
  /** How many of the two stones in the ruin have been lifted, before the first page. */
  lifted: 0 | 1 | 2;
  /**
   * `evening`: he still has the pen. `given`: he has laid it down. `page`: everything has been done, and it stands at the
   * old door. `ruin`: the book has been read to the end. `end`: and turned back to the first page.
   */
  last: 'none' | 'evening' | 'given' | 'page' | 'ruin' | 'end';
  /** The key on the wrong side of the cellar door. `fell`: there is a knitting needle in the lock instead. */
  lock: 'none' | 'turns' | 'fell';
  /** One of Hester's needles. */
  needle: 'basket' | 'carried' | 'lock';
  /** How many of the two props have been taken away from the garden door, and how many stand at the old one. */
  taken: 0 | 1 | 2;
  oldDoor: 0 | 1 | 2;
  /** Somebody has looked whether there is a way out. */
  lookedOut: boolean;
  /** Hester, if she has stayed in the house. */
  herPlace: 'upstairs' | 'fire';
  /** What stands in the margin of the first page. */
  noteClock: boolean;
  noteDoor: boolean;
  noteCabinet: boolean;
  /** A blank leaf from the end of the diary, and then the key of the cabinet wrapped in it. */
  leaf: 'book' | 'carried' | 'packet' | 'wall';
  /** The builders' point and mallet, this time. */
  tools: 'boards' | 'carried';
  blankStone: 'in' | 'out';
  flameCut: boolean;
  /** All of that is done, and the clock has been turned back to tonight. */
  keyHidden: boolean;
  /** How far the last page has come: 1, the first sentence. 2, the first prop has gone. 3, that is written too. 4, and the second prop. */
  lastPage: 0 | 1 | 2 | 3 | 4;
  like: 'none' | 'polite' | 'mended' | 'afraid';
  lastWord: 'none' | 'open' | 'afraid' | 'hester' | 'hand';
};

export const LAST: LastFlags = {
  lifted: 0,
  last: 'none',
  lock: 'none',
  needle: 'basket',
  taken: 0,
  oldDoor: 0,
  lookedOut: false,
  herPlace: 'upstairs',
  noteClock: false,
  noteDoor: false,
  noteCabinet: false,
  leaf: 'book',
  tools: 'boards',
  blankStone: 'in',
  flameCut: false,
  keyHidden: false,
  lastPage: 0,
  like: 'none',
  lastWord: 'none',
};

type Some<K extends keyof HouseFlags> = Pick<HouseFlags, K>;

/** The three lines that have always stood there. */
export const marginFull = (f: Some<'noteClock' | 'noteDoor' | 'noteCabinet'>): boolean =>
  f.noteClock && f.noteDoor && f.noteCabinet;

/** The wall looks as it looked when he found the key in it. */
export const asHeFoundIt = (f: Some<'leaf' | 'blankStone' | 'flameCut'>): boolean =>
  f.leaf === 'wall' && f.blankStone === 'in' && f.flameCut;

/** Everything that has always been done has been done. */
export const allDone = (f: HouseFlags): boolean => f.oldDoor === 2 && marginFull(f) && f.keyHidden;

/** Hester is in the house, and has to be on this side of the old door before it is shut. */
export const sheIsUpstairs = (f: Some<'herWay' | 'herPlace'>): boolean =>
  f.herWay === 'wax' && f.herPlace === 'upstairs';
