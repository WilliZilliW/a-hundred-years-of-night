import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ALMOST, EIGHTH, ELEVENTH, EVENING, FIFTH, FOURTH, inTurns, LAST, MIST, NIGHTS, NINTH, openGame, SEVENTH, SIXTH, STEPS, TENTH, THERE, THIRD, UNDER, YEARS } from './browser.mjs';

/**
 * Smaller checks in a real browser, all at the same time. node tools/checks.mjs [folder] [url]
 *
 * They are about this game. The engine checks its own parts in a test room: node src/engine/tools/checks.mjs
 */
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

/** Never presses Enter once the player is in charge again: that would do the same thing a second time. */
async function enterUntilFree(game, tries = 60) {
  for (let i = 0; i < tries; i++) {
    await game.sleep(200);
    if (!(await game.run('running.busy'))) return;
    await game.press('Enter');
  }
  throw new Error('The player never got in charge again');
}

/** A long scene can be skipped whole, and then everything is as it would be after a reload. */
const skips = (spot, answer) => async (game) => {
  await game.begin();
  await game.settle();
  await game.tap(`.hotspots [data-id="${spot}"]`);
  const shows = (what) => game.run(`(() => { const e = document.querySelector('${what}'); return !!e && !e.hidden && getComputedStyle(e).opacity > 0.9; })()`);
  let answered = answer === undefined;
  for (const end = Date.now() + 60_000; !(await shows('.skip')) && Date.now() < end; await game.sleep(200)) {
    if (!answered && (await shows(`.options button:nth-child(${answer + 1})`))) {
      await game.sleep(400);
      await game.tap(`.options button:nth-child(${answer + 1})`);
      answered = true;
    } else if (await shows('.captions .line .more')) await game.press('Enter');
  }
  assert.ok(await shows('.skip'), 'The scene could not be skipped');
  await game.tap('.skip');
  await game.until('!running.busy', 15_000);
  await game.sleep(1200);
  const now = async () => ({
    state: await game.state(),
    picture: await game.run('running.picture.current.key'),
    dark: await game.run('running.picture.darkness'),
    taken: await game.run('!!document.querySelector(".cursor.taken")'),
    hands: await game.run('document.documentElement.className'),
  });
  const after = await now();
  await game.shot(`${folder}/check-skipped-${spot}.png`);
  assert.deepEqual([after.dark, after.taken], [0, false]);
  await game.reload();
  await game.tap('.start .main');
  await game.until('!document.querySelector(".title-screen")');
  await game.settle();
  assert.deepEqual(await now(), after);
};

/** Whoever has written a page can turn it, and the new one is saved at once. */
const turnsTo = (chapter, view = 'room', items = []) => async (game) => {
  await game.begin();
  await game.settle();
  // The book lies on the table of the study. Anywhere else, and once the table is under the mist, it is only a key away.
  if (await game.run(`!!document.querySelector('.hotspots [data-id="diary"]')`)) await game.spot('diary');
  else await game.press('j');
  await game.tap('.journal-panel .main');
  await game.until('!!document.querySelector(".chapter-card")');
  await game.sleep(1100);
  await game.shot(`${folder}/check-card-${chapter}.png`);
  await game.settle(40_000);
  assert.equal(await game.run('!!document.querySelector(".chapter-card")'), false);
  const evening = await game.state();
  assert.deepEqual([evening.flags.chapter, evening.view, evening.items], [chapter, view, items]);
  assert.equal(await game.run('running.picture.darkness'), 0);
  await game.reload();
  await game.tap('.start .main');
  await game.until('!document.querySelector(".title-screen")');
  assert.deepEqual(await game.state(), evening);
};

/** Everything can be hit and read in the smallest window. `views`: what is clicked on the way to each of them. */
/** How bright the brightest part of the picture is, from 0 to 1. The text and the buttons are below what is looked at. */
async function brightest(game) {
  const shot = (await game.shot(undefined, 'jpeg')).toString('base64');
  return game.run(`(async () => {
    const image = new Image();
    image.src = 'data:image/jpeg;base64,${shot}';
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 18;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, 32, 18);
    const { data } = ctx.getImageData(0, 0, 32, 11);
    let most = 0;
    for (let i = 0; i < data.length; i += 4) most = Math.max(most, (data[i] + data[i + 1] + data[i + 2]) / 765);
    return most;
  })()`);
}
/** A place whose pictures did not come is black, and everything else in it still works. */
const isThere = async (game) => {
  const light = await brightest(game);
  assert.ok(light > 0.1, `there is no picture, only ${light.toFixed(3)}`);
};

