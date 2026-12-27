/**
 * Writes `game/layout/<room>.json`: where everything is, in the 640 x 400 units of the tool.
 *
 *     node tools/layout.mjs
 *
 * The clickable places come from the rules of our own game, so both versions have exactly the same ones.
 * The pieces of the pictures come from `game/art/places.json`, which `tools/pack.py` writes.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const root = resolve(here, '../..');
const { createServer } = await import(resolve(root, 'node_modules/vite/dist/node/index.js'));

const vite = await createServer({ root, logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null } });
const { study } = await vite.ssrLoadModule('/src/game/study/rules.ts');
await vite.close();

const places = JSON.parse(readFileSync(resolve(here, 'game/art/places.json'), 'utf8'));
const third = (n) => Math.round((n / 3) * 10) / 10;

/** The later in this list, the nearer to the player. */
const ORDER = ['dial', 'blind', 'looseStone', 'cabinet', 'wall', 'sideWindow', 'door', 'floor', 'rug', 'plate'];
const ORDER_LATER = ['door', 'cabinet', 'wall'];
const WHOLE = { x: 320, y: 360, h: 360 };

/** Pictures that a cue shows for a moment. They are copies, so that they never disturb the state's own pictures. */
const CUES = {
  'door-now': {
    'cue-bend': 'door-shut1',
    'cue-dark': 'sideWindow-dark',
    'cue-near': 'sideWindow-near',
    'cue-face': 'sideWindow-face',
    'cue-broken': 'sideWindow-broken',
    'cue-held': 'door-boards2',
  },
};

rmSync(resolve(here, 'game/layout'), { recursive: true, force: true });
mkdirSync(resolve(here, 'game/layout'), { recursive: true });

for (const time of ['now', 'before', 'later'])
  for (const view of ['room', 'door', 'cabinet', 'clock']) {
    const id = `${view}-${time}`;
    const found = places[id];
    const hotspots = {};
    for (const spot of study.hotspots) {
      if (spot.view !== view || (spot.variants && !spot.variants.includes(time))) continue;
      const { x, y, w, h } = spot.area;
      hotspots[spot.id] = { rect: [x, y, w, h].map(third) };
    }
    if (view !== 'room') hotspots.back = { rect: [250, 362, 140, 36] };

    const order = time === 'later' ? ORDER_LATER : ORDER;
    const depth = (part) => 10 + order.indexOf(part.split('-')[0]);
    const props = {};
    for (const [part, at] of Object.entries(found.parts)) props[part] = { ...at, z: depth(part) };
    for (const [cue, part] of Object.entries(CUES[id] ?? {}))
      props[cue] = { ...found.parts[part], z: depth(part) + 0.5 };
    if (found.pendulum) props.swinging = { ...found.pendulum, z: 30 };
    if (time === 'now') {
      props.light = { ...WHOLE, z: 40 };
      for (const name of ['first', 'second', 'cue-first', 'cue-second']) props[name] = { ...WHOLE, z: 41 };
      found.flames.forEach((at, n) => {
        props[`tall${n}`] = { ...at, z: 50 };
        props[`low${n}`] = { ...at, z: 50 };
      });
      if (view === 'room') props['cue-day'] = { ...WHOLE, z: 60 };
    }
    props['cue-black'] = { x: 320, y: 400, h: 400, z: 90 };
    if (view !== 'room') props['back-mark'] = { x: 320, y: 388, h: 16, z: 80 };

    const layout = { walk: { area: [[0, 361], [640, 361], [640, 399], [0, 399]] }, entries: { default: [320, 395] }, hotspots, props };
    if (id === 'room-before')
      layout.emitters = Object.fromEntries(
        [[807, 853], [960, 842], [1115, 858]].map(([x, y], n) => [`steam${n}`, { area: [third(x) - 2, third(y) - 6, 4, 4] }]),
      );
    writeFileSync(resolve(here, `game/layout/${id}.json`), `${JSON.stringify(layout, null, 1)}\n`);
  }
console.log('12 rooms');
