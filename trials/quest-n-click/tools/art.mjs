/**
 * Takes the pictures of this version from our own game, in the oil look: every room, every part that
 * can change, the flames, the pendulum and the light at each moment of a loop. `pack.py` then cuts
 * them into the files that Quest-n-Click draws.
 *
 *   npm run dev                      (in the main project, port 5173)
 *   node tools/art.mjs [now|before|later ...]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openGame } from '../../../tools/browser.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '../.cache/capture');
const url = process.env.URL ?? 'http://localhost:5173/';
const index = JSON.parse(readFileSync(join(here, '../../../public/art/study/index.json'), 'utf8'));
mkdirSync(out, { recursive: true });

const VIEWS = ['room', 'door', 'cabinet', 'clock'];
/** The night is darkened a little in our game too (`NIGHT` in looks.ts). */
const NIGHT = 0.74;
/** Pictures in one loop of the candlelight. */
const FLICKER = 24;
/** Different positions of the pendulum, from one side to the other. */
const SWING = { room: 13, clock: 25 };

/** The same candles as in mood.ts, but after `FLICKER` pictures they are back where they began. */
function candlelight(i, candles, fire) {
  const turn = (cycles, phase) => Math.sin(2 * Math.PI * ((cycles * i) / FLICKER + phase));
  const life = Math.min(candles, 1);
  const candle = (p) => {
    const level = candles * (1 + life * (0.034 * turn(2, p) + 0.022 * turn(3, p * 1.7) + 0.022 * turn(7, p * 2.3)));
    const lean = 0.5 + life * (0.2 * turn(1, p + 0.3) + 0.12 * turn(2, p * 2.9) + 0.09 * turn(5, p * 1.3));
    return { level, lean };
  };
  const [a, b] = [candle(0.13), candle(0.58)];
  const embers = fire * (0.88 + 0.06 * turn(2, 0.4) + 0.04 * turn(5, 0.1));
  return {
    light: {
      uStill: NIGHT,
      uA: a.level * (1 - a.lean) * NIGHT,
      uA2: a.level * a.lean * NIGHT,
      uB: b.level * (1 - b.lean) * NIGHT,
      uB2: b.level * b.lean * NIGHT,
      uFire: embers * NIGHT,
    },
    flames: [a, b].map(({ level, lean }) => ({ height: Math.sqrt(level), lean: lean * 2 - 1 })),
  };
}

/** Every light as bright as it ever gets in the loop. The loop itself only takes light away. */
function brightest(candles, fire) {
  const all = Array.from({ length: FLICKER }, (_, i) => candlelight(i, candles, fire));
  const light = Object.fromEntries(
    Object.keys(all[0].light).map((key) => [key, Math.max(...all.map((one) => one.light[key]))]),
  );
  const mean = (i, key) => all.reduce((sum, one) => sum + one.flames[i][key], 0) / FLICKER;
  return { light, flames: [0, 1].map((i) => ({ height: mean(i, 'height'), lean: mean(i, 'lean') })) };
}

/** What each time looks like when nothing has been touched. */
const UNTOUCHED = {
  now: { dial: 'mark', door: 'shut0', cabinet: 'shut', wall: 'plain', floor: 'plain', rug: 'flat', blind: 0, plate: false, sideWindow: 'lights', looseStone: false, sky: 'night' },
  before: { dial: 'mark', door: 'opening', cabinet: 'niche', wall: 'marked', floor: 'mortar', rug: 'flat', blind: 0, plate: false, sideWindow: 'clean', looseStone: true, sky: 'night' },
  later: { dial: 'mark', door: 'fallen', cabinet: 'fallen', wall: 'key', floor: 'plain', rug: 'flat', blind: 0, plate: false, sideWindow: 'dirty', looseStone: false, sky: 'night' },
};
/** What the room looks like while something is there: when the door first moves, and with the boards in his arms. */
const PRESENT = {
  first: { dial: 'tenPastTwo', door: 'shut1' },
  second: { door: 'shut4', cabinet: 'empty', wall: 'crack', floor: 'stop', rug: 'hollow' },
};

