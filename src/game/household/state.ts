/** What the sixth page adds to the house. It is not his page: these are the nights that Hester wrote down. */
export type HouseholdFlags = {
  /** Which of her nights it is. */
  watch: 'none' | 'first' | 'second' | 'third' | 'over';
  /** He has sat up in the bed, with his eyes open. */
  risen: boolean;
  hester: 'chair' | 'window' | 'below' | 'door' | 'stairs' | 'backdoor' | 'table';
  /** The blind is up, and the light from the open back door can be seen on the grass. */
  yard: boolean;
  ewer: 'stand' | 'carried' | 'poured';
  /** The back door, on the second night. Her bag stands in it. */
  backDoor: 'ajar' | 'shut' | 'outer' | 'home';
  fat: 'study' | 'carried' | 'used';
  /** How many of her questions have been answered. */
  asked: number;
  /** In the answer about the key, he has pointed at the torn pocket first. */
  pocket: boolean;
  /** Whether the reader thinks that he ought to be told. */
  advice: 'none' | 'tell' | 'keep';
  /** What the reader said about the key: nobody can get at it, or somebody can. */
  keySafe: 'none' | 'yes' | 'no';
  /** A cup upside down on its saucer. That is how she knows the reader from the wind. */
  sign: boolean;
  sixthWritten: boolean;
};

export const HOUSEHOLD: HouseholdFlags = {
  watch: 'none',
  risen: false,
  hester: 'chair',
  yard: false,
  ewer: 'stand',
  backDoor: 'ajar',
  fat: 'study',
  asked: 0,
  pocket: false,
  advice: 'none',
  keySafe: 'none',
  sign: false,
  sixthWritten: false,
};
