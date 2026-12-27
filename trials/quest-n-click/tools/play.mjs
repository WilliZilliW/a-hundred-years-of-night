/**
 * Plays the trial from the first page to the last in a real browser, with a real mouse, and takes pictures.
 *
 *     npm run dev -- --port 5180        (in another window)
 *     node tools/play.mjs [folder for the pictures] [--soft] [--size=1440x900]
 */
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { openGame } from '../../../tools/browser.mjs';
import { flashesIn } from '../../../tools/film.mjs';

const args = process.argv.slice(2);
const folder = resolve(args.find((a) => !a.startsWith('--')) ?? '.cache/pictures');
const soft = args.includes('--soft');
const [width, height] = (args.find((a) => a.startsWith('--size='))?.slice(7) ?? '1440x900').split('x').map(Number);
mkdirSync(folder, { recursive: true });

const page = await openGame(process.env.URL_OF_GAME ?? 'http://127.0.0.1:5180/', { width, height });
const { run, until, sleep, click, tap } = page;
const app = 'window.__game';
const said = [];

/** Reads what is on the screen, and moves the text on, until the player is in charge again. */
async function settle(ms = 40_000) {
  const end = Date.now() + ms;
  let last = '';
  for (;;) {
    const [line, busy, choosing] = JSON.parse(
      await run(`JSON.stringify([
        [...(document.querySelector('.narr')?.childNodes ?? [])].filter((n) => n.nodeType === 3).map((n) => n.data).join(''),
        ${app}.engine.busy, !!document.querySelector('.choicescreen')])`),
    );
    if (line && line !== last) said.push(line);
    last = line;
    if (choosing || !busy) return;
    if (Date.now() > end) throw new Error(`Still busy after ${ms} ms: ${line}`);
    if (line) await click(width / 2, 40);
    await sleep(60);
  }
}

/** A point of a place that really leads to it, in window coordinates. */
async function find(id) {
  const at = await run(`(() => {
    const { view, scene } = ${app};
    const b = scene.getBoundingClientRect();
    let best = null;
    for (let y = 4; y < 400; y += 6) for (let x = 4; x < 640; x += 6)
      if (view.hit([x, y]) === ${JSON.stringify(id)}) (best ??= []).push([x, y]);
    if (!best) return null;
    const [x, y] = best[best.length >> 1];
    return [b.x + (x / 640) * b.width, b.y + (y / 400) * b.height, best.length];
  })()`);
  if (!at) throw new Error(`Nothing to click for ${id} in ${await run(`${app}.engine.state.room`)}`);
  return at;
}

let shots = 0;
const shot = (name) => page.shot(resolve(folder, `${String(++shots).padStart(2, '0')}-${name}.png`));

async function spot(...ids) {
  for (const id of ids) {
    said.push(`> ${id}`);
    const [x, y] = await find(id);
    await click(x, y);
    await sleep(50);
    await settle();
  }
}
const slot = (id) =>
  run(`(() => {
    const i = ${app}.items.indexOf(${JSON.stringify(id)});
    const b = document.querySelectorAll('.slot')[i]?.getBoundingClientRect();
    return b && [b.x + b.width / 2, b.y + b.height / 2];
  })()`);
async function use(item, id) {
  await click(...(await slot(item)));
  await sleep(50);
  await spot(id);
}
/** Clicks an answer on the page by its text. */
async function answer(text) {
  said.push(`> "${text}"`);
  const n = await run(
    `[...document.querySelectorAll('.choicescreen .choice')].findIndex((c) => c.textContent.startsWith(${JSON.stringify(text)}))`,
  );
  if (n < 0) throw new Error(`No such answer: ${text}`);
  await tap(`.choicescreen .lines .choice:nth-child(${n + 1})`);
  await sleep(150);
  await settle();
}
async function openDiary() {
  const at = await slot('journal');
  await click(...at);
  await sleep(400);
  await click(...at);
  await until(`!!document.querySelector('.choicescreen .lines .choice')`);
  await sleep(300);
}
/** Films what follows a click, and counts how often the light flashes. */
async function filmed(name, id) {
  const stop = await page.film({ maxWidth: 480 });
  await spot(id);
  const { worst, seconds } = flashesIn(await stop(), resolve(folder, `film-${name}.jpg`));
  console.log(`${worst <= 3 ? 'ok' : 'FAILED'}: ${name}, at most ${worst} flashes in a second, ${seconds.toFixed(1)} s`);
  if (worst > 3) process.exitCode = 1;
}
async function hint(topic) {
  await openDiary();
  await answer(topic);
  await until(`!!document.querySelector('.choicescreen .lines .choice')`);
}

try {
  await until(`!!document.querySelector('.bigbtn') && !!${app}`);
  await sleep(1500);
  await shot('title');
  await run(`document.fonts.ready.then(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family).join())`).then(
    (f) => console.log('fonts:', f),
  );
  await tap('.bigbtn');
  await until(`!!document.querySelector('.choicescreen .lines .choice')`);
  await sleep(500);
  await shot('warning');
  await answer(soft ? 'Open it, with gentler scares' : 'Open the diary');
  await sleep(600);
  await shot('room-now');
  const [cx, cy] = await find('cabinet');
  await page.point(cx, cy);
  await sleep(200);
  await shot('room-now-hover');
  await spot('candles', 'right-wall');
  await shot('door-now-bent');
  await spot('garden-door', 'back', 'armchair');
  await hint('Everything slides');
  await shot('diary-hint');
  await answer('Everything slides');
  await until(`!!document.querySelector('.choicescreen .lines .choice')`);
  await shot('diary-hint-2');
  await answer('Close the diary');
  await spot('cabinet');
  await shot('cabinet-now');
  await spot('cabinet-door', 'back', 'clock');
  await shot('clock-now-stopped');
  await filmed('clock-runs', 'pendulum');
  await shot('room-later');
  await spot('right-wall-later', 'hollow');
  await shot('door-later');
  await spot('back', 'clock-later', 'mark-before');
  await shot('room-before');
  await spot('right-wall-before');
  await shot('door-before');
  await spot('dressed-stone');
  await use('stop', 'gap');
  await spot('marked-stone', 'packet');
  await shot('door-before-done');
  await spot('back', 'niche-far');
  await shot('cabinet-before');
  await spot('back', 'clock-before', 'mark-now');
  await shot('room-now-later');
  await spot('cabinet');
  await use('key', 'cabinet-door');
  await shot('cabinet-open');
  await spot('planks');
  await shot('cabinet-planks');
  await spot('back', 'right-wall');
  await use('timber', 'garden-door');
  await shot('door-boards');
  await spot('first-prop');
  await shot('door-first-prop');
  await filmed('second-prop', 'second-prop');
  await shot('door-held');
  await openDiary();
  await shot('diary-write');
  await answer('Write the page');
  await until(`!!document.querySelector('.choicescreen .lines .choice')`);
  await sleep(300);
  await shot('last-page');
  await answer('Close the diary');
  await sleep(4000);
  await shot('credits');
  console.log(said.join('\n'));
  console.log(JSON.stringify(await run(`({ done: ${app}.engine.state.done, room: ${app}.engine.state.room })`)));
} catch (error) {
  await shot('stuck');
  console.log(said.slice(-12).join('\n'));
  console.error(error);
  process.exitCode = 1;
} finally {
  console.log('problems:', page.problems);
  await page.close();
}
