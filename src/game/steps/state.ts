import type { HouseFlags } from '../state';

/** What the tenth page adds to the house: hands that do at night what they have learned by day. */
export type StepsFlags = {
  /**
   * `evening`: he writes, and something walks outside. `standing`: he has come to himself before the garden door.
   * `day`: the 20th. `bound`: the second night. `after`: the morning of the 21st.
   */
  steps: 'none' | 'evening' | 'standing' | 'day' | 'bound' | 'after';
  latchLifted: boolean;
  /** What has been undone at the garden door: two props, the boards, the top bolt, the lower one, and most of the middle one. */
  undone: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** He has wound the clock, and has seen how high the weight hangs. */
  wound: boolean;
  /** He has read about the man at the mast. */
  mast: boolean;
  /** He knows the carrier's knot. */
  knot: boolean;
  parcel: 'tied' | 'open' | 'empty';
  /** Hester's clothes-line. `chair`: two loops of it lie round the arms. `clock`: and its end goes to the weight. */
  line: 'basket' | 'carried' | 'chair' | 'clock';
  chairNails: boolean;
  boltNails: boolean;
  /** He has asked her to go, and she will not. */
  askedHer: boolean;
  herCup: 'up' | 'over';
  /** How many of her questions have been answered over his head. */
  wool: 0 | 1 | 2 | 3 | 4;
  /** How she is kept from coming: she goes with the carrier, or she has wax in her ears. */
  herWay: 'none' | 'cart' | 'wax';
  /** The ways in which the second night has gone wrong so far. */
  sawHands: boolean;
  sawDown: boolean;
  sawChair: boolean;
  sawCall: boolean;
  /** What a finger has written in the dust on the arm of the chair. */
  letters: boolean;
  twentiethWritten: boolean;
};

export const STEPS: StepsFlags = {
  steps: 'none',
  latchLifted: false,
  undone: 0,
  wound: false,
  mast: false,
  knot: false,
  parcel: 'tied',
  line: 'basket',
  chairNails: false,
  boltNails: false,
  askedHer: false,
  herCup: 'up',
  wool: 0,
  herWay: 'none',
  sawHands: false,
  sawDown: false,
  sawChair: false,
  sawCall: false,
  letters: false,
  twentiethWritten: false,
};

/** His hands can not get away from the chair, and something will let them go in the morning. */
export const tied = ({ line }: Pick<HouseFlags, 'line'>): boolean => line === 'clock';

/** Everything that the night will try has been thought of. */
export const allReady = (flags: HouseFlags): boolean =>
  tied(flags) && flags.chairNails && flags.herWay !== 'none';