const smallWindow = (picture, views, tapped) => async (game) => {
  await game.begin();
  await game.settle();
  for (const [view, way] of Object.entries(views)) {
    if (way.length > 0) await game.spot(...way);
    assert.equal((await game.state()).view, view);
    const sizes = await game.run(`[...document.querySelectorAll('.hotspots [data-id], .hud-button:not([hidden])')].map((e) => {
      const b = e.getBoundingClientRect(); return [e.dataset.id ?? e.className, Math.min(b.width, b.height)]; })`);
    assert.deepEqual(sizes.filter(([, size]) => size < 43.5), [], view);
  }
  await game.tap(`.hotspots [data-id="${tapped}"]`);
  await game.sleep(900);
  await game.shot(`${folder}/check-${picture}-small.png`);
  await isThere(game);
  const inside = await game.run(`[...document.querySelectorAll('.line, .hud-button')].every((e) => {
    const b = e.getBoundingClientRect(); return b.width === 0 || (b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight); })`);
  assert.ok(inside, 'something is outside the window');
};

const checks = {
  async 'a place is there even if one comes before its pictures'(game) {
    await game.begin();
    await game.settle();
    await game.spot('last-old-door');
    assert.equal((await game.state()).view, 'olddoor');
    await game.sleep(600);
    await game.shot(`${folder}/check-early.png`);
    await isThere(game);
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
    await enterUntilFree(game);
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
  async 'the setting that the warning names is in sight at the start'(game) {
    await game.until(`!document.querySelector('.start .main:last-of-type')?.disabled && !!window.running`);
    const { warned, bottom, start } = await game.run(`(() => {
      const name = /\u201c(.+?)\u201d/.exec(document.querySelector('.warnings').textContent)[1];
      const row = [...document.querySelectorAll('.title-screen label')].find((l) => l.textContent.startsWith(name));
      return { warned: !!row, bottom: row?.getBoundingClientRect().bottom, start: document.querySelector('.start').getBoundingClientRect().top };
    })()`);
    assert.ok(warned, 'There is no setting of that name');
    assert.ok(bottom <= start, `It ends at ${bottom}, and the button begins at ${start}`);
    await game.shot(`${folder}/check-title.png`);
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
    // What he says first waits to be read.
    for (const end = Date.now() + 40_000; !(await line()).apart && Date.now() < end; ) {
      if (await game.run(`!!document.querySelector('.line:not([hidden]) .more:not([hidden])')`)) await game.press('Enter');
      await game.sleep(150);
    }
    await game.sleep(600);
    const event = await line();
    assert.ok(event.on && event.box !== reply.box, JSON.stringify({ reply, event }));
    assert.ok(event.covers < 0.17, `The text reaches ${event.covers} of the height`);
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
  'the page turns to the second evening': turnsTo(2),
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
    await enterUntilFree(game);
    assert.equal((await game.state()).flags.barMet, true);
  },
  'the page turns to the third evening': turnsTo(3),
  'the page turns to the fourth evening': turnsTo(4),
  'the page turns to the fifth': turnsTo(5, 'edge', ['rope', 'candles']),
  'the other book is opened': turnsTo(6, 'hers'),
  'the page turns to the mist': turnsTo(7, 'room'),
  'the page turns to eleven o\u2019clock': turnsTo(8, 'room'),
  'the page turns to no date at all': turnsTo(9, 'gfront'),
  'the other house in a small window with the largest text': smallWindow('gfront', { gfront: [] }, 'beast'),
  'her stone room in a small window with the largest text': smallWindow('ghers', { ghers: [] }, 'there-sampler'),
  'the morning after in a small window with the largest text': smallWindow('dawn', { dawn: [] }, 'dawn-clock'),
  async 'the other house by keyboard, going on after a reload'(game) {
    await game.begin();
    await game.settle();
    const label = () => game.run('document.activeElement?.getAttribute("aria-label") ?? ""');
    for (let i = 0; i < 40 && !(await label()).startsWith('The door to the passage'); i++) await game.press('Tab');
    assert.ok((await label()).startsWith('The door to the passage'), 'Tab never reached the door');
    await game.press('Enter');
    // What is said first waits to be read.
    const answers = () => game.run('document.querySelectorAll(".options button").length');
    for (const end = Date.now() + 40_000; (await answers()) === 0 && Date.now() < end; await game.sleep(400))
      if (await game.run(`!!document.querySelector('.line:not([hidden]) .more:not([hidden])')`)) await game.press('Enter');
    assert.ok((await answers()) > 3, 'Nobody asks anything');
    await game.sleep(400);
    // The fourth answer is the latch.
    for (let i = 0; i < 3; i++) await game.press('Tab');
    await game.shot(`${folder}/check-latch.png`);
    await game.press('Enter');
    await enterUntilFree(game);
    const before = await game.state();
    assert.equal(before.flags.greenDoor, 'open');
    await game.reload();
    await game.tap('.start .main');
    await game.until('!document.querySelector(".title-screen")');
    assert.deepEqual(await game.state(), before);
  },
  'the page turns to the evening before the 20th': turnsTo(10, 'room'),
  'the grey room in a small window with the largest text': smallWindow('grey', { grey: [] }, 'grey-clock'),
  'the kitchen on the 20th in a small window with the largest text': smallWindow('daykitchen', { daykitchen: [] }, 'day-dresser'),
  async 'the hand can not be stopped, and is given back'(game) {
    await game.begin();
    await game.settle();
    const hand = () => game.run('!!document.querySelector(".cursor.taken")');
    assert.equal(await hand(), false);
    await game.run('document.querySelector(\'[data-id="eve-chair"]\').focus()');
    await game.press('Enter');
    for (const end = Date.now() + 60_000; !(await hand()) && Date.now() < end; await game.sleep(300)) await game.press('Enter');
    assert.ok(await hand(), 'The hand never came');
    const where = () =>
      game.run(`(() => { const b = document.querySelector('.cursor.taken').getBoundingClientRect(); return [b.x, b.y]; })()`);
    // Whoever pulls gets a little of it, and whoever does not press anything loses nothing.
    const before = await where();
    for (let i = 0; i < 8; i++) await game.point(300 + i * 90, 300 + i * 30);
    assert.notDeepEqual(await where(), before);
    await game.shot(`${folder}/check-the-hand.png`);
    await enterUntilFree(game, 400);
    const { flags, view } = await game.state();
    assert.deepEqual([view, flags.steps, flags.undone], ['door', 'standing', 6]);
    assert.equal(await hand(), false);
    assert.equal(await game.run('running.picture.darkness'), 0);
    assert.notEqual(await game.run('document.querySelector(".cursor").style.visibility'), 'hidden');
  },
  async 'the knot by keyboard, going on after a reload'(game) {
    await game.begin();
    await game.settle();
    const label = () => game.run('document.activeElement?.getAttribute("aria-label") ?? ""');
    const reach = async (name) => {
      for (let i = 0; i < 40 && !(await label()).includes(name); i++) await game.press('Tab');
      assert.ok((await label()).includes(name), `Tab never reached ${name}`);
      await game.press('Enter');
      await enterUntilFree(game);
    };
    await reach('clothes-line');
    await reach('My chair');
    const before = await game.state();
    assert.equal(before.flags.line, 'chair');
    await game.reload();
    await game.tap('.start .main');
    await game.until('!document.querySelector(".title-screen")');
    assert.deepEqual(await game.state(), before);
  },
  'the page turns to the last evening': turnsTo(11, 'room'),
  'the last evening in a small window with the largest text': smallWindow('last-evening', { room: [], olddoor: ['last-old-door'] }, 'old-stone'),
  'the great lock in a small window with the largest text': smallWindow('lock', { lock: [] }, 'lock-iron'),
  'the first page in a small window with the largest text': smallWindow('first-page', { first: [] }, 'gap-door'),
  'the last page in a small window with the largest text': smallWindow('last-page', { page: [] }, 'his-half'),
  'the ruin in a small window with the largest text': smallWindow('ruin', { ruin: [] }, 'ruin-wall'),
  'the same ruin in a small window with the largest text': smallWindow('ruin-after', { ruinafter: [] }, 'after-wall'),
  'the first journey can be skipped': skips('pendulum'),
  'the sight of everything at once can be skipped': skips('there-crank'),
  'what the hand does can be skipped': skips('eve-chair'),
  'the second night can be skipped': skips('grey-chair'),
  'the props can be skipped as they give way': skips('my-half', 0),
  async 'a new game begins with a book, by keyboard, going on after a reload'(game) {
    await game.begin();
    await game.settle();
    const label = () => game.run('document.activeElement?.getAttribute("aria-label") ?? ""');
    const reach = async (name) => {
      for (let i = 0; i < 40 && (await label()) !== name; i++) await game.press('Tab');
      assert.equal(await label(), name);
      // A key that is pressed twice in a third of a second counts once.
      await game.sleep(400);
      await game.press('Enter');
      await enterUntilFree(game, 200);
    };
    const hands = () => game.run(`[...document.documentElement.classList].filter((c) => ['reader', 'my-page', 'his-answers'].includes(c)).join(' ')`);
    assert.equal(await hands(), 'reader my-page');
    await game.press('j');
    await game.until('!!document.querySelector(".journal-panel")');
    await game.sleep(300);
    assert.match(await game.run('document.querySelector(".journal-panel").textContent'), /I make a note of what I might do/);
    await game.shot(`${folder}/check-my-notebook.png`);
    await game.press('Escape');
    await reach('A stone on a stone');
    const before = await game.state();
    assert.deepEqual([before.view, before.flags.lifted], ['ruin', 1]);
    await game.reload();
    await game.tap('.start .main');
    await game.until('!document.querySelector(".title-screen")');
    assert.deepEqual(await game.state(), before);
    await reach('A flat stone');
    await reach('A book');
    const { view, flags } = await game.state();
    assert.deepEqual([view, flags.chapter, flags.bent], ['room', 1, false]);
    assert.equal(await hands(), '');
    assert.equal(await game.run('running.picture.darkness'), 0);
  },
  async 'the two have changed places in the book'(game) {
    await game.begin();
    await game.settle();
    const font = (what) => game.run(`getComputedStyle(document.querySelector('${what}')).fontFamily.split(',')[0]`);
    await game.tap('.hotspots [data-id="last-shelf"]');
    await game.sleep(500);
    assert.match(await font('.captions .line'), /Nothing You Could Do/);
    await game.press('j');
    await game.until('!!document.querySelector(".journal-panel")');
    await game.tap('.hint button');
    await game.sleep(300);
    assert.match(await font('.book .page'), /Nothing You Could Do/);
    assert.match(await font('.book .hint p'), /La Belle Aurore/);
    await game.shot(`${folder}/check-he-answers.png`);
  },
  async 'the book can be shut in the end, and opened again'(game) {
    await game.begin();
    await game.settle();
    await game.spot('after-diary');
    await game.until('!!document.querySelector(".journal-panel")');
    await game.sleep(400);
    await game.shot(`${folder}/check-the-end.png`);
    await game.press('Escape');
    await game.until('!document.querySelector(".journal-panel")');
    assert.deepEqual([(await game.state()).view, (await game.state()).flags.last], ['first', 'end']);
    await game.press('j');
    await game.tap('.journal-panel .main');
    await game.sleep(2600);
    await game.until('!!document.querySelector(".title-screen .main:not(:disabled)")');
    await game.tap('.start .main');
    await game.until('!document.querySelector(".title-screen")');
    assert.deepEqual([(await game.state()).view, (await game.state()).flags.last], ['first', 'end']);
  },
  'the running room in a small window with the largest text': smallWindow('run', { run: [] }, 'run-hearth'),
  'the kitchen by day in a small window with the largest text': smallWindow('runkitchen', { runkitchen: [] }, 'below-hearth'),
  'the mist in a small window with the largest text': smallWindow('room', { room: [] }, 'mist-clock'),
  'the shore in a small window with the largest text': smallWindow('sea', { sea: [] }, 'shore-clock'),
  'the torn leaf in a small window with the largest text': smallWindow('leaves', { leaves: [] }, 'strip-1'),
  async 'the torn leaf by keyboard, going on after a reload'(game) {
    await game.begin();
    await game.settle();
    const label = () => game.run('document.activeElement?.getAttribute("aria-label") ?? ""');
    const reach = async (name) => {
      for (let i = 0; i < 40 && !(await label()).includes(name); i++) await game.press('Tab');
      assert.ok((await label()).includes(name), `Tab never reached ${name}`);
      await game.press('Enter');
      await enterUntilFree(game);
    };
    const labels = await game.run(`[...document.querySelectorAll('.hotspots [data-id]')].map((b) => b.getAttribute('aria-label'))`);
    assert.equal(new Set(labels).size, labels.length, `Two of these sound the same: ${labels.join(' | ')}`);
    await reach(labels.find((text) => text.startsWith('\u201c')));
    assert.ok((await game.state()).items.includes('leaf'));
    const before = await game.state();
    await game.reload();
    await game.tap('.start .main');
    await game.until('!document.querySelector(".title-screen")');
    assert.deepEqual(await game.state(), before);
    await game.shot(`${folder}/check-leaf-in-hand.png`);
  },
  async 'sitting down too early costs nothing'(game) {
    await game.begin();
    await game.settle();
    await game.spot('armchair');
    await game.say(0);
    await game.settle(40_000);
    const { flags, view } = await game.state();
    assert.deepEqual([view, flags.night, flags.doorSeen], ['room', 'none', true]);
    assert.equal(await game.run('running.picture.darkness'), 0);
    await game.shot(`${folder}/check-early-evening-again.png`);
    await game.spot('diary');
    await game.shot(`${folder}/check-fourth-hints.png`);
  },
  async 'upstairs by keyboard'(game) {
    await game.begin();
    await game.settle();
    const label = () => game.run('document.activeElement?.getAttribute("aria-label") ?? ""');
    await game.press('h');
    await game.until('!!document.querySelector(".hotspots.reveal")');
    await game.shot(`${folder}/check-upstairs-reveal.png`);
    await game.press('h');
    for (let i = 0; i < 40 && !/rungs/i.test(await label()); i++) await game.press('Tab');
    assert.match(await label(), /rungs/i);
    await game.press('Enter');
    await enterUntilFree(game);
    assert.equal((await game.state()).view, 'roof');
    await game.press('Escape');
    await game.settle();
    assert.equal((await game.state()).view, 'bedroom');
  },
  'upstairs in a small window with the largest text': smallWindow('upstairs', { bedroom: [], roof: ['rungs'], ledge: ['back', 'window-up'] }, 'pipe'),
  async 'the great cellar in all three times'(game) {
    await game.begin();
    await game.settle();
    const shot = async (time) => {
      await game.point(4, 540);
      await game.sleep(700);
      await game.shot(`${folder}/check-cellar-${time}.png`);
    };
    await shot('now');
    await game.spot('up-to-clock', 'clock', 'mark-before', 'to-kitchen-before', 'to-cellar-before');
    await shot('before');
    await game.spot('up-to-clock', 'clock-before', 'mark-later', 'to-kitchen-later', 'to-cellar-later');
    await shot('later');
    assert.equal((await game.state()).flags.leanSeen, true);
  },
  async 'the cellar by keyboard'(game) {
    await game.begin();
    await game.settle();
    const label = () => game.run('document.activeElement?.getAttribute("aria-label") ?? ""');
    for (const name of ['Steps', 'The trapdoor', 'Stones by the wall']) {
      for (let i = 0; i < 40 && !(await label()).startsWith(name); i++) await game.press('Tab');
      assert.ok((await label()).startsWith(name), `Tab never reached ${name}`);
    }
    await game.press('Enter');
    await enterUntilFree(game);
    assert.equal((await game.state()).view, 'stones');
    await game.press('Escape');
    await game.settle();
    assert.equal((await game.state()).view, 'cellar');
    await game.press('h');
    await game.until('!!document.querySelector(".hotspots.reveal")');
    await game.shot(`${folder}/check-cellar-reveal.png`);
  },
  'the cellar in a small window with the largest text': smallWindow('cellar', { cellar: [], trap: ['trapdoor'], stones: ['back', 'stones'] }, 'third-place'),
  'the pit in a small window with the largest text': smallWindow('pit', { pit: [], narrow: ['to-ledge'] }, 'tooth'),
  'her room in a small window with the largest text': smallWindow('hers', { hers: [] }, 'sampler'),
  'her table in a small window with the largest text': smallWindow('hertable', { hertable: [] }, 'question'),
  async 'out of the dark by keyboard'(game) {
    await game.begin();
    await game.settle();
    const label = () => game.run('document.activeElement?.getAttribute("aria-label") ?? ""');
    const reach = async (name) => {
      for (let i = 0; i < 40 && !(await label()).includes(name); i++) await game.press('Tab');
      assert.ok((await label()).includes(name), `Tab never reached ${name}`);
      await game.press('Enter');
      await enterUntilFree(game);
    };
    const labels = await game.run(`[...document.querySelectorAll('.hotspots [data-id]')].map((b) => b.getAttribute('aria-label'))`);
    assert.ok(labels.length >= 3, labels.join(' | '));
    await game.press('h');
    await game.until('!!document.querySelector(".hotspots.reveal")');
    await game.shot(`${folder}/check-dark-reveal.png`);
    await reach('right');
    assert.equal((await game.state()).flags.way, 2);
  },
  async 'her three nights, going on after a reload in each'(game) {
    await game.begin();
    await game.settle();
    const again = async () => {
      const before = await game.state();
      await game.reload();
      await game.tap('.start .main');
      await game.until('!document.querySelector(".title-screen")');
      assert.deepEqual(await game.state(), before);
      assert.equal(await game.run('running.picture.darkness'), 0);
    };
    await game.spot('her-blind');
    await again();
    await game.spot('ewer', 'hold:ewer', 'her-fire');
    await again();
    await game.spot('her-book');
    await game.settle(40_000);
    await again();
    await game.spot('her-door-out', 'her-bag-ajar', 'back-door', 'up-to-study');
    await again();
    await game.spot('goose-fat', 'down-to-kitchen', 'hold:fat', 'back-door');
    await again();
    await game.spot('kitchen-hearth');
    await game.settle(40_000);
    await again();
    await game.spot('her-table', 'word-left');
    await again();
    assert.deepEqual([(await game.state()).flags.watch, (await game.state()).flags.asked], ['third', 1]);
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
const met = { ...THIRD, basinMet: true, lid: 'held', confessed: 'told', wentBack: true };
const small = { width: 1024, height: 576, settings: { textSize: 1.5 } };
const windows = {
  'a place is there even if one comes before its pictures': { flags: LAST.given },
  'the page turns to the third evening': { flags: { ...THIRD, chapter: 2, breath: 'theirs', blind: 0 } },
  'the page turns to the fourth evening': { flags: { ...FOURTH, chapter: 3, blind: 1 } },
  'the page turns to the fifth': { flags: { ...FIFTH, chapter: 4 } },
  'the other book is opened': { flags: { ...SIXTH, nineteenthWritten: true } },
  'the page turns to the mist': { flags: SEVENTH, place: { view: 'hers' } },
  'the page turns to eleven o\u2019clock': { flags: EIGHTH },
  'the page turns to no date at all': { flags: { ...NINTH, sixteenthWritten: true }, place: { view: 'run' } },
  'the other house in a small window with the largest text': { ...small, flags: THERE.front, place: { view: 'gfront' } },
  'her stone room in a small window with the largest text': { ...small, flags: THERE.inside, place: { view: 'ghers' } },
  'the other house by keyboard, going on after a reload': { flags: THERE.asks, place: { view: 'gstudy' } },
  'the morning after in a small window with the largest text': { ...small, flags: THERE.morning, place: { view: 'dawn' } },
  'the page turns to the evening before the 20th': { flags: TENTH, place: { view: 'dawn' } },
  'the grey room in a small window with the largest text': { ...small, flags: STEPS.day, place: { view: 'grey' } },
  'the kitchen on the 20th in a small window with the largest text': { ...small, flags: STEPS.day, place: { view: 'daykitchen' } },
  'the first journey can be skipped': { flags: { bent: true, pressure: 1 }, place: { view: 'clock' } },
  'the sight of everything at once can be skipped': { flags: THERE.ready, place: { view: 'gguest' } },
  'what the hand does can be skipped': { flags: STEPS.evening, place: { view: 'room' } },
  'the second night can be skipped': { flags: STEPS.cart, place: { view: 'grey' } },
  'the props can be skipped as they give way': { flags: LAST.page, place: { view: 'page' } },
  'the hand can not be stopped, and is given back': { flags: STEPS.evening, place: { view: 'room' } },
  'the knot by keyboard, going on after a reload': { flags: STEPS.things, place: { view: 'grey', items: ['hammer', 'clothes-line'] } },
  'the page turns to the last evening': { flags: ELEVENTH, place: { view: 'grey' } },
  'the last evening in a small window with the largest text': { ...small, flags: LAST.half, place: { view: 'room' } },
  'the great lock in a small window with the largest text': { ...small, flags: LAST.turning, place: { view: 'lock' } },
  'the first page in a small window with the largest text': { ...small, flags: LAST.given, place: { view: 'first' } },
  'the last page in a small window with the largest text': { ...small, flags: LAST.page, place: { view: 'page' } },
  'the ruin in a small window with the largest text': { ...small, flags: { lifted: 0 }, place: { view: 'ruin' } },
  'the same ruin in a small window with the largest text': { ...small, flags: LAST.ruin, place: { view: 'ruinafter' } },
  'a new game begins with a book, by keyboard, going on after a reload': {},
  'the two have changed places in the book': { flags: LAST.given, place: { view: 'room' } },
  'the book can be shut in the end, and opened again': { flags: LAST.ruin, place: { view: 'ruinafter' } },
  'the running room in a small window with the largest text': { ...small, flags: YEARS[5], place: { view: 'run' } },
  'the kitchen by day in a small window with the largest text': { ...small, flags: YEARS[2], place: { view: 'runkitchen' } },
  'the mist in a small window with the largest text': { ...small, flags: MIST.rising, place: { view: 'room' } },
  'the shore in a small window with the largest text': { ...small, flags: MIST.shore, place: { view: 'sea', items: ['novel'] } },
  'the torn leaf in a small window with the largest text': { ...small, flags: MIST.torn, place: { view: 'leaves' } },
  'the torn leaf by keyboard, going on after a reload': { flags: MIST.torn, place: { view: 'leaves' } },
  'the pit in a small window with the largest text': { ...small, flags: { ...UNDER, lights: 1 }, place: { view: 'pit', items: ['candles', 'candle'] } },
  'her room in a small window with the largest text': { ...small, flags: NIGHTS.first, place: { view: 'hers' } },
  'her table in a small window with the largest text': { ...small, flags: NIGHTS.third, place: { view: 'hertable' } },
  'out of the dark by keyboard': { flags: { ...UNDER, lights: 4, squareSeen: true, river: 'in', way: 1 }, place: { view: 'dark' } },
  'her three nights, going on after a reload in each': { flags: NIGHTS.first, place: { view: 'hers' } },
  'sitting down too early costs nothing': { flags: { ...FOURTH, eveMet: true } },
  'upstairs by keyboard': { flags: { ...FOURTH, eveMet: true }, place: { view: 'bedroom' } },
  'upstairs in a small window with the largest text': {
    ...small,
    flags: { ...FOURTH, eveMet: true },
    place: { view: 'bedroom' },
  },
  'the great cellar in all three times': { flags: met, place: { view: 'cellar' } },
  'the cellar by keyboard': { flags: met, place: { view: 'cellar' } },
  'the cellar in a small window with the largest text': {
    ...small,
    flags: met,
    place: { view: 'cellar' },
  },
  'the page turns to the second evening': { flags: { ...ALMOST, braced: 3, pressure: 5, written: true } },
  'a talk through the door, by keyboard, and going on after a reload': { flags: below, place: { view: 'butterydoor' } },
  'the kitchen in a small window with the largest text': {
    ...small,
    flags: { ...below, dayKnown: true, lead: 'spent', ladle: 'spent', pencil: 'used', hesterOut: true },
    place: { view: 'kitchen' },
  },
  'a small window with the largest text': { ...small, flags: {} },
};
/** `CHECKS=page,talk` runs only those with one of the words in their name. */
const words = process.env.CHECKS?.split(',') ?? [''];
const results = await inTurns(
  Object.entries(checks).filter(([name]) => words.some((w) => name.includes(w))).map(([name, check]) => async () => {
    const game = await openGame(url, windows[name] ?? { flags: {} });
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
  3,
);
console.log(results.join('\n'));
