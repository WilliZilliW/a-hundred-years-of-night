import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ALMOST, openGame } from './browser.mjs';

/**
 * Takes pictures of the game in every look, side by side in time.
 * node tools/looks.mjs [folder] [scene,scene] [look,look] [url]
 */
const [folder = 'screenshots', wantedScenes, wantedLooks, url = 'http://localhost:5173/'] = process.argv.slice(2);
mkdirSync(folder, { recursive: true });

const night = { bent: true, pressure: 1 };
const scenes = {};
for (const view of ['room', 'door', 'cabinet', 'clock']) {
  scenes[`${view}-now`] = { flags: night, place: { view } };
  scenes[`${view}-before`] = { flags: { ...night, ran: true }, place: { view, variant: 'before' } };
  scenes[`${view}-later`] = { flags: { ...night, ran: true }, place: { view, variant: 'later' } };
}
scenes['door-almost'] = { flags: ALMOST, place: { view: 'door' } };
scenes['room-almost'] = { flags: ALMOST, place: { view: 'room' } };

const names = wantedScenes ? wantedScenes.split(',') : Object.keys(scenes);
const looks = wantedLooks ? wantedLooks.split(',') : ['oil', 'photograph', 'charcoal', 'bare'];
const jobs = looks.map(async (look) => {
  for (const name of names) {
    const game = await openGame(url, { ...scenes[name], look });
    try {
      await game.until('!!document.querySelector(".title-screen .main:not(:disabled)")');
      await game.begin();
      const shown = await game.run(`document.querySelector('.stage').dataset.look`);
      if (shown !== look) throw new Error(`Asked for ${look}, got ${shown}`);
      await game.run(`document.activeElement?.blur()`);
      await game.point(4, 540);
      await game.sleep(1200);
      await game.shot(join(folder, `${name}-${look}.png`));
      const pace = await game.run(
        `new Promise((done) => { let n = 0; const from = performance.now(); const step = () => { if (++n < 60) requestAnimationFrame(step); else done(Math.round((performance.now() - from) / 59)); }; requestAnimationFrame(step); })`,
      );
      console.log(`${name} ${look}: ${pace} ms a frame`);
      if (game.problems.length > 0) throw new Error(`${name} ${look}: ${game.problems[0].slice(0, 400)}`);
    } finally {
      await game.close();
    }
  }
});
const failed = (await Promise.allSettled(jobs)).filter((r) => r.status === 'rejected');
for (const { reason } of failed) console.error(reason.message);
process.exit(failed.length ? 1 : 0);
