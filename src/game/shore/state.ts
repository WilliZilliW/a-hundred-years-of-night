/** What the seventh page adds to the house: a night in which the room goes away, and a page that has to be put together. */
export type ShoreFlags = {
  /** `rising`: the room is going, one thing after another. `shore`: it has gone. `home`: it is morning. */
  mist: 'none' | 'rising' | 'shore' | 'home';
  /** What he has said goodbye to. */
  chairGone: boolean;
  mirrorGone: boolean;
  shelfGone: boolean;
  hearthGone: boolean;
  cabinetGone: boolean;
  windowGone: boolean;
  innerGone: boolean;
  /** The candles, and the table that they stand on. */
  candlesGone: boolean;
  /**
   * Two lights in the side window. `own`: he takes them for his own candles in the pane. `left`: the candles have
   * gone, and they have not. `bare`: nor has the window kept them.
   */
  pane: 'none' | 'seen' | 'own' | 'left' | 'bare' | 'gone';
  /** The voice behind the garden door. `sure`: the dog has said what he thinks of it. */
  well: 'none' | 'heard' | 'sure';
  /** Her book stands in the air where the shelf was, and then he has it. */
  novel: 'shelf' | 'carried' | 'open' | 'finished';
  /** Where she is. `asked`: she wants to know how the book ends. `near`: he has read it to her. */
  her: 'none' | 'seen' | 'asked' | 'near' | 'gone';
  /** Her hairpin. `touched`: he has had his finger on it, for the first time in forty years. */
  pin: 'book' | 'touched' | 'hand' | 'hers';
  /** The six strips of the torn leaf, from the top. `-` is where the one in the hand came from. */
  strips: string;
  /** The words that are gone, and what the reader put in their place. `torn`: nothing. */
  must: 'none' | 'go' | 'stay' | 'torn';
  trust: 'none' | 'hester' | 'hand' | 'torn';
  again: 'none' | 'yes' | 'no' | 'torn';
  decemberWritten: boolean;
};

/** As the leaf was written. */
export const WHOLE = 'abcdef';

export const SHORE: ShoreFlags = {
  mist: 'none',
  chairGone: false,
  mirrorGone: false,
  shelfGone: false,
  hearthGone: false,
  cabinetGone: false,
  windowGone: false,
  innerGone: false,
  candlesGone: false,
  pane: 'none',
  well: 'none',
  novel: 'shelf',
  her: 'none',
  pin: 'book',
  strips: 'dafceb',
  must: 'none',
  trust: 'none',
  again: 'none',
  decemberWritten: false,
};

type Gone = Pick<
  ShoreFlags,
  | 'chairGone'
  | 'mirrorGone'
  | 'shelfGone'
  | 'hearthGone'
  | 'cabinetGone'
  | 'windowGone'
  | 'innerGone'
  | 'candlesGone'
>;

/** Nothing is left of the room but what will not go, and the door that he holds shut. */
export const bare = (f: Gone & Pick<ShoreFlags, 'pane' | 'novel'>): boolean =>
  f.chairGone &&
  f.mirrorGone &&
  f.shelfGone &&
  f.novel !== 'shelf' &&
  f.hearthGone &&
  f.cabinetGone &&
  f.windowGone &&
  f.innerGone &&
  f.candlesGone &&
  f.pane === 'gone';

/** Something is still looking at him when his candles have gone. */
export const watched = ({ pane }: Pick<ShoreFlags, 'pane'>): boolean => pane === 'left' || pane === 'bare';

/** The first of the words that nobody has put back yet. */
export const missing = ({
  must,
  trust,
  again,
}: Pick<ShoreFlags, 'must' | 'trust' | 'again'>): 'must' | 'trust' | 'again' | undefined =>
  must === 'none' ? 'must' : trust === 'none' ? 'trust' : again === 'none' ? 'again' : undefined;

/** Nobody has read any further than she had. */
export const pinned = ({ pin }: Pick<ShoreFlags, 'pin'>): boolean => pin === 'book' || pin === 'touched';
