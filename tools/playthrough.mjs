import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ALMOST, EIGHTH, ELEVENTH, FIFTH, FOURTH, inTurns, NINTH, openGame, SEVENTH, SIXTH, START, TENTH, THIRD } from './browser.mjs';

/**
 * Plays the whole game with a mouse and saves pictures on the way. Every chapter has a browser of its own and they
 * play at the same time. A later one begins on the last evening of the one before it, and turns the page itself.
 * The third chapter is long, so it is played in two halves. The second begins with exactly what the first ends with.
 * node tools/playthrough.mjs [folder for the pictures] [url]
 */
const folder = process.argv[2] ?? 'screenshots';
const url = process.argv[3] ?? 'http://localhost:5173/';
mkdirSync(folder, { recursive: true });

/** The third evening, when both stones have been laid once, one has gone back, and Hester has been asked. */
const MARKS = {
  ...THIRD,
  voice: 'answered',
  basinMet: true,
  lid: 'held',
  wentBack: true,
  placeSeen: true,
  thirdKnown: true,
  knocked: true,
  confessed: 'told',
};

const open = (game) => game.until('!!document.querySelector(".title-screen .main:not(:disabled)")');

/** A click that begins something long. */
const watch = async (game, id, ms) => {
  game.heard.push(`> ${id}`);
  await game.tap(`.hotspots [data-id="${id}"]`);
  await game.sleep(30);
  await game.settle(ms);
};

/** An answer is picked by its words, where there are many of them. */
const choose = async (game, text, ms = 40_000) => {
  await game.until(`document.querySelectorAll('.options button').length > 0`);
  const n = await game.run(`[...document.querySelectorAll('.options button')].findIndex((b) => b.textContent.includes(${JSON.stringify(text)}))`);
  if (n < 0) throw new Error(`Nobody can say ${text} here`);
  game.heard.push(`> ${text}`);
  // Answers that have just come do not listen yet.
  await game.sleep(400);
  await game.tap(`.options button:nth-child(${n + 1})`);
  await game.sleep(30);
  await game.settle(ms);
};

