import type { HouseFlags } from '../state';

/** The facts of the second chapter: the kitchen, the buttery and the sister. */
export type KitchenFlags = {
  /** He has been down to the kitchen tonight. */
  kitchenMet: boolean;
  /** The bolts of the back door are home again. */
  bolted: boolean;
  /** She has told him about the bar in the window, and has asked him what day it is. */
  barMet: boolean;
  dayMet: boolean;
  /** He has seen which bar gives in the end, and what it stood in. */
  barSeen: boolean;
  /** He has read the eleven lines on the wall. */
  dayKnown: boolean;
  /** He has said it to her tonight, eleven years late. */
  told: boolean;
  lead: 'window' | 'carried' | 'spent';
  /** `hot` is full of melted lead. When it is spent, the bar stands in lead. */
  ladle: 'slab' | 'carried' | 'hot' | 'spent';
  /** When it is used, his line is on the wall. */
  pencil: 'ledge' | 'carried' | 'used';
  /** He has turned the clock since he was woken. */
  wentAway: boolean;
  /** The breathing at the keyhole. The first time it is his own. */
  breath: 'none' | 'heard' | 'mine' | 'again' | 'theirs' | 'gone';
  /** The last plate on the dresser, a hundred years on. */
  plateFell: boolean;
  /** She sits by the fire. */
  hesterOut: boolean;
  tea: boolean;
  /** The bar lies across the buttery door. */
  barred: boolean;
  /** Somebody asks. */
  voice: 'none' | 'asked' | 'silent' | 'answered';
  /** The page of the ninth of November. */
  ninthWritten: boolean;
};

export const KITCHEN: KitchenFlags = {
  kitchenMet: false,
  bolted: false,
  barMet: false,
  dayMet: false,
  barSeen: false,
  dayKnown: false,
  told: false,
  lead: 'window',
  ladle: 'slab',
  pencil: 'ledge',
  wentAway: false,
  breath: 'none',
  plateFell: false,
  hesterOut: false,
  tea: false,
  barred: false,
  voice: 'none',
  ninthWritten: false,
};

/** The middle bar was set in lead, eleven years ago. */
export const leaded = (flags: HouseFlags): boolean => flags.ladle === 'spent';
/** He wished her many happy returns, eleven years ago. */
export const wished = (flags: HouseFlags): boolean => flags.pencil === 'used';
/** The voice has asked, and it is over. */
export const heardVoice = (flags: HouseFlags): boolean =>
  flags.voice === 'silent' || flags.voice === 'answered';
