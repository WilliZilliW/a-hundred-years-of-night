/**
 * What a playthrough does not show: going on after a reload, less motion, a phone on its side, and the largest text.
 *
 *     npm run dev -- --port 5180        (in another window)
 *     node tools/checks.mjs [folder for the pictures]
 */
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { openGame } from '../../../tools/browser.mjs';
import { flashesIn } from '../../../tools/film.mjs';

const folder = resolve(process.argv[2] ?? '.cache/pictures');
mkdirSync(folder, { recursive: true });
const app = 'window.__game';

async function begin(size = {}) {
  const page = await openGame(process.env.URL_OF_GAME ?? 'http://127.0.0.1:5180/', { width: 1440, height: 900, ...size });
  await page.until(`!!document.querySelector('.bigbtn') && !!${app}`);
  await page.sleep(800);
  const idle = async () => {
    const end = Date.now() + 40_000;
    while (await page.run(`${app}.engine.busy`)) {
      if (await page.run(`!!document.querySelector('.narr')`)) await page.run(`${app}.endSpeech()`);
      if (Date.now() > end) throw new Error('Still busy');
      await page.sleep(60);
    }
  };
  /** Does things in order. Not with the mouse: `play.mjs` has shown that the mouse works. */
  const act = async (...ids) => {
    for (const id of ids) {
      await page.run(`void ${app}.engine.act({ verb: 'use', a: ${JSON.stringify(id)} })`);
      await page.sleep(60);
      await idle();
    }
  };
  const start = async (text = 'Open the diary') => {
    await page.tap('.bigbtn');
    await page.until(`!!document.querySelector('.choicescreen .lines .choice')`);
    await page.run(`[...document.querySelectorAll('.choice')].find((c) => c.textContent === ${JSON.stringify(text)}).click()`);
    await page.sleep(200);
    await idle();
  };
  const diary = async () => {
    await page.run(`void ${app}.engine.act({ verb: 'use', a: 'journal' })`);
    await page.until(`!!document.querySelector('.choicescreen .lines .choice')`);
    await page.sleep(300);
  };
  return { ...page, act, start, idle, diary, shot: (name) => page.shot(resolve(folder, `${name}.png`)) };
}

const checks = {
  async 'going on after a reload'() {
    const page = await begin();
    await page.start();
    await page.act('right-wall', 'back', 'clock', 'pendulum', 'clock-later', 'mark-now');
    const facts = `JSON.stringify([${app}.engine.state.room, ${app}.engine.state.flags, ${app}.engine.state.inventory])`;
    const before = await page.run(facts);
    await page.run('location.reload()').catch(() => {});
    await page.sleep(1500);
    await page.until(`document.querySelectorAll('.bigbtn').length > 1 && !!${app}`);
    await page.sleep(800);
    await page.tap('.bigbtn:nth-child(2)');
    await page.sleep(1500);
    await page.idle();
    const after = await page.run(facts);
    if (after !== before) throw new Error(`Not the same night:\n${before}\n${after}`);
    // The light and the flames are loops, and the tool does not save those.
    const lit = `JSON.stringify([...${app}.view.ents.values()].filter((e) => e.loop).map((e) => e.id ?? '?'))`;
    const end = Date.now() + 9000;
    while (JSON.parse(await page.run(lit)).length < 3) {
      if (Date.now() > end) throw new Error(`The room stands still: ${await page.run(lit)}`);
      await page.sleep(100);
    }
    const waited = (9000 - (end - Date.now())) / 1000;
    await page.shot('after-reload');
    return [page, `the flames were still for ${waited.toFixed(1)} s`];
  },
  async 'less motion'() {
    const page = await begin();
    await page.start();
    await page.run(`${app}.settings.reduceMotion = true`);
    await page.act('right-wall', 'back', 'clock');
    const stop = await page.film({ maxWidth: 320 });
    await page.act('pendulum');
    const { worst, seconds } = flashesIn(await stop(), resolve(folder, 'film-less-motion.jpg'));
    if (worst > 3) throw new Error(`${worst} flashes in a second`);
    return [page, `at most ${worst} flashes in a second, ${seconds.toFixed(1)} s`];
  },
  async 'a phone on its side'() {
    const page = await begin({ width: 844, height: 390 });
    await page.start();
    await page.shot('phone-room');
    await page.diary();
    await page.shot('phone-diary');
    return [page, ''];
  },
  async 'the largest text'() {
    const page = await begin({ width: 1280, height: 720 });
    await page.start();
    await page.act('right-wall');
    await page.run(`(() => { ${app}.settings.textSize = 1.3; ${app}.applySettings?.(); })()`);
    await page.run(`void ${app}.engine.act({ verb: 'use', a: 'garden-door' })`);
    await page.until(`!!document.querySelector('.narr')`);
    await page.shot('large-line');
    await page.idle();
    await page.diary();
    await page.shot('large-diary');
    return [page, ''];
  },
};

const wanted = process.env.ONLY ? Object.entries(checks).filter(([name]) => name.includes(process.env.ONLY)) : Object.entries(checks);
const results = await Promise.all(
  wanted.map(async ([name, check]) => {
    try {
      const [page, note] = await check();
      const problems = page.problems;
      await page.close();
      if (problems.length) throw new Error(problems.join('\n'));
      return `ok      ${name}${note ? ` (${note})` : ''}`;
    } catch (error) {
      process.exitCode = 1;
      return `FAILED  ${name}: ${error.stack}`;
    }
  }),
);
console.log(results.join('\n'));
process.exit();
