import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ALMOST, openGame } from './browser.mjs';

/**
 * Measures real frames against the rule that nothing may flash more than three times in a second
 * (WCAG 2.3.1). A flash is a rise and a fall of the light, each at least a tenth of full brightness.
 * The picture is cut into 48 parts, and the worst part counts, which is stricter than the rule.
 * node tools/flashes.mjs [folder] [url]
 */
const folder = process.argv[2] ?? 'screenshots';
const url = process.argv[3] ?? 'http://localhost:5173/';
mkdirSync(folder, { recursive: true });
const [COLUMNS, ROWS] = [8, 6];

const scenes = {
  scare: { flags: ALMOST, place: { view: 'door' }, spot: 'second-prop' },
  'clock-runs': { flags: { bent: true, pressure: 1 }, place: { view: 'clock' }, spot: 'pendulum' },
  candles: { flags: { bent: true, pressure: 1 }, place: { view: 'room' } },
};
const looks = (process.env.LOOKS ?? '').split(',');

function luminance(frame, work, i) {
  const file = join(work, `${i}.jpg`);
  writeFileSync(file, frame);
  return file;
}

async function measure(name, soft, look) {
  const scene = scenes[name];
  const game = await openGame(url, { ...scene, settings: { soft } });
  const work = mkdtempSync(join(tmpdir(), 'night-film-'));
  try {
    if (look) await game.run(`localStorage.setItem('hundred-years.look', ${JSON.stringify(look)})`).then(() => game.reload());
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
    frames.forEach((f, i) => {
      luminance(f.data, work, String(i).padStart(5, '0'));
    });
    const raw = execFileSync(
      'ffmpeg',
      ['-v', 'error', '-i', join(work, '%05d.jpg'), '-vf', `scale=${COLUMNS}:${ROWS}:flags=area,format=gray`, '-f', 'rawvideo', '-'],
      { maxBuffer: 1 << 28 },
    );
    const cells = COLUMNS * ROWS;
    let worst = 0;
    let largest = 0;
    for (let c = 0; c < cells; c++) {
      const turns = [];
      let [low, high, direction] = [1, 0, 0];
      frames.forEach((f, i) => {
        const v = ((raw[i * cells + c] / 255 + 0.055) / 1.055) ** 2.4;
        low = Math.min(low, v);
        high = Math.max(high, v);
        if (direction <= 0 && v - low >= 0.1) {
          turns.push(f.at);
          [direction, high] = [1, v];
        } else if (direction >= 0 && high - v >= 0.1) {
          turns.push(f.at);
          [direction, low] = [-1, v];
        }
        if (direction > 0) low = v;
        if (direction < 0) high = v;
        largest = Math.max(largest, v);
      });
      for (const t of turns) worst = Math.max(worst, turns.filter((u) => u >= t && u < t + 1).length / 2);
    }
    const length = frames.at(-1).at - frames[0].at;
    // A few frames side by side, to look at with the eye.
    const picked = Math.max(1, Math.floor(frames.length / 24));
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(work, '%05d.jpg'), '-vf', `select=not(mod(n\\,${picked})),tile=6x4`, '-frames:v', '1', join(folder, `film-${name}${soft ? '-soft' : ''}${look ? `-${look}` : ''}.jpg`)]);
    if (game.problems.length > 0) throw new Error(game.problems.join('\n'));
    const ok = worst <= 3;
    if (!ok) process.exitCode = 1;
    return `${ok ? 'ok    ' : 'FAILED'} ${name}${soft ? ', soft' : ''}${look ? `, ${look}` : ''}: at most ${worst} flashes in a second, brightest part ${largest.toFixed(2)}, ${frames.length} frames in ${length.toFixed(1)} s`;
  } catch (error) {
    process.exitCode = 1;
    return `FAILED ${name} ${error.stack}`;
  } finally {
    await game.close();
    rmSync(work, { recursive: true, force: true });
  }
}

for (const look of looks) {
  const jobs = Object.keys(scenes).flatMap((name) => (name === 'candles' ? [[name, false]] : [[name, false], [name, true]]));
  console.log((await Promise.all(jobs.map(([name, soft]) => measure(name, soft, look)))).join('\n'));
}

// An open connection to a closed browser would keep the program waiting.
process.exit();
