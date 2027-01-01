/** The facts of the fifth chapter. There is no clock in it, and nothing here is ever undone. */
export type RavineFlags = {
  /** `oak`: tied, and hanging down the cleft. `end`: he has the lower end in his hand. `dog`: it is round Argus. `turn`: and once more round the oak. */
  rope: 'coil' | 'oak' | 'end' | 'dog' | 'turn';
  /** Argus has him by the sleeve, until he has been told something that he had not been told before. */
  sleeve: 'free' | 'held' | 'let-go';
  /** What breathes in the hole. */
  echo: 'none' | 'heard' | 'known';
  feet: 'none' | 'near' | 'past';
  /** He has thrown a stone into it, and listened. */
  fathom: boolean;
  /** Candles round the pit. 1: on both sides of the passage. 2: as far as the narrow place. 3: all the way round. 4: the one in his hand as well. */
  lights: 0 | 1 | 2 | 3 | 4;
  /** The key to the great cellar. It is not one of the things that he can take out and use. */
  cellarKey: 'pocket' | 'lost';
  squareSeen: boolean;
  /** `comes`: he can hear it. `in`: it is running through the passage and into the pit. */
  river: 'low' | 'comes' | 'in';
  /** How far he has got in the dark. 1: the first bark. 2: the voice. 3: the sleeve. 4: out. */
  way: 0 | 1 | 2 | 3 | 4;
  haul: 0 | 1 | 2;
  nineteenthWritten: boolean;
};

export const RAVINE: RavineFlags = {
  rope: 'coil',
  sleeve: 'free',
  echo: 'none',
  feet: 'none',
  fathom: false,
  lights: 0,
  cellarKey: 'pocket',
  squareSeen: false,
  river: 'low',
  way: 0,
  haul: 0,
  nineteenthWritten: false,
};

/** His own candle is in his hand, and it burns. */
export const lit = (f: RavineFlags): boolean => f.echo === 'known' && f.lights < 4;
