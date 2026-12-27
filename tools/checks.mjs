import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ALMOST, EVENING, openGame } from './browser.mjs';

/** Smaller checks in a real browser, all at the same time. node tools/checks.mjs [folder] [url] */
const folder = process.argv[2] ?? 'screenshots';
const url = process.argv[3] ?? 'http://localhost:5173/';
mkdirSync(folder, { recursive: true });

/** Writes down every text in the box and how long it was there, in milliseconds. */
const watchText = (game) =>
  game.run(`window.texts = []; (function look() {
    const line = document.querySelector('.captions .line');
    const text = line.hidden ? '' : line.querySelector('.text').textContent;
    const now = performance.now();
    if (texts.at(-1)?.text !== text) texts.push({ text, from: now, ms: 0, waits: !line.querySelector('.more').hidden });
    texts.at(-1).ms = now - texts.at(-1).from;
    requestAnimationFrame(look);
  })()`);
const textsSeen = async (game) =>
  JSON.parse(await game.run('JSON.stringify(texts)')).filter((t) => t.text);
const DOOR = ['All three bolts', 'It is bending', 'And the clock has stopped'];

const checks = {
  async 'text goes on without a click'(game) {
    await game.begin();
    await game.until('!running.busy', 40_000);
    await game.tap('.hotspots [data-id="right-wall"]');
    await watchText(game);
    await game.sleep(1500);
    await game.shot(`${folder}/check-text-waits.png`);
    await game.until('!running.busy', 40_000);
    // The player is in charge in the same frame as the last text comes, so the list may be a frame behind.
    await game.until(`texts.at(-1).text.startsWith("${DOOR[2]}")`, 2000);
    const seen = (await textsSeen(game)).slice(-3);
    assert.deepEqual(seen.map((t, i) => t.text.startsWith(DOOR[i])), [true, true, true]);
    assert.deepEqual(seen.map((t) => t.waits), [true, true, false]);
    for (const { text, ms } of seen.slice(0, 2)) assert.ok(ms > 1400 + 60 * text.length, `${ms} ms: ${text}`);
    await game.sleep(500);
    await game.tap('.captions .line');
    assert.equal(await game.run('document.querySelector(".captions .line").hidden'), true);
    assert.equal((await game.state()).view, 'door');
  },
  async 'text waits if the player wants that'(game) {
    await game.begin();
    await game.settle();
    await game.tap('.hotspots [data-id="right-wall"]');
    const text = () => game.run('document.querySelector(".captions .line .text").textContent');
    await game.until(`document.querySelector(".captions .line .text").textContent.startsWith("${DOOR[0]}")`);
    await game.sleep(8000);
    assert.ok((await text()).startsWith(DOOR[0]));
    assert.equal(await game.run('running.busy'), true);
    // The window is higher than the picture, so this is on the black bar.
    await game.click(6, 6);
    await game.until(`document.querySelector(".captions .line .text").textContent.startsWith("${DOOR[1]}")`);
  },
  async 'hurried clicks skip no text'(game) {
    await game.begin();
    await game.settle();
    await watchText(game);
    const [x, y] = await game.run(`(() => { const b = document.querySelector('[data-id="right-wall"]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
    for (const end = Date.now() + 1500; Date.now() < end; await game.sleep(90)) await game.click(x, y);
    await game.settle();
    const seen = (await textsSeen(game)).filter((t) => DOOR.some((d) => t.text.startsWith(d)));
    assert.equal(seen.length, 3);
    for (const { text, ms } of seen.slice(0, 2)) assert.ok(ms > 300, `${ms} ms: ${text}`);
    assert.ok(seen[1].from - seen[0].from > 1000, 'the door was not seen to bend');
  },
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
  async 'what happens does not look like a reply'(game) {
    await game.begin();
    await game.settle();
    await game.spot('right-wall', 'back', 'clock');
    const line = () =>
      game.run(`(() => { const l = document.querySelector('.captions .line'); const s = document.querySelector('.stage').getBoundingClientRect();
        return { on: !l.hidden, apart: l.classList.contains('apart'), text: l.innerText, box: getComputedStyle(l).backgroundColor,
          covers: (l.getBoundingClientRect().bottom - s.top) / s.height }; })()`);
    await game.tap('.hotspots [data-id="hands-now"]');
    await game.until('!document.querySelector(".captions .line").hidden');
    const reply = await line();
    assert.ok(!reply.apart && reply.text.includes('It only wants starting'), JSON.stringify(reply));
    await game.settle();
    await game.tap('.hotspots [data-id="pendulum"]');
    await game.until('!!document.querySelector(".line.apart:not([hidden])")');
    await game.sleep(600);
    const event = await line();
    assert.ok(event.on && event.box !== reply.box, JSON.stringify({ reply, event }));
    assert.ok(event.covers < 0.17, `The text reaches ${event.covers} of the height`);
  },
  async 'a double click opens the diary and leaves it open'(game) {
    await game.begin();
    await game.settle();
    const [x, y] = await game.run(`(() => { const b = document.querySelector('[data-id="diary"]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
    const open = () => game.run('!!document.querySelector(".journal-panel")');
    for (const between of [60, 120, 200]) {
      await game.click(x, y);
      await game.sleep(between);
      await game.click(x, y);
      await game.sleep(500);
      assert.equal(await open(), true, `closed by a second click after ${between} ms`);
      // Later a click beside the pages closes it.
      await game.click(6, 6);
      await game.sleep(300);
      assert.equal(await open(), false);
    }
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
  async 'the page turns to the second evening'(game) {
    await game.begin();
    await game.settle();
    await game.spot('diary');
    await game.tap('.journal-panel .main');
    await game.until('!!document.querySelector(".chapter-card")');
    await game.sleep(1100);
    await game.shot(`${folder}/check-chapter-card.png`);
    await game.settle(40_000);
    assert.equal(await game.run('!!document.querySelector(".chapter-card")'), false);
    const evening = await game.state();
    assert.deepEqual([evening.flags.chapter, evening.view, evening.items], [2, 'room', []]);
    assert.equal(await game.run('running.picture.darkness'), 0);
    await game.reload();
    await game.tap('.start .main');
    await game.until('!document.querySelector(".title-screen")');
    assert.deepEqual(await game.state(), evening);
  },
  async 'a talk through the door, by keyboard, and going on after a reload'(game) {
    await game.begin();
    await game.settle();
    await game.spot('knock');
    const options = () => game.run(`[...document.querySelectorAll('.options button')].map((b) => b.textContent)`);
    const first = await options();
    assert.ok(first.length >= 3, first.join(' | '));
    await game.shot(`${folder}/check-talk.png`);
    const inside = await game.run(`[...document.querySelectorAll('.options button')].every((e) => {
      const b = e.getBoundingClientRect(); return b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight; })`);
    assert.ok(inside, 'an answer is outside the window');
    const before = await game.state();
    await game.reload();
    await game.tap('.start .main');
    await game.until('!document.querySelector(".title-screen")');
    assert.deepEqual(await game.state(), before);
    await game.until(`document.querySelectorAll('.options button').length === ${first.length}`);
    // The first answer has the focus, so Enter picks it.
    await game.press('Enter');
    for (let i = 0; i < 60 && (await game.run('running.busy')); i++) {
      await game.sleep(200);
      await game.press('Enter');
    }
    assert.equal((await game.state()).flags.barMet, true);
  },
  async 'the kitchen in a small window with the largest text'(game) {
    await game.begin();
    await game.settle();
    const sizes = await game.run(`[...document.querySelectorAll('.hotspots [data-id], .hud-button:not([hidden])')].map((e) => {
      const b = e.getBoundingClientRect(); return [e.dataset.id ?? e.className, Math.min(b.width, b.height)]; })`);
    assert.deepEqual(sizes.filter(([, size]) => size < 43.5), []);
    await game.spot('hester');
    await game.shot(`${folder}/check-small-talk.png`);
    const inside = await game.run(`[...document.querySelectorAll('.line, .options button')].every((e) => {
      const b = e.getBoundingClientRect(); return b.width === 0 || (b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight); })`);
    assert.ok(inside, 'something is outside the window');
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

const below = { ...EVENING, kitchenMet: true, bolted: true };
const windows = {
  'the page turns to the second evening': { flags: { ...ALMOST, braced: 3, pressure: 5, written: true } },
  'a talk through the door, by keyboard, and going on after a reload': { flags: below, place: { view: 'butterydoor' } },
  'the kitchen in a small window with the largest text': {
    width: 1024,
    height: 576,
    settings: { textSize: 1.5 },
    flags: { ...below, dayKnown: true, lead: 'spent', ladle: 'spent', pencil: 'used', hesterOut: true },
    place: { view: 'kitchen' },
  },
  'a small window with the largest text': { width: 1024, height: 576, settings: { textSize: 1.5 } },
  'text waits if the player wants that': { width: 1200, height: 900, settings: { autoText: false } },
};
/** `CHECKS=page,talk` runs only those with one of the words in their name. */
const words = process.env.CHECKS?.split(',') ?? [''];
const results = await Promise.all(
  Object.entries(checks).filter(([name]) => words.some((w) => name.includes(w))).map(async ([name, check]) => {
    const game = await openGame(url, windows[name] ?? {});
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
