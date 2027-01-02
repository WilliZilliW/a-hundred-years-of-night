import type { HouseFlags } from '../state';

/** What the ninth page adds to the house: another one, in green stone, and somebody in this one who wakes. */
export type OtherFlags = {
  /** `front`: he stands before it. `inside`: he is in it. `home`: it is morning. */
  other: 'none' | 'front' | 'inside' | 'home';
  /** He has knocked at the garden door. He knows that knock. */
  knockedThere: boolean;
  /** He has looked in at the small window. */
  lookedIn: boolean;
  /** He has tried to wake the man in the chair. */
  metHimself: boolean;
  greenEwer: 'stand' | 'carried' | 'poured';
  /** The sign that Hester and the player have agreed on is a cup that stands on its head. */
  greenCup: 'up' | 'over';
  /** She has seen the sign, and has written on the white wall. */
  asksWhere: boolean;
  greenDoor: 'shut' | 'open';
  /** She has heard the bell, and has taken it for the wind. */
  blamedWind: boolean;
  /** She has gone past a door that was shut. */
  wentPast: boolean;
  /** How many floors what laughs has come up. */
  nearer: 0 | 1 | 2 | 3;
  /** The door of the study, on the morning after. */
  homeDoor: 'closing' | 'shut' | 'ajar';
  /** He has found what is left of Argus. */
  heap: boolean;
  seventeenthWritten: boolean;
};

export const OTHER: OtherFlags = {
  other: 'none',
  knockedThere: false,
  lookedIn: false,
  metHimself: false,
  greenEwer: 'stand',
  greenCup: 'up',
  asksWhere: false,
  greenDoor: 'shut',
  blamedWind: false,
  wentPast: false,
  nearer: 0,
  homeDoor: 'closing',
  heap: false,
  seventeenthWritten: false,
};

/** Her fire is out, and she has gone down for wood. She is not coming up again before it burns. */
export const below = ({ greenEwer }: Pick<HouseFlags, 'greenEwer'>): boolean => greenEwer === 'poured';

/** Everything that the bell wants is there. */
export const ready = (flags: HouseFlags): boolean =>
  below(flags) && flags.asksWhere && flags.greenDoor === 'open';
