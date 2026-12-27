import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ALMOST, EVENING, openGame } from './browser.mjs';

/**
 * Takes pictures of the game in every view and time.
 * node tools/views.mjs [folder] [scene,scene*] [url]
 */
const [folder = 'screenshots', wanted, url = 'http://localhost:5173/'] = process.argv.slice(2);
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

const below = { ...EVENING, kitchenMet: true, bolted: true };
const mended = { ...below, dayKnown: true, barSeen: true, lead: 'spent', ladle: 'spent', pencil: 'used' };
const together = { ...mended, hesterOut: true, tea: true };
const kitchen = { now: ['kitchen', 'butterydoor', 'backdoor', 'whitewall'], before: ['kitchen', 'backdoor', 'whitewall', 'buttery'], later: ['kitchen', 'whitewall', 'buttery'] };
for (const [variant, views] of Object.entries(kitchen))
  for (const view of views) {
    scenes[`${view}-${variant}`] = { flags: below, place: { view, variant } };
    scenes[`${view}-${variant}-mended`] = { flags: mended, place: { view, variant } };
    scenes[`${view}-${variant}-together`] = { flags: together, place: { view, variant } };
  }
scenes['kitchen-now-first'] = { flags: { ...EVENING, kitchenMet: true }, place: { view: 'kitchen' } };
scenes['backdoor-now-first'] = { flags: { ...EVENING, kitchenMet: true }, place: { view: 'backdoor' } };
scenes['butterydoor-now-barred'] = { flags: { ...together, barred: true }, place: { view: 'butterydoor' } };
scenes['kitchen-now-voice'] = { flags: { ...together, barred: true, voice: 'asked' }, place: { view: 'kitchen' } };

const matches = (name) => wanted.split(',').some((w) => (w.endsWith('*') ? name.startsWith(w.slice(0, -1)) : name === w));
const names = Object.keys(scenes).filter((name) => !wanted || matches(name));
// Four browsers share the work.
const jobs = [0, 1, 2, 3].map(async (worker) => {
  for (const name of names.filter((_, i) => i % 4 === worker)) {
    const game = await openGame(url, scenes[name]);
    try {
      await game.until('!!document.querySelector(".title-screen .main:not(:disabled)")');
      await game.begin();
      await game.run(`document.activeElement?.blur()`);
      await game.point(4, 540);
      await game.sleep(1200);
      await game.shot(join(folder, `${name}.png`));
      const pace = await game.run(
        `new Promise((done) => { let n = 0; const from = performance.now(); const step = () => { if (++n < 60) requestAnimationFrame(step); else done(Math.round((performance.now() - from) / 59)); }; requestAnimationFrame(step); })`,
      );
      console.log(`${name}: ${pace} ms a frame`);
      if (game.problems.length > 0) throw new Error(`${name}: ${game.problems[0].slice(0, 400)}`);
    } finally {
      await game.close();
    }
  }
});
const failed = (await Promise.allSettled(jobs)).filter((r) => r.status === 'rejected');
for (const { reason } of failed) console.error(reason.message);
process.exit(failed.length ? 1 : 0);