const chapters = {
  study: {
    async play(game, shot) {
      await open(game);
      await shot('title');
      await game.begin();
      await game.settle();
      await shot('a-ruin');
      await game.spot('ruin-far', 'ruin-trees', 'ruin-wall', 'ruin-bush', 'ruin-rubble', 'ruin-splinters', 'stone-below', 'stone-above');
      await shot('a-stone-is-lifted');
      await game.spot('stone-below');
      await shot('a-book');
      await watch(game, 'ruin-find', 40_000);
      await shot('now-room');
      await game.spot('cabinet', 'cabinet-door');
      await shot('now-cabinet-locked');
      await game.spot('back', 'right-wall');
      await shot('now-door-bent');
      await game.spot('garden-door', 'side-window', 'side-window', 'key-wall', 'back', 'armchair', 'candles', 'clock', 'hands-now');
      await shot('now-clock-stopped');
      await game.spot('pendulum');
      await shot('later-room');
      await game.spot('right-wall-later', 'fallen-door', 'fallen-stone');
      await shot('later-door-key');
      await game.spot('hollow');
      await shot('later-door-rust');
      await game.spot('back', 'cabinet-later', 'ruin');
      await shot('later-cabinet');
      await game.spot('back', 'clock-later', 'pendulum-later');
      await shot('later-clock');
      await game.spot('mark-before');
      await shot('before-room');
      await game.spot('trestle', 'niche-far', 'niche');
      await shot('before-niche');
      await game.spot('back', 'right-wall-before', 'opening');
      await shot('before-door');
      await game.spot('marked-stone');
      await shot('before-door-packet');
      await game.spot('packet', 'back', 'clock-before');
      await shot('before-clock');
      await game.spot('mark-now');
      await shot('now-returned');
      await game.spot('mirror');
      await shot('now-steps');
      await game.spot('inner-door', 'end-window', 'cabinet', 'hold:key', 'cabinet-door');
      await shot('now-cabinet-open');
      await game.spot('planks');
      await shot('now-cabinet-empty');
      await game.spot('back');
      await shot('now-room-presence');
      await game.spot('right-wall', 'side-window', 'hold:planks', 'garden-door');
      await shot('now-door-skid');
      await game.spot('back', 'clock', 'mark-before', 'right-wall-before', 'dressed-stone', 'hold:stop', 'gap');
      await shot('before-door-stop');
      await game.spot('back', 'clock-before', 'mark-later', 'right-wall-later', 'fallen-door');
      await shot('later-door-tilted');
      await game.spot('back', 'clock-later', 'mark-now', 'right-wall', 'hold:planks', 'garden-door');
      await shot('now-door-boards');
      await game.spot('first-prop');
      await shot('now-door-prop');
      await game.spot('second-prop');
      await shot('now-door-held');
      await game.spot('side-window', 'back', 'clock', 'mark-later', 'right-wall-later', 'standing-door');
      await shot('later-door-standing');
      await game.spot('back', 'clock-later', 'mark-now', 'diary');
      await shot('diary-before-writing');
      await game.tap('.journal-panel .main');
      await game.settle();
      await shot('diary-written');
      if (!(await game.state()).flags.written) throw new Error('The page was not written');
    },
  },
  kitchen: {
    from: { flags: { ...ALMOST, pressure: 5, braced: 3, written: true } },
    async play(game, shot) {
      await open(game);
      await game.begin();
      await game.settle();
      await game.spot('diary');
      await game.tap('.journal-panel .main');
      await game.settle(40_000);
      await shot('second-evening');
      await game.spot('to-kitchen');
      await shot('kitchen-now');
      await game.spot('buttery-door', 'dog-far', 'cake', 'back-door');
      await shot('back-door-drawn');
      await game.spot('house-bolts', 'keyhole');
      await shot('back-door-home');
      await game.spot('back', 'buttery-door');
      await shot('buttery-door');
      await game.spot('under-the-door', 'dog', 'knock');
      await shot('talk-through-the-door');
      await game.say(0, 1, 0);
      await game.leaveTalk();
      await game.spot('back', 'white-wall');
      await shot('white-wall');
      await game.spot('back', 'steps-up', 'clock', 'mark-later', 'to-kitchen-later');
      await shot('kitchen-later');
      await game.spot('white-wall-later', 'lines');
      await shot('white-wall-later');
      await game.spot('back', 'buttery-later', 'fallen-bar', 'spectacles');
      await shot('buttery-later');
      await game.spot('back', 'steps-later', 'clock-later', 'mark-before', 'to-kitchen-before');
      await shot('kitchen-before');
      await game.spot('white-wall-before', 'flat-pencil');
      await shot('white-wall-before');
      await game.spot('hold:pencil', 'bare-wall');
      await shot('white-wall-written');
      await game.spot('back', 'back-door-before', 'old-window');
      await shot('old-window-stripped');
      await game.spot('back', 'buttery-before', 'middle-bar');
      await shot('buttery-before');
      await game.spot('ladle', 'back', 'hold:lead', 'brazier');
      await shot('lead-melted');
      await game.spot('hold:hot', 'buttery-before');
      await shot('buttery-leaded');
      await game.spot('back', 'steps-before', 'clock-before', 'mark-now', 'to-kitchen', 'back-door', 'keyhole');
      await shot('own-breath');
      await game.spot('back', 'steps-up', 'to-kitchen', 'back-door', 'keyhole');
      await shot('breath-at-the-keyhole');
      await game.spot('back', 'white-wall');
      await shot('white-wall-framed');
      await game.spot('back', 'buttery-door');
      await shot('buttery-door-seated');
      await game.spot('knock');
      await shot('hester-out');
      await game.leaveTalk();
      if ((await game.state()).view !== 'kitchen') await game.spot('back');
      await shot('kitchen-hester');
      await game.spot('hester');
      await shot('tea');
      await game.say(3);
      await game.leaveTalk();
      await game.spot('buttery-door', 'bar-door');
      await shot('buttery-door-barred');
      await game.spot('back', 'steps-up');
      await shot('the-voice');
      await game.say(0);
      await game.leaveTalk();
      if ((await game.state()).view === 'kitchen') await game.spot('steps-up');
      await game.spot('clock', 'mark-later', 'to-kitchen-later');
      await shot('kitchen-later-two-chairs');
      await game.spot('white-wall-later', 'lines');
      await shot('white-wall-twelfth');
      await game.spot('back', 'steps-later', 'clock-later', 'mark-now', 'diary');
      await shot('second-page-before-writing');
      await game.tap('.journal-panel .main');
      await game.settle();
      await shot('second-page-written');
      if (!(await game.state()).flags.ninthWritten) throw new Error('The second page was not written');
    },
  },
  cellar: {
    from: { flags: { ...THIRD, chapter: 2, voice: 'answered', breath: 'theirs', blind: 0 } },
    async play(game, shot) {
      await open(game);
      await game.begin();
      await game.settle();
      await game.spot('diary');
      await game.tap('.journal-panel .main');
      await game.settle(40_000);
      await shot('third-evening');
      await game.spot('to-kitchen');
      await shot('basin');
      await game.spot('basin', 'hester');
      await shot('tell-me-what-it-is-doing');
      await game.say(0, 1, 2);
      await game.leaveTalk();
      await game.spot('to-cellar-now');
      await shot('cellar');
      await game.spot('pillars', 'drip', 'carving', 'step-candle', 'stones');
      await shot('stones');
      await game.spot('flame-stone', 'pair-stone', 'third-place', 'back', 'cellar-floor');
      await shot('trapdoor');
      await game.spot('lid', 'lid-ring');
      await shot('trapdoor-loose');
      await game.spot('lid-candle', 'back', 'up-to-kitchen');
      await shot('cellar-sunk');
      await game.spot('stones', 'pair-stone');
      await shot('two-stones');
      await game.spot('pair-on-lid', 'back');
      await shot('cellar-two-stones');
      await game.spot('up-to-clock');
      await shot('hester-knows');
      await game.say(0);
      await game.spot('steps-up');
      await game.spot('to-kitchen', 'to-cellar-now');
      await shot('one-stone');
      await game.spot('trapdoor', 'lid', 'back', 'stones', 'pair-stone', 'back', 'up-to-kitchen', 'hester');
      await shot('three-stones');
      await game.say(0);
      await game.leaveTalk();
      await game.spot('steps-up');
      // The other half of the chapter begins here.
      assert.deepEqual((await game.state()).flags, { ...START, lifted: 2, ...MARKS });
    },
  },
  marks: {
    from: { flags: MARKS },
    async play(game, shot) {
      await open(game);
      await game.begin();
      await game.settle();
      await game.spot('right-wall', 'door-floor', 'back', 'clock', 'mark-later', 'to-kitchen-later');
      await shot('kitchen-later-basin');
      await game.spot('basin-later', 'to-cellar-later');
      await shot('cellar-later');
      await game.spot('step-candle', 'up-to-clock', 'clock-later', 'mark-before', 'to-kitchen-before');
      await shot('kitchen-before-point');
      await game.spot('point', 'to-cellar-before');
      await shot('cellar-before');
      await game.spot('trapdoor', 'hold:chisel', 'flame-on-lid', 'back', 'stones', 'pair-stone');
      await shot('pair-held');
      await game.spot('back', 'up-to-clock', 'clock-before', 'mark-later', 'to-kitchen-later', 'to-cellar-later', 'trapdoor');
      await shot('trapdoor-later');
      await game.spot('hold:chisel', 'flame-on-lid', 'hold:chisel', 'lid-ring');
      await shot('ring-cut');
      await game.spot('back');
      await shot('cellar-sealed');
      await game.spot('up-to-kitchen');
      await shot('kitchen-later-no-basin');
      await game.spot('steps-later', 'clock-later', 'mark-now', 'to-kitchen');
      await shot('nothing-answers');
      await game.spot('hester', 'steps-up', 'diary');
      await shot('third-page-before-writing');
      await game.tap('.journal-panel .main');
      await game.settle();
      await shot('third-page-written');
      if (!(await game.state()).flags.tenthWritten) throw new Error('The third page was not written');
    },
  },
  wind: {
    from: { flags: { ...FOURTH, chapter: 3, blind: 1 } },
    async play(game, shot) {
      await open(game);
      await game.begin();
      await game.settle();
      await game.spot('diary');
      await game.tap('.journal-panel .main');
      await game.settle(40_000);
      await shot('fourth-evening');
      await game.spot('to-kitchen-fourth');
      await shot('kitchen-before-the-wind');
      await game.spot('steps-up', 'clock', 'mark-later');
      await shot('later-forced-door');
      await game.spot('to-kitchen-fourth-later');
      await shot('later-back-door-open');
      await game.spot('back-door-fourth', 'steps-later', 'up-later');
      await shot('later-bedroom');
      await game.spot('stair-door-later', 'clock-later', 'mark-before', 'up-before');
      await shot('before-bedroom');
      await game.spot('rungs-before');
      await shot('before-roof');
      await game.spot('lump', 'hold:lump', 'place-over-door');
      await shot('before-roof-word');
      await game.spot('back', 'rose-sack', 'hold:rose', 'window-before-up');
      await shot('before-ledge-rose');
      await game.spot('back', 'bell-box', 'stair-door-before', 'to-kitchen-fourth-before');
      await shot('before-kitchen-wire');
      await game.spot('hold:bell', 'bell-wire-before');
      await shot('before-kitchen-bell');
      await game.spot('steps-before', 'clock-before', 'mark-now', 'to-kitchen-fourth', 'hester');
      await shot('the-agreement');
      await game.say(1, 0);
      await game.leaveTalk();
      await shot('hester-on-guard');
      await game.spot('steps-up', 'up-now');
      await shot('bedroom');
      await game.spot('window-up');
      await shot('ledge');
      await game.spot('back', 'rungs');
      await shot('roof');
      await game.spot('back', 'stair-door', 'armchair');
      await shot('sits-down');
      await game.say(0);
      await game.settle(40_000);
      await shot('the-wind-has-dropped');
      await game.spot('night-up');
      await shot('night-bedroom');
      await game.spot('night-rungs');
      await shot('night-roof');
      await game.spot('night-stone');
      await shot('night-roof-gap');
      await game.spot('back');
      await shot('night-glass');
      await game.spot('night-window');
      await shot('night-ledge');
      if ((await game.state()).view !== 'bedroom') await game.spot('back');
      await shot('his-own-voice');
      await game.spot('night-crank');
      await shot('rung');
      await game.spot('stair-door', 'to-kitchen-fourth');
      await shot('hester-after');
      await game.leaveTalk();
      if ((await game.state()).view === 'kitchen') await game.spot('steps-up');
      await game.spot('diary');
      await shot('fourth-page-before-writing');
      await game.tap('.journal-panel .main');
      await game.settle();
      await shot('fourth-page-written');
      if (!(await game.state()).flags.eleventhWritten) throw new Error('The fourth page was not written');
    },
  },
  ravine: {
    from: { flags: { ...FIFTH, chapter: 4 } },
    async play(game, shot) {
      await open(game);
      await game.begin();
      await game.settle();
      await game.spot('diary');
      await game.tap('.journal-panel .main');
      await game.settle(40_000);
      await shot('the-ravine');
      await game.spot('house-far', 'argus-edge', 'hold:rope', 'ash', 'hold:rope', 'oak');
      await shot('rope-on-the-oak');
      await game.spot('hole');
      await shot('argus-has-the-sleeve');
      await game.say(1, 3);
      await game.leaveTalk();
      await shot('the-word');
      await game.spot('hole');
      await shot('the-hole');
      await game.spot('dark-inside', 'dark-inside', 'hold:candles', 'dark-inside');
      await shot('the-flame-stands');
      await game.spot('dark-inside');
      await shot('passage');
      await game.spot('prints', 'passage-niche', 'onward');
      await shot('two-lights');
      await game.spot('two-lights');
      await shot('argus-is-back');
      await game.spot('onward');
      await shot('pit');
      await game.spot('void', 'hold:candles', 'near-niches');
      await shot('pit-two-candles');
      await game.spot('to-ledge');
      await shot('ledge');
      await game.spot('tooth', 'hold:candles', 'ledge-niche');
      await shot('ledge-candle');
      await game.spot('round');
      await shot('pit-fourteen');
      await game.spot('roof-above', 'argus-pit', 'pit-out');
      await shot('passage-wet');
      await game.spot('hold:candle', 'passage-niche');
      await shot('fifteen');
      await game.spot('onward');
      await shot('the-eyes-open');
      await game.spot('roof-above');
      await game.settle(60_000);
      await shot('the-square');
      await game.spot('back');
      await shot('it-goes-round');
      await game.spot('pit-out');
      await game.settle(40_000);
      await shot('the-lake-comes-in');
      await game.spot('pit-out-wet');
      await shot('dark');
      await game.spot('listen', 'bark-left', 'bark-right');
      await game.settle(40_000);
      await shot('dark-voice');
      await game.spot('hester-hand', 'bark-ahead');
      await shot('dark-sleeve');
      await game.spot('by-the-sleeve');
      await game.settle(40_000);
      await shot('rain');
      await game.spot('rope-in', 'rope-in', 'hold:rope-end', 'argus-mouth');
      await shot('argus-on-the-rope');
      await game.spot('rope-in');
      await shot('up-in-the-rain');
      await game.spot('rope-over-edge', 'oak', 'rope-over-edge', 'rope-over-edge', 'rope-over-edge');
      await game.settle(40_000);
      await shot('fifth-page');
      if (!(await game.state()).flags.nineteenthWritten) throw new Error('The fifth page was not written');
      await game.press('Escape');
      await game.settle();
      await shot('both-safe');
    },
  },
  household: {
    from: { flags: SIXTH, place: { view: 'edge' } },
    async play(game, shot) {
      await open(game);
      await game.begin();
      await game.settle();
      await game.press('j');
      await game.tap('.journal-panel .main');
      await game.settle(60_000);
      await shot('the-other-book');
      await game.spot('ewer', 'sampler', 'argus-basket', 'her-door');
      await shot('he-is-up');
      await game.spot('her-blind');
      await shot('at-the-window');
      await game.spot('ewer');
      await shot('took-the-ewer');
      await game.spot('wardrobe');
      await shot('back-in-her-chair');
      await game.spot('hold:ewer', 'her-fire');
      await game.settle(40_000);
      await shot('alone');
      await game.spot('her-book');
      await game.settle(60_000);
      await shot('second-night');
      await game.spot('her-book-open', 'me-door', 'her-door-out');
      await shot('the-door-is-ajar');
      await game.spot('back-door', 'her-bag-ajar');
      await shot('the-bag-is-in');
      await game.spot('back-door', 'back-door');
      await shot('two-bolts');
      await game.spot('argus-back-door', 'up-to-study');
      await shot('the-pot');
      await game.spot('his-clock', 'his-diary', 'goose-fat', 'down-to-kitchen', 'hold:fat', 'back-door');
      await game.settle(40_000);
      await shot('hester-with-the-poker');
      await game.spot('me-stairs', 'back-door', 'kitchen-hearth');
      await game.settle(60_000);
      await shot('third-night');
      await game.spot('her-table');
      await shot('her-table');
      await game.spot('word-right', 'word-left', 'word-right', 'word-left', 'word-left', 'word-right', 'word-left');
      await shot('where-is-the-key');
      await game.spot('word-waistcoat', 'word-glass', 'word-left', 'word-right');
      await shot('something-the-wind-would-not-do');
      await game.spot('word-cup');
      await game.settle(40_000);
      await shot('agreed');
      await game.spot('her-bed');
      await game.settle(40_000);
      await shot('sixth-page');
      const { flags } = await game.state();
      if (!flags.sixthWritten || !flags.sign) throw new Error('The sixth page was not written');
      await game.press('Escape');
      await game.settle();
      await shot('her-book-is-shut');
    },
  },
  shore: {
    from: { flags: SEVENTH, place: { view: 'hers' } },
    async play(game, shot) {
      await open(game);
      await game.begin();
      await game.settle();
      await game.press('j');
      await game.tap('.journal-panel .main');
      await game.settle(60_000);
      await shot('mist-in-the-room');
      await game.spot('mist-clock', 'mist-candles', 'mist-garden-door', 'mist-argus', 'mist-mirror', 'mist-hearth');
      await shot('two-things-gone');
      await game.spot('mist-side-window');
      await shot('two-lights');
      await game.spot('mist-side-window', 'mist-chair', 'mist-shelf', 'mist-inner');
      await shot('one-book-has-stayed');
      await game.spot('her-novel', 'mist-candles');
      await game.settle(30_000);
      await shot('the-candles-have-gone');
      await game.spot('mist-side-window', 'mist-side-window');
      await shot('two-lights-and-no-window');
      await game.spot('mist-argus', 'mist-window', 'mist-cabinet');
      await shot('nothing-but-the-door');
      await game.spot('mist-garden-door', 'mist-garden-door');
      await shot('well');
      await game.spot('mist-argus-door', 'mist-garden-door');
      await game.settle(40_000);
      await shot('a-shore');
      await game.spot('globe', 'shore-clock', 'sleeping-sea', 'foam', 'sleeping-sea', 'foam', 'behind-me');
      await shot('the-door-from-outside');
      await game.spot('my-door', 'argus-strand', 'cliffs', 'footprints', 'back', 'flat-stone');
      await shot('page-211');
      await game.spot('right-page', 'pages-unread', 'pin', 'pin');
      await shot('the-pin-is-out');
      await game.spot('read-on');
      await shot('the-last-page');
      await game.spot('last-page');
      await game.settle(40_000);
      await shot('she-has-come-in');
      await game.spot('foam-near', 'hold:hairpin', 'foam-near');
      await game.settle(90_000);
      await shot('six-strips');
      // In the order in which a reader might do it: always lay the one in the hand where it belongs.
      await game.spot('strip-1', 'strip-2', 'strip-1');
      await shot('two-of-them-are-right');
      await game.spot('strip-2', 'strip-6', 'strip-2', 'strip-3', 'strip-4', 'strip-3', 'strip-4', 'strip-6', 'strip-4');
      await game.settle(20_000);
      const { flags: laid } = await game.state();
      if (laid.strips !== 'abcdef') throw new Error(`The strips lie like this: ${laid.strips}`);
      await shot('they-fit');
      await game.spot('lost-must');
      await shot('a-word-that-is-gone');
      await game.say(0);
      await game.spot('lost-trust');
      await game.say(1);
      await shot('two-words');
      await game.spot('lost-again');
      await game.say(0);
      await game.settle(40_000);
      await shot('seventh-page');
      const { flags } = await game.state();
      if (!flags.decemberWritten) throw new Error('The seventh page was not written');
      await game.press('Escape');
      await game.settle();
      await game.spot('morning-clock', 'morning-garden-door');
      await shot('the-morning-after');
    },
  },
  run: {
    from: { flags: EIGHTH },
    async play(game, shot) {
      await open(game);
      await game.begin();
      await game.settle();
      await game.press('j');
      await game.tap('.journal-panel .main');
      await game.settle(60_000);
      await shot('eleven-oclock');
      await game.spot('eleven-mirror', 'eleven-chair', 'eleven-hearth', 'eleven-clock');
      await game.settle(40_000);
      await shot('the-first-morning');
      // The first time he looks about him, and lets it happen.
      await game.spot('run-chair', 'run-mirror', 'run-window', 'run-argus', 'run-clock');
      await shot('the-weights-go-up');
      await game.spot('clock-dial', 'clock-pendulum', 'clock-weights');
      await shot('he-hangs-on');
      await game.spot('back');
      await shot('nobody-dusts');
      await game.spot('run-mirror-grey');
      await shot('he-is-not-in-it');
      await game.spot('run-ashes', 'run-clock');
      await shot('the-chains-have-gone');
      await game.spot('clock-wheel', 'clock-cones', 'hold:weight', 'clock-wheel', 'back');
      await shot('the-river');
      await game.spot('run-wire', 'run-inner-shut', 'run-window');
      await shot('the-shelf-has-gone');
      await game.spot('run-shelf-fallen', 'run-mound', 'run-window');
      await shot('everything-has-gone');
      await game.spot('run-page');
      await game.press('Escape');
      await game.settle();
      await game.spot('run-mirror-gone', 'run-garden-door', 'run-window');
      await shot('winters');
      await game.spot('run-dust');
      await game.say(0);
      await game.settle(60_000);
      await shot('eleven-again');
      const { flags: slept } = await game.state();
      if (slept.slept !== 1 || slept.years !== 0) throw new Error('He did not wake at eleven');
      // Now he knows what will be wanted, and goes where it can only be had early.
      await game.spot('run-argus', 'eleven-inner');
      await game.settle(40_000);
      await shot('the-kitchen-by-day');
      await game.spot('below-note', 'below-table', 'below-hearth', 'below-backdoor', 'below-scissors');
      await shot('the-scissors');
      await game.spot('below-steps', 'run-window', 'run-window');
      await game.settle(40_000);
      await shot('the-chains-break');
      await game.spot('run-clock', 'clock-cones', 'back', 'hold:scissors', 'run-wire');
      await shot('three-yards-of-it');
      await game.spot('run-clock', 'hold:bell-wire', 'clock-wheel');
      await shot('over-the-wheel');
      await game.spot('hold:weight', 'clock-line', 'back', 'run-ashes');
      await shot('a-ring-of-brass');
      await game.spot('run-clock', 'hold:dog-ring', 'clock-line');
      await shot('the-ring-spins');
      await game.spot('hold:weight', 'clock-line');
      await game.settle(60_000);
      await shot('it-stands-still');
      await game.spot('end-clock');
      await shot('one-up-and-one-down');
      await game.spot('still-dial', 'still-weight', 'back', 'end-sun', 'end-garden-door', 'end-dust', 'end-page', 'end-mound');
      await game.settle(40_000);
      await shot('the-elbow');
      await game.spot('end-page');
      await game.settle(40_000);
      await shot('eighth-page');
      const { flags } = await game.state();
      if (!flags.sixteenthWritten) throw new Error('The eighth page was not written');
      await game.press('Escape');
      await game.settle();
    },
  },
  other: {
    from: { flags: { ...NINTH, sixteenthWritten: true }, place: { view: 'run' } },
    async play(game, shot) {
      await game.begin();
      await game.settle();
      await game.press('j');
      await game.tap('.journal-panel .main');
      await game.settle(60_000);
      await shot('a-ring-of-red-fire');
      await game.spot('beast', 'arms', 'plain', 'turrets', 'great-entrance', 'her-window', 'fallen-stone-there');
      await game.spot('garden-door-there');
      await shot('he-knocks');
      await game.spot('slit-there');
      await game.settle(60_000);
      await shot('the-man-in-the-chair');
      await game.spot('himself', 'there-blind', 'there-argus', 'there-diary', 'there-wall', 'there-mirror', 'there-door');
      await game.say(1);
      await game.settle(30_000);
      await shot('the-empty-bedroom');
      // Everything in the wrong order first: she is asleep, and nobody hears it.
      await game.spot('there-empty-window', 'there-crank', 'there-guest-door');
      await game.say(0);
      await game.settle(30_000);
      await shot('she-sleeps');
      await game.spot('there-her-blind', 'there-her-fire', 'there-bed', 'there-sampler', 'there-ewer');
      await shot('the-ewer');
      await game.spot('hold:green-ewer', 'there-her-fire');
      await game.settle(40_000);
      await shot('the-bed-is-empty');
      await game.spot('there-her-door');
      await game.say(0);
      await game.spot('there-crank', 'there-guest-door');
      await game.say(2);
      await game.settle(30_000);
      await shot('her-light');
      await game.spot('there-kitchen-fire', 'there-white-wall', 'there-cellar', 'there-cup');
      await game.settle(40_000);
      await shot('where-is-he');
      await game.spot('there-white-wall', 'there-stairs');
      await game.say(1);
      await game.spot('there-crank', 'there-guest-door');
      await game.say(1);
      await game.settle(30_000);
      await game.spot('there-door');
      await game.say(3);
      await game.settle(30_000);
      await shot('the-door-stands-open');
      await game.spot('there-door');
      await game.say(1);
      await game.spot('there-crank');
      await game.settle(90_000);
      await shot('a-blind-runs-up');
      await game.spot('dawn-mirror', 'dawn-clock', 'dawn-window', 'dawn-page', 'dawn-argus');
      await shot('a-little-heap-of-dust');
      for (const option of [0, 2, 3, 0]) await game.say(option);
      await game.settle(40_000);
      await shot('the-door-is-open');
      await game.spot('dawn-door', 'dawn-argus', 'dawn-page');
      await game.settle(40_000);
      await shot('ninth-page');
      const { flags } = await game.state();
      if (!flags.seventeenthWritten) throw new Error('The ninth page was not written');
      await game.press('Escape');
      await game.settle();
    },
  },
  steps: {
    from: { flags: TENTH, place: { view: 'dawn' } },
    async play(game, shot) {
      await game.begin();
      await game.settle();
      await game.press('j');
      await game.tap('.journal-panel .main');
      await game.settle(60_000);
      await shot('the-evening-before');
      await game.spot('eve-mirror', 'eve-clock', 'eve-slit', 'eve-heap', 'eve-garden-door', 'eve-candles');
      await watch(game, 'eve-chair', 120_000);
      await shot('the-door-is-undone');
      await game.spot('undone-slit', 'undone-door', 'undone-bolts');
      await game.settle(30_000);
      await shot('three-bolts-home');
      await watch(game, 'undone-boards', 40_000);
      await shot('a-grey-day');
      await game.spot('grey-mirror', 'grey-clock', 'grey-shelf', 'grey-window', 'grey-garden-door', 'grey-slit', 'grey-heap', 'grey-candles');
      // Nobody has thought of anything yet, and he sits down all the same.
      await watch(game, 'grey-chair', 60_000);
      assert.equal((await game.state()).flags.sawHands, true);
      await game.spot('grey-door');
      await shot('the-kitchen-by-day');
      await game.spot('day-white-wall', 'day-backdoor', 'day-hearth', 'day-table', 'day-parcel');
      await shot('the-parcel-is-open');
      await game.spot('day-parcel', 'day-basket');
      await game.spot('day-hester');
      await game.say(0);
      await game.say(3);
      await game.settle(30_000);
      await shot('things-in-hand');
      await game.spot('day-steps');
      await game.spot('hold:clothes-line', 'grey-chair');
      await shot('two-loops');
      await game.spot('hold:clothes-line', 'grey-clock');
      await shot('the-line-goes-to-the-clock');
      // The chair walks, and then it is Hester who comes.
      await watch(game, 'grey-chair', 90_000);
      assert.equal((await game.state()).flags.sawChair, true);
      await game.spot('hold:hammer', 'grey-chair');
      await watch(game, 'grey-chair', 90_000);
      assert.equal((await game.state()).flags.sawCall, true);
      await game.spot('grey-door', 'day-cup');
      await game.settle(40_000);
      await shot('wool-to-wind');
      await game.spot('wool-hands', 'wool-question', 'wool-left');
      await game.spot('wool-left');
      await watch(game, 'wool-left', 40_000);
      await shot('her-bag');
      await game.spot('day-bag', 'day-cup', 'day-steps');
      await watch(game, 'grey-chair', 180_000);
      await shot('i-have-a-key');
      await game.spot('grey-arm', 'grey-garden-door', 'grey-door', 'grey-diary');
      await game.settle(40_000);
      await shot('tenth-page');
      const { flags } = await game.state();
      if (!flags.twentiethWritten) throw new Error('The tenth page was not written');
      await game.press('Escape');
      await game.settle();
    },
  },
  last: {
    from: { flags: ELEVENTH, place: { view: 'grey' } },
    async play(game, shot) {
      await game.begin();
      await game.settle();
      await game.press('j');
      await game.tap('.journal-panel .main');
      await game.settle(60_000);
      await shot('he-sits-there');
      await choose(game, 'only reading');
      await choose(game, 'who he thinks');
      await choose(game, 'Hold out a hand');
      await shot('the-pen');
      await game.spot('last-mirror', 'last-shelf', 'last-window', 'last-cabinet', 'last-slit', 'last-hearth', 'last-candles', 'last-heap');
      await game.spot('last-clock', 'last-pendulum', 'last-mark-before', 'last-mark-later', 'last-mark-now', 'back', 'last-him');
      await shot('he-listens');
      for (const text of ['his sister', 'say please', 'his sister', 'he has fallen', 'the old door', 'in his wall', 'back the pen', 'in peace'])
        await choose(game, text);
      // The wrong thing first: the lock turns, and she is upstairs.
      await game.spot('last-garden-door', 'last-crack', 'last-stop', 'last-door', 'last-prop-right');
      await shot('one-prop-is-taken');
      await game.spot('back', 'hold:prop', 'last-old-door', 'old-stone', 'old-fire');
      await shot('the-old-door');
      await watch(game, 'old-door', 30_000);
      await shot('a-key-is-turning');
      await game.spot('last-wall', 'last-buttery', 'last-back-door', 'last-dresser', 'last-table', 'last-hearth-below', 'last-cellar-door');
      await shot('a-lock-as-large-as-a-book');
      await game.spot('lock-wood', 'lock-iron', 'lock-keyhole', 'back', 'last-knitting', 'last-cellar-door', 'hold:needle');
      await watch(game, 'lock-keyhole', 60_000);
      await shot('a-needle-in-a-keyhole');
      await game.spot('lock-keyhole', 'back', 'last-steps', 'hold:prop', 'last-old-door', 'back', 'last-him');
      await choose(game, 'his sister');
      await choose(game, 'need not come');
      await shot('hester-at-the-fire');
      await game.spot('last-her', 'last-her', 'last-her', 'hold:prop', 'last-old-door');
      await shot('one-prop-at-the-old-door');
      await game.spot('old-door', 'back', 'last-garden-door', 'last-prop-left');
      await shot('three-boards-are-left');
      await watch(game, 'last-door', 40_000);
      await game.spot('back', 'hold:prop');
      await watch(game, 'last-old-door', 60_000);
      await shot('two-props-at-the-old-door');
      await game.spot('old-door', 'old-stone', 'back', 'last-diary');
      await shot('his-diary');
      await choose(game, 'the first page');
      await shot('the-first-page');
      await game.spot('first-left', 'first-right');
      for (const [gap, ...texts] of [
        ['clock', 'Leave this house', 'Do not touch', 'only wants a push'],
        ['door', 'the wrong door', 'nothing held it'],
      ])
        for (const text of texts) {
          await game.spot(`gap-${gap}`);
          await choose(game, text);
        }
      await shot('two-lines-in-the-margin');
      await game.spot('gap-cabinet');
      await choose(game, 'never far away');
      await game.spot('last-clock', 'last-mark-before', 'back', 'last-diary');
      await choose(game, 'the end of it');
      await game.spot('last-clock');
      await watch(game, 'last-mark-before', 40_000);
      await shot('noon-once-more');
      await game.spot('noon-window', 'noon-niche', 'noon-hearth', 'noon-trestle', 'noon-lock');
      await shot('the-key-is-wrapped');
      await game.spot('noon-opening', 'noon-props', 'noon-floor', 'noon-stone', 'noon-slit', 'noon-wall');
      await shot('a-stone-with-nothing-on-it');
      await game.spot('blank-stone', 'hollow-stone', 'hold:packet', 'hollow-stone');
      await shot('a-packet-in-the-wall');
      await game.spot('pulled-stone', 'back', 'noon-clock', 'last-mark-now', 'back', 'noon-steps');
      await shot('their-kitchen');
      await game.spot('noon-cellar', 'noon-brazier', 'noon-crates', 'noon-table', 'noon-tools', 'noon-up', 'noon-opening');
      await game.spot('hold:point-mallet', 'blank-stone');
      await choose(game, 'A stone on a stone');
      await game.spot('hold:point-mallet', 'blank-stone');
      await choose(game, 'A flame');
      await shot('a-stone-with-a-flame-on-it');
      await game.spot('blank-stone', 'back', 'noon-clock');
      await watch(game, 'last-mark-now', 60_000);
      await shot('it-leans-on-the-old-door');
      await game.spot('last-him', 'last-her', 'last-diary');
      await shot('half-a-page');
      await game.spot('his-half', 'my-half');
      await shot('what-he-was-like');
      await choose(game, 'never once rude', 120_000);
      await shot('one-more-sentence');
      await choose(game, 'Do not come here', 150_000);
      await shot('the-same-evening');
      await game.spot('after-far', 'after-trees', 'after-wall', 'after-rose', 'after-rubble', 'after-beside', 'after-far');
      await watch(game, 'after-diary', 40_000);
      await shot('the-first-page-again');
      assert.equal((await game.state()).flags.last, 'end');
      // The book is shut, and lies there as it lay.
      await game.tap('.journal-panel .main');
      await game.until('!!document.querySelector(".title-screen .main:not(:disabled)")');
      await shot('the-book-is-shut');
    },
  },
};
/** `CHAPTERS=cellar` plays only some of them. */
const wanted = process.env.CHAPTERS?.split(',') ?? Object.keys(chapters);

const reports = await inTurns(
  Object.entries(chapters).map(([name, { from, play }], i) => async () => {
    if (!wanted.includes(name)) return '';
    const game = await openGame(url, from);
    let number = 0;
    const shot = async (what) => {
      await game.sleep(250);
      await game.shot(`${folder}/${i + 1}-${String(++number).padStart(2, '0')}-${what}.png`);
    };
    try {
      await play(game, shot);
      if (game.problems.length > 0) throw new Error(`Problems in the console:\n${game.problems.join('\n')}`);
      return `${game.heard.join('\n')}\n\nPlayed the chapter "${name}" to the end. ${number} pictures in ${folder}\n`;
    } catch (error) {
      await game.shot(`${folder}/${i + 1}-failed.png`).catch(() => {});
      process.exitCode = 1;
      return `${game.heard.slice(-12).join('\n')}\n${game.problems.join('\n')}\nFAILED "${name}": ${error.stack}`;
    } finally {
      await game.close();
    }
  }),
  3,
);
console.log(reports.join('\n'));
