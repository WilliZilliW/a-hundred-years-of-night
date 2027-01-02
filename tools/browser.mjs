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

/** He knows who writes in the margin, and has written down what there was to see. */
export const NINTH = { ...YEARS.held, found: true };
/** The other house: before it, in it, with Hester up, with her question on the wall, with all that the bell wants, and the morning. */
export const THERE = Object.fromEntries(
  Object.entries({
    front: { other: 'front' },
    inside: { other: 'inside' },
    carrying: { other: 'inside', greenEwer: 'carried' },
    below: { other: 'inside', greenEwer: 'poured', nearer: 1 },
    asks: { other: 'inside', greenEwer: 'poured', greenCup: 'over', asksWhere: true, nearer: 2 },
    ready: { other: 'inside', greenEwer: 'poured', greenCup: 'over', asksWhere: true, greenDoor: 'open', nearer: 3 },
    closing: { other: 'home', homeDoor: 'closing' },
    morning: { other: 'home', homeDoor: 'shut' },
    ajar: { other: 'home', homeDoor: 'ajar', heap: true },
  }).map(([name, flags]) => [
    name,
    { ...NINTH, sixteenthWritten: true, chapter: 9, knockedThere: flags.other !== 'front', lookedIn: flags.other !== 'front', ...flags },
  ]),
);

/** The morning after the other house is written down, and the next page begins with a list of tools. */
export const TENTH = { ...THERE.ajar, seventeenthWritten: true };
/**
 * The 20th: in the evening, before the door that he has opened, by day, tied up, with the two ways to keep Hester from
 * coming, at her table, in the night, and on the morning after.
 */
export const STEPS = Object.fromEntries(
  Object.entries({
    evening: { steps: 'evening' },
    standing: { steps: 'standing', latchLifted: true, undone: 6 },
    day: { steps: 'day' },
    things: { steps: 'day', parcel: 'empty', knot: true, line: 'carried' },
    loops: { steps: 'day', parcel: 'empty', knot: true, line: 'chair' },
    tied: { steps: 'day', parcel: 'empty', knot: true, line: 'clock', chairNails: true },
    wool: { steps: 'day', parcel: 'empty', knot: true, line: 'clock', chairNails: true, herCup: 'over' },
    cart: { steps: 'day', parcel: 'empty', knot: true, line: 'clock', chairNails: true, herCup: 'over', wool: 4, herWay: 'cart' },
    wax: { steps: 'day', parcel: 'empty', knot: true, line: 'clock', chairNails: true, herCup: 'over', wool: 4, herWay: 'wax' },
    bound: { steps: 'bound', parcel: 'empty', knot: true, line: 'clock', chairNails: true, herCup: 'over', wool: 4, herWay: 'wax' },
    written: { steps: 'bound', parcel: 'empty', knot: true, line: 'clock', chairNails: true, herCup: 'over', wool: 4, herWay: 'wax', letters: true },
    after: { steps: 'after', parcel: 'empty', knot: true, line: 'clock', chairNails: true, herCup: 'over', wool: 4, herWay: 'wax', letters: true },
  }).map(([name, flags]) => [name, { ...TENTH, chapter: 10, latchLifted: flags.steps !== 'evening', ...flags }]),
);

/** The morning after the strings is written down, with the two ways in which Hester is not in it, and then there is one page more. */
export const ELEVENTH = { ...STEPS.after, twentiethWritten: true };
const GIVEN = { chapter: 11, last: 'given' };
const SHUT = { lock: 'fell', needle: 'lock', taken: 2, oldDoor: 2, herPlace: 'fire' };
const WRITTEN = { noteClock: true, noteDoor: true, noteCabinet: true };
/**
 * The 21st: he has the pen, and has given it away. With a needle in the lock, with Hester at the fire, with the old door
 * shut, and the builders' noon before and after. Then the last page, and what is left.
 */
export const LAST = Object.fromEntries(
  Object.entries({
    evening: { last: 'evening' },
    given: {},
    turning: { lock: 'turns' },
    fell: { lock: 'fell', needle: 'lock' },
    cart: { lock: 'fell', needle: 'lock', herWay: 'cart' },
    half: { ...SHUT, taken: 1, oldDoor: 1 },
    shut: SHUT,
    leaf: { ...SHUT, leaf: 'carried' },
    packet: { ...SHUT, leaf: 'packet', tools: 'carried' },
    open: { ...SHUT, leaf: 'packet', tools: 'carried', blankStone: 'out' },
    within: { ...SHUT, leaf: 'wall', tools: 'carried', blankStone: 'out' },
    marked: { ...SHUT, leaf: 'wall', tools: 'carried', flameCut: true },
    hidden: { ...SHUT, leaf: 'wall', flameCut: true, keyHidden: true },
    two: { ...SHUT, leaf: 'wall', flameCut: true, keyHidden: true, ...WRITTEN, noteCabinet: false },
    page: { ...SHUT, leaf: 'wall', flameCut: true, keyHidden: true, ...WRITTEN, last: 'page' },
    ruin: { ...SHUT, leaf: 'wall', flameCut: true, keyHidden: true, ...WRITTEN, last: 'ruin', lastPage: 4, like: 'polite', lastWord: 'open' },
  }).map(([name, flags]) => [name, { ...ELEVENTH, ...GIVEN, ...flags }]),
);

/** He stands at the pit, and Argus is with him. */
export const UNDER = { ...FIFTH, rope: 'oak', sleeve: 'let-go', echo: 'known', feet: 'past', fathom: true };

/**
 * Opens this game in a browser, see the engine for what can be done with it. With `flags` it begins after the book was found:
 * they are changes to a new game, and `place` says where he is and what he carries.
 */
export function openGame(url, { settings = {}, flags, place = {}, ...window } = {}) {
  const stored = {};
  if (Object.keys(settings).length > 0 || flags) stored['hundred-years.settings'] = settings;
  if (flags) {
    const { items = [], ...at } = place;
    const state = { view: 'room', variant: 'now', items, talk: null, counts: {}, hints: {}, ...at, flags: { ...START, lifted: 2, ...flags } };
    stored['hundred-years.save.auto'] = { game: 'hundred-years', version: 12, state };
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
