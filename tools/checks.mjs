import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { openGame } from './browser.mjs';

/** Smaller checks in a real browser, all at the same time. node tools/checks.mjs [folder] [url] */
const folder = process.argv[2] ?? 'screenshots';
const url = process.argv[3] ?? 'http://localhost:5173/';
mkdirSync(folder, { recursive: true });

const checks = {
  async 'keyboard only'(game) {
    await game.begin();
    await game.settle();
    const label = () => game.run('document.activeElement?.getAttribute("aria-label") ?? ""');
    const reach = async (name) => {
      for (let i = 0; i < 40; i++) {
        if ((await label()).startsWith(name)) return;
        await game.press('Tab');
      }
      throw new Error(`Tab never reached ${name}`);
    };
    await reach('Cabinet');
    await game.shot(`${folder}/check-keyboard.png`);
    await game.press('Enter');
    await game.settle();
    assert.equal((await game.state()).view, 'cabinet');
    await reach('Cabinet door');
    await game.press('Enter');
    await game.until('!running.busy');
    await game.press('Escape');
    await game.until('running.state.view === "room" && !running.busy');
    await reach('The garden door');
    await game.press('Enter');
    // Only the keyboard moves the text on here.
    for (let i = 0; i < 60 && (await game.run('running.busy')); i++) {
      await game.sleep(250);
      await game.press('Enter');
    }
    assert.deepEqual([(await game.state()).view, (await game.state()).flags.bent], ['door', true]);
    await game.press('Escape');
    await game.settle();
    assert.equal((await game.state()).view, 'room');
    await game.press('j');
    await game.until('!!document.querySelector(".journal-panel")');
    await game.press('Escape');
    await game.until('!document.querySelector(".journal-panel")');
    await game.press('h');
    await game.until('!!document.querySelector(".hotspots.reveal")');
    await game.shot(`${folder}/check-reveal.png`);
  },
  async 'saving, and going on after a reload'(game) {
    await game.begin();
    await game.settle();
    await game.spot('right-wall', 'back', 'clock', 'pendulum', 'clock-later', 'mark-before', 'right-wall-before', 'marked-stone', 'packet');
    const before = await game.state();
    await game.reload();
    await game.tap('.start .main');
    await game.until('!document.querySelector(".title-screen")');
    assert.deepEqual(await game.state(), before);
    await game.spot('back', 'clock-before', 'mark-now', 'cabinet', 'hold:key', 'cabinet-door');
    assert.equal((await game.state()).flags.cabinetOpen, true);
  },
  async 'bolts, blackout and hints'(game) {
    await game.begin();
    await game.settle();
    await game.spot('right-wall', 'bolts', 'bolts', 'bolts');
    const { view, flags } = await game.state();
    assert.deepEqual([view, flags.bolts, flags.bent], ['room', 0, true]);
    assert.equal(await game.run('running.picture.darkness'), 0);
    await game.spot('diary');
    for (let i = 0; i < 3; i++) await game.tap('.hint button');
    assert.equal((await game.state()).hints.clock, 3);
    await game.shot(`${folder}/check-hints.png`);
  },
  async 'a small window with the largest text'(game) {
    await game.shot(`${folder}/check-small-title.png`);
    await game.begin();
    await game.settle();
    await game.spot('cabinet', 'cabinet-door');
    await game.shot(`${folder}/check-small-text.png`);
    const inside = await game.run(`[...document.querySelectorAll('.line, .hud-button')].every((e) => {
      const b = e.getBoundingClientRect(); return b.width === 0 || (b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight); })`);
    assert.ok(inside, 'something is outside the window');
    const sizes = await game.run(`[...document.querySelectorAll('.hotspots [data-id], .hud-button:not([hidden])')].map((e) => {
      const b = e.getBoundingClientRect(); return Math.min(b.width, b.height); })`);
    assert.ok(Math.min(...sizes) >= 43.5, `smallest target ${Math.min(...sizes)} px`);
    await game.spot('back', 'diary');
    await game.shot(`${folder}/check-small-diary.png`);
  },
};

const small = { width: 1024, height: 576, settings: { textSize: 1.5 } };
const results = await Promise.all(
  Object.entries(checks).map(async ([name, check]) => {
    const game = await openGame(url, name.startsWith('a small') ? small : {});
    try {
      await game.until('!!document.querySelector(".title-screen .main:not(:disabled)")');
      await check(game);
      assert.deepEqual(game.problems, []);
      return `ok      ${name}`;
    } catch (error) {
      await game.shot(`${folder}/check-failed.png`).catch(() => {});
      process.exitCode = 1;
      return `FAILED  ${name}\n${error.stack}\n${game.heard.slice(-5).join('\n')}`;
    } finally {
      await game.close();
    }
  }),
);
console.log(results.join('\n'));
