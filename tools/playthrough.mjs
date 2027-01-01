import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ALMOST, FOURTH, inTurns, openGame, START, THIRD } from './browser.mjs';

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

const chapters = {
  study: {
    async play(game, shot) {
      await open(game);
      await shot('title');
      await game.begin();
      await game.settle();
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
      assert.deepEqual((await game.state()).flags, { ...START, ...MARKS });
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
