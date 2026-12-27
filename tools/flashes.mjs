import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ALMOST, openGame } from './browser.mjs';
import { flashesIn } from './film.mjs';

/**
 * Measures real frames against the rule that nothing may flash more than three times in a second.
 * node tools/flashes.mjs [folder] [url]
 */
const folder = process.argv[2] ?? 'screenshots';
const url = process.argv[3] ?? 'http://localhost:5173/';
mkdirSync(folder, { recursive: true });

const scenes = {
  scare: { flags: ALMOST, place: { view: 'door' }, spot: 'second-prop' },
  'clock-runs': { flags: { bent: true, pressure: 1 }, place: { view: 'clock' }, spot: 'pendulum' },
  candles: { flags: { bent: true, pressure: 1 }, place: { view: 'room' } },
};
const looks = (process.env.LOOKS ?? '').split(',');
/** `SCENES=clock-runs` measures only some of them. */
const wanted = process.env.SCENES?.split(',') ?? Object.keys(scenes);

async function measure(name, soft, look) {
  const scene = scenes[name];
  const game = await openGame(url, { ...scene, settings: { soft }, look });
  try {
    await game.until('!!document.querySelector(".title-screen .main:not(:disabled)")');
    await game.begin();
    await game.sleep(700);
    const stop = await game.film({ maxWidth: 320 });
    if (scene.spot) {
      await game.tap(`.hotspots [data-id="${scene.spot}"]`);
      // The text is moved on, but the show itself is never skipped.
      const end = Date.now() + 30_000;
      while (Date.now() < end && (await game.run('running.busy'))) {
        if (await game.run(`!!document.querySelector('.line:not([hidden]) .more:not([hidden])')`)) await game.press('Enter');
        await game.sleep(120);
      }
    } else await game.sleep(8000);
    const frames = await stop();
    if (scene.spot && (await game.run('running.busy'))) throw new Error('The scene did not come to its end');
    const sheet = join(folder, `film-${name}${soft ? '-soft' : ''}${look ? `-${look}` : ''}.jpg`);
    const { worst, largest, seconds } = flashesIn(frames, sheet);
    if (game.problems.length > 0) throw new Error(game.problems.join('\n'));
    const ok = worst <= 3;
    if (!ok) process.exitCode = 1;
    return `${ok ? 'ok    ' : 'FAILED'} ${name}${soft ? ', soft' : ''}${look ? `, ${look}` : ''}: at most ${worst} flashes in a second, brightest part ${largest.toFixed(2)}, ${frames.length} frames in ${seconds.toFixed(1)} s`;
  } catch (error) {
    process.exitCode = 1;
    return `FAILED ${name} ${error.stack}`;
  } finally {
    await game.close();
  }
}

for (const look of looks) {
  const jobs = wanted.flatMap((name) => (name === 'candles' ? [[name, false]] : [[name, false], [name, true]]));
  console.log((await Promise.all(jobs.map(([name, soft]) => measure(name, soft, look)))).join('\n'));
}

// An open connection to a closed browser would keep the program waiting.
process.exit();
