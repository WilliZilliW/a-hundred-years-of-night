import type { HouseFlags } from '../state';

/** The facts of the fourth chapter: one night, and the three things that have to be ready for it. */
export type WindFlags = {
  /** He has been down to the kitchen, and Hester has taken the back door. */
  eveMet: boolean;
  /** What he knows to be broken a hundred years on: the garden door, the window upstairs, the back door. */
  doorSeen: boolean;
  glassSeen: boolean;
  openSeen: boolean;
  /** Where the foreman's two words stand on the parapet, in the time of the builders. */
  word: 'corner' | 'door';
  /** The lump of chalk. He puts it `back` when he has used it. */
  lump: 'roof' | 'carried' | 'back';
  /** Hester's rose, from home. */
  rose: 'sack' | 'carried' | 'planted';
  /** The bell that was never hung. */
  bell: 'box' | 'carried' | 'hung';
  /** He has heard it ring by itself, tonight and a hundred years on. */
  bellHeard: boolean;
  bellGhost: boolean;
  /** She knows that whoever rings is he. */
  agreed: boolean;
  /**
   * The night itself. It begins when he sits down. `push`: at the garden door. `glass`: at the window upstairs, while
   * he is on the roof. `climb`: he sees it in the leaves. `voice`: it calls from the yard. `rung`: he has answered.
   */
  night: 'none' | 'push' | 'glass' | 'climb' | 'voice' | 'rung' | 'over';
  /** The page of the eleventh of November. */
  eleventhWritten: boolean;
};

export const WIND: WindFlags = {
  eveMet: false,
  doorSeen: false,
  glassSeen: false,
  openSeen: false,
  word: 'corner',
  lump: 'roof',
  rose: 'sack',
  bell: 'box',
  bellHeard: false,
  bellGhost: false,
  agreed: false,
  night: 'none',
  eleventhWritten: false,
};

/** The stone over the garden door lies on lead, and has been on its way for eleven years. */
export const crept = (flags: HouseFlags): boolean => flags.word === 'door';
/** The rose was planted, and has grown in behind the pipe. */
export const grown = (flags: HouseFlags): boolean => flags.rose === 'planted';
export const hung = (flags: HouseFlags): boolean => flags.bell === 'hung';
export const ready = (flags: HouseFlags): boolean => crept(flags) && grown(flags) && flags.agreed;
/** How much of it is done. The wind gets up with every one of them. */
export const prepared = (flags: HouseFlags): number =>
  [crept(flags), grown(flags), flags.agreed].filter(Boolean).length;
/** It is here, and the wind has dropped. */
export const besieged = ({ night }: HouseFlags): boolean =>
  night === 'push' || night === 'glass' || night === 'climb' || night === 'voice';
/** From the moment the wind drops. */
export const begun = ({ night }: HouseFlags): boolean => night !== 'none';
/** The pipe is down, and the rose with it. */
export const fallen = ({ night }: HouseFlags): boolean =>
  night === 'voice' || night === 'rung' || night === 'over';
