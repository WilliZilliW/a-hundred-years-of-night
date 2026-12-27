import { mkdirSync } from 'node:fs';
import { ALMOST, openGame } from './browser.mjs';

/**
 * Plays the whole game with a mouse and saves pictures on the way. Every chapter has a browser of its own and they
 * play at the same time. A later one begins on the last evening of the one before it, and turns the page itself.
 * node tools/playthrough.mjs [folder for the pictures] [url]
 */
const folder = process.argv[2] ?? 'screenshots';
const url = process.argv[3] ?? 'http://localhost:5173/';
mkdirSync(folder, { recursive: true });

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
};

const reports = await Promise.all(
  Object.entries(chapters).map(async ([name, { from, play }], i) => {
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
);
console.log(reports.join('\n'));
