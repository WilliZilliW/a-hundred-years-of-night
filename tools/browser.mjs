import { openGame as open } from '../src/engine/tools/browser.mjs';

/** The flags of a new game, so that a test can begin in the middle. Kept equal to state.ts by a test. */
export const START = {
  chapter: 1,
  bent: false,
  ran: false,
  understood: false,
  sawBefore: false,
  returned: false,
  pressure: 0,
  restless: 0,
  blind: 0,
  keyStone: 'in',
  rust: false,
  stop: 'loose',
  cabinetMet: false,
  floorMet: false,
  cabinetOpen: false,
  planks: 'inside',
  braced: 0,
  bolts: 0,
  alarm: 'none',
  written: false,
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
  run: 'none',
  years: 0,
  slept: 0,
  collar: 'on',
  scissors: 'table',
  wireEnd: 'fast',
  bellWire: 'wall',
  weight: 'floor',
  hung: 'none',
  glass: 'dusty',
  found: false,
  sixteenthWritten: false,
};

/** Everything done except the last prop. */
export const ALMOST = {
  bent: true,
  ran: true,
  understood: true,
  sawBefore: true,
  returned: true,
  pressure: 4,
  keyStone: 'empty',
  stop: 'set',
  cabinetMet: true,
  floorMet: true,
  cabinetOpen: true,
  planks: 'up',
  braced: 2,
  alarm: 'opened',
};

/** The evening after, before he has gone down to the kitchen. */
export const EVENING = {
  ...ALMOST,
  chapter: 2,
  pressure: 5,
  braced: 3,
  rust: true,
  written: true,
};

/** The third evening, before he has gone down. */
export const THIRD = {
  ...EVENING,
  chapter: 3,
  blind: 1,
  kitchenMet: true,
  bolted: true,
  barMet: true,
  dayMet: true,
  barSeen: true,
  dayKnown: true,
  told: true,
  lead: 'spent',
  ladle: 'spent',
  pencil: 'used',
  wentAway: true,
  breath: 'gone',
  hesterOut: true,
  tea: true,
  barred: true,
  voice: 'silent',
  ninthWritten: true,
};

/** The fourth evening, before he has gone down. */
export const FOURTH = {
  ...THIRD,
  chapter: 4,
  blind: 0,
  basinMet: true,
  lid: 'held',
  pair: 'held',
  wentBack: true,
  chalk: true,
  leanSeen: true,
  placeSeen: true,
  thirdKnown: true,
  chisel: 'returned',
  ring: true,
  knocked: true,
  confessed: 'told',
  quiet: true,
  tenthWritten: true,
};

/** The afternoon of the fifth page, before he has gone down. */
export const FIFTH = {
  ...FOURTH,
  chapter: 5,
  eveMet: true,
  doorSeen: true,
  glassSeen: true,
  openSeen: true,
  word: 'door',
  lump: 'back',
  rose: 'planted',
  bell: 'hung',
  bellHeard: true,
  agreed: true,
  night: 'over',
  eleventhWritten: true,
};

/** The night of the sixth page, before the other book is opened. */
export const SIXTH = {
  ...FIFTH,
  rope: 'end',
  sleeve: 'let-go',
  echo: 'known',
  feet: 'past',
  fathom: true,
  lights: 4,
  cellarKey: 'lost',
  squareSeen: true,
  river: 'in',
  way: 4,
  haul: 2,
  nineteenthWritten: true,
};

const HERS = { ...SIXTH, chapter: 6 };
/** Hester's three nights, each from its beginning. */
export const NIGHTS = {
  first: { ...HERS, watch: 'first' },
  second: { ...HERS, watch: 'second', risen: true, hester: 'door' },
  third: { ...HERS, watch: 'third', risen: true, hester: 'table', backDoor: 'home', fat: 'used' },
};

/** Hester has shut her book. */
export const SEVENTH = {
  ...NIGHTS.third,
  watch: 'over',
  asked: 10,
  pocket: true,
  advice: 'tell',
  keySafe: 'yes',
  sign: true,
  sixthWritten: true,
};

/** Everything has gone that wanted to go. */
const BARE = {
  ...SEVENTH,
  chapter: 7,
  mist: 'rising',
  chairGone: true,
  mirrorGone: true,
  shelfGone: true,
  hearthGone: true,
  cabinetGone: true,
  windowGone: true,
  innerGone: true,
  candlesGone: true,
  pane: 'gone',
  novel: 'carried',
};
/** The night in which the room goes away: the mist, the shore, and the leaf on which he wrote about it. */
export const MIST = {
  rising: { ...SEVENTH, chapter: 7, mist: 'rising' },
  bare: BARE,
  shore: { ...BARE, well: 'sure', mist: 'shore' },
  asked: { ...BARE, well: 'sure', mist: 'shore', her: 'asked' },
  near: { ...BARE, well: 'sure', mist: 'shore', her: 'near', novel: 'finished', pin: 'hand' },
  torn: { ...BARE, well: 'sure', mist: 'home', her: 'gone', novel: 'finished', pin: 'hers' },
};

/** The torn leaf is whole, and he has filled in the words that had gone. */
export const EIGHTH = {
  ...MIST.torn,
  strips: 'abcdef',
  must: 'go',
  trust: 'hester',
  again: 'yes',
  decemberWritten: true,
};
/** The night in which the years run away: at eleven, in some of the years, and when they have been stopped. */
export const YEARS = {
  eleven: { ...EIGHTH, chapter: 8, run: 'runs' },
  ...Object.fromEntries(
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((years) => [years, { ...EIGHTH, chapter: 8, run: 'runs', years }]),
  ),
  ready: { ...EIGHTH, chapter: 8, run: 'runs', years: 10, scissors: 'taken', bellWire: 'taken', weight: 'taken', collar: 'dust', hung: 'ring' },
  held: { ...EIGHTH, chapter: 8, run: 'held', years: 10, scissors: 'taken', bellWire: 'taken', weight: 'taken', collar: 'dust', hung: 'weight' },
};

/** He stands at the pit, and Argus is with him. */
export const UNDER = { ...FIFTH, rope: 'oak', sleeve: 'let-go', echo: 'known', feet: 'past', fathom: true };

/**
 * Opens this game in a browser, see the engine for what can be done with it. With `flags` it begins in the middle:
 * they are changes to a new game, and `place` says where he is and what he carries.
 */
export function openGame(url, { settings = {}, flags, place = {}, ...window } = {}) {
  const stored = {};
  if (Object.keys(settings).length > 0 || flags) stored['hundred-years.settings'] = settings;
  if (flags) {
    const { items = [], ...at } = place;
    const state = { view: 'room', variant: 'now', items, talk: null, counts: {}, hints: {}, ...at, flags: { ...START, ...flags } };
    stored['hundred-years.save.auto'] = { game: 'hundred-years', version: 9, state };
  }
  return open(url, { ...window, stored });
}

/** Runs the jobs side by side, but only so many at a time. A computer with too many browsers open is too slow to play. */
export async function inTurns(jobs, atOnce) {
  const results = [];
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const i = next++;
      results[i] = await jobs[i]();
    }
  };
  await Promise.all(Array.from({ length: atOnce }, worker));
  return results;
}
