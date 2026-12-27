import { mkdirSync } from 'node:fs';
import { openGame } from './browser.mjs';

/**
 * Plays the scene from start to finish with a mouse and saves pictures on the way.
 * node tools/playthrough.mjs [folder for the pictures] [url]   LOOK=photograph chooses a look
 */
const folder = process.argv[2] ?? 'screenshots';
const url = process.argv[3] ?? 'http://localhost:5173/';
mkdirSync(folder, { recursive: true });

const game = await openGame(url, { look: process.env.LOOK });
let number = 0;
const shot = async (name) => {
  await game.sleep(250);
  await game.shot(`${folder}/${String(++number).padStart(2, '0')}-${name}.png`);
};
try {
  await game.until('!!document.querySelector(".title-screen .main:not(:disabled)")');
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
  const { flags } = await game.state();
  if (!flags.written) throw new Error('The page was not written');
  console.log(game.heard.join('\n'));
  if (game.problems.length > 0) throw new Error(`Problems in the console:\n${game.problems.join('\n')}`);
  console.log(`\nPlayed to the end. ${number} pictures in ${folder}`);
} catch (error) {
  await game.shot(`${folder}/failed.png`).catch(() => {});
  console.log(game.heard.slice(-12).join('\n'));
  console.log(game.problems.join('\n'));
  console.error(error);
  process.exitCode = 1;
} finally {
  await game.close();
}