async function capture(time) {
  const game = await openGame(url, { look: 'oil', flags: {}, settings: { stillCamera: true } });
  await game.begin();
  await game.settle();
  await game.run(`(() => {
    const style = document.createElement('style');
    style.textContent = 'body *:not(canvas):not(:has(canvas)) { display: none !important }';
    document.head.append(style);
    const { picture, art } = running;
    Object.defineProperty(picture, 'seconds', { get: () => window.moment ?? 0, set() {} });
    const own = art.look.uniforms;
    art.look.uniforms = (seconds) => ({ ...own(seconds), ...window.held });
    window.held = {};
  })()`);

  const facts = {};
  let shown = '';
  /** Shows one moment and waits until it has been drawn. */
  const show = async (view, sight, { light, flames, swing = 0 }) => {
    const key = JSON.stringify([view, sight]);
    if (key !== shown) {
      shown = key;
      await game.run(`(async () => {
        running.show.follow({ ...running.state, view: '${view}', variant: '${time}', flags: { ...running.state.flags, bent: false } });
        window.held = {};
        window.spots = running.art.look.uniforms(0);
        await running.picture.show(running.art.paint(running.state, ${JSON.stringify({ ...UNTOUCHED[time], ...sight, view, time })}), 0);
      })()`);
    }
    await game.run(`(async () => {
      const flame = (spot, f) => (f && spot[2] > 0 ? [spot[0], spot[1], 42 * f.height, f.lean] : [0, 0, 0, 0]);
      const flames = ${JSON.stringify(flames ?? [])};
      window.held = {
        ...${JSON.stringify(light)}, uDust: 0, uSwing: ${swing},
        uSteamA: [0, 0, 0], uSteamB: [0, 0, 0], uSteamC: [0, 0, 0],
        uFlameA: flame(window.spots.uFlameA, flames[0]), uFlameB: flame(window.spots.uFlameB, flames[1]),
      };
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    })()`);
  };
  const shot = (name, clip) => game.shot(join(out, `${name}.png`), 'png', clip);

  for (const view of VIEWS) {
    const key = `${view}-${time}`;
    const parts = index[key].parts;
    const steady =
      time === 'now' ? brightest(1, 1) : { light: { uStill: 1, uA: time === 'before' ? 0.97 : 0, uA2: 0, uB: 0, uB2: 0, uFire: 0 } };
    const fact = { parts: {} };

    await show(view, {}, steady);
    fact.spots = await game.run('window.spots');
    await shot(key);
    for (const [part, values] of Object.entries(parts))
      for (const [value, sets] of Object.entries(values ?? {})) {
        if (!sets.oil) continue;
        const real = value === 'true' ? true : value === 'false' ? false : /^\d$/.test(value) ? Number(value) : value;
        await show(view, { [part]: real }, steady);
        await shot(`${key}-${part}-${value}`);
        fact.parts[`${part}-${value}`] = sets.oil;
      }

    // The pendulum hangs in a strip of its own.
    const [px, py, long, wide] = fact.spots.uPendulum;
    if (wide > 0) {
      const [x, y] = [Math.floor(px - wide) - 2, Math.floor(py) - 2];
      const box = [x, y, Math.ceil(wide * 2) + 4, Math.min(1080 - y, Math.ceil(long * 1.35) + 4)];
      fact.pendulum = box;
      for (let i = 0; i < SWING[view]; i++) {
        await show(view, {}, { ...steady, swing: Math.sin(Math.PI * (i / (SWING[view] - 1) - 0.5)) });
        await shot(`${key}-swing-${i}`, { x: box[0], y: box[1], width: box[2], height: box[3] });
      }
    }

    if (time === 'now') {
      const small = { x: 0, y: 0, width: 1920, height: 1080, scale: 0.25 };
      const boxes = [fact.spots.uFlameA, fact.spots.uFlameB].filter((f) => f[2] > 0).map(([x, y]) => [Math.round(x) - 44, Math.round(y) - 76, 88, 96]);
      fact.flames = boxes;
      const loop = async (name, candles, fire, sight, light) => {
        for (let i = 0; i < FLICKER; i++) {
          await show(view, sight, candlelight(i, candles, fire));
          if (light) await shot(`${key}-${name}-${i}`, small);
          for (const [n, [x, y, width, height]] of boxes.entries()) await shot(`${key}-${name}-flame${n}-${i}`, { x, y, width, height });
        }
      };
      await show(view, {}, steady);
      await shot(`${key}-steady`, small);
      await loop('tall', 1, 1, {}, true);
      if (boxes.length > 0) await loop('low', 0.3, 0.7, PRESENT.first, false);
      for (const [name, sight] of Object.entries(PRESENT)) {
        const possible = Object.fromEntries(Object.entries(sight).filter(([part, value]) => parts[part]?.[value]?.oil));
        await show(view, possible, steady);
        await shot(`${key}-${name}-lit`, small);
        await show(view, possible, brightest(0.3, 0.7));
        await shot(`${key}-${name}-sunk`, small);
      }
      if (view === 'room') {
        await show(view, { ...PRESENT.first, sky: 'day' }, brightest(0.3, 0.7));
        await shot(`${key}-day`);
      }
    }
    facts[key] = fact;
    console.log(key, 'done');
  }
  writeFileSync(join(out, `${time}.json`), JSON.stringify(facts, null, 1));
  if (game.problems.length > 0) console.log('PROBLEMS', game.problems);
  await game.close();
}

const times = process.argv.length > 2 ? process.argv.slice(2) : ['now', 'before', 'later'];
await Promise.all(times.map(capture));
