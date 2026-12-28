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
    stored['hundred-years.save.auto'] = { game: 'hundred-years', version: 4, state };
  }
  return open(url, { ...window, stored });
}
