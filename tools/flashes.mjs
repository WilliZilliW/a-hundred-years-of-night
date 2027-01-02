import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { flashesIn } from '../src/engine/tools/film.mjs';
import { ALMOST, EVENING, FIFTH, FOURTH, LAST, MIST, NIGHTS, openGame, STEPS, THERE, THIRD, UNDER, YEARS } from './browser.mjs';

/**
 * Measures real frames against the rule that nothing may flash more than three times in a second.
 * node tools/flashes.mjs [folder] [url]
 */
const folder = process.argv[2] ?? 'screenshots';
const url = process.argv[3] ?? 'http://localhost:5173/';
mkdirSync(folder, { recursive: true });

const below = { ...EVENING, kitchenMet: true, bolted: true };
const mended = { ...below, dayKnown: true, barSeen: true, lead: 'spent', ladle: 'spent', pencil: 'used' };
const met = { ...THIRD, basinMet: true, lid: 'held', confessed: 'told', wentBack: true };
const prepared = { ...FOURTH, eveMet: true, word: 'door', lump: 'back', rose: 'planted', bell: 'hung', agreed: true };
const scenes = {
  scare: { flags: ALMOST, place: { view: 'door' }, spot: 'second-prop' },
  'clock-runs': { flags: { bent: true, pressure: 1 }, place: { view: 'clock' }, spot: 'pendulum' },
  candles: { flags: { bent: true, pressure: 1 }, place: { view: 'room' } },
  'kitchen-fire': { flags: below, place: { view: 'kitchen' } },
  'near-fire': { flags: below, place: { view: 'butterydoor' } },
  breath: { flags: { ...mended, breath: 'again' }, place: { view: 'backdoor' }, spot: 'keyhole' },
  'comes-out': { flags: mended, place: { view: 'butterydoor' }, spot: 'knock' },
  voice: { flags: { ...mended, hesterOut: true, tea: true, barred: true }, place: { view: 'kitchen' }, spot: 'steps-up' },
  plate: { flags: below, place: { view: 'kitchen', variant: 'later' }, spot: 'dresser-later' },
  pour: { flags: { ...below, barSeen: true, lead: 'spent', ladle: 'hot' }, place: { view: 'kitchen', variant: 'before', items: ['hot'] }, hold: 'hot', spot: 'buttery-before' },
  'trapdoor-opens': { flags: { ...THIRD, basinMet: true, lid: 'found', candle: 'lid' }, place: { view: 'trap' }, spot: 'lid-ring' },
  'candle-sinks': { flags: { ...THIRD, basinMet: true, lid: 'loose' }, place: { view: 'cellar' } },
  'knocks-back': { flags: { ...met, voice: 'answered', candle: 'lid' }, place: { view: 'trap' }, spot: 'lid' },
  'cuts-the-ring': { flags: { ...met, pair: 'held', chisel: 'carried', candle: 'lid' }, place: { view: 'trap', variant: 'later', items: ['chisel'] }, hold: 'chisel', spot: 'lid-ring' },
  'wind-drops': { flags: prepared, place: { view: 'room' }, spot: 'armchair', say: 0 },
  'door-gives': { flags: { ...FOURTH, eveMet: true }, place: { view: 'room' }, spot: 'armchair', say: 0 },
  'stone-falls': { flags: { ...prepared, night: 'push' }, place: { view: 'roof' }, spot: 'night-stone' },
  'pipe-falls': { flags: { ...prepared, night: 'climb' }, place: { view: 'bedroom' }, spot: 'night-window' },
  'rings-three-times': { flags: { ...prepared, night: 'voice' }, place: { view: 'bedroom' }, spot: 'night-crank' },
  'on-the-roof': { flags: prepared, place: { view: 'roof' } },
  'feet-behind': { flags: { ...FIFTH, rope: 'oak', sleeve: 'let-go', echo: 'known' }, place: { view: 'passage', items: ['candles', 'candle'] }, spot: 'onward' },
  'argus-leaps': { flags: { ...UNDER, fathom: false, feet: 'near' }, place: { view: 'behind', items: ['candles', 'candle'] }, spot: 'two-lights' },
  'goes-round': { flags: { ...UNDER, lights: 4 }, place: { view: 'pit' }, spot: 'roof-above' },
  'keeps-going-round': { flags: { ...UNDER, lights: 4, squareSeen: true, river: 'comes' }, place: { view: 'pit' } },
  'the-wave': { flags: { ...UNDER, lights: 4, squareSeen: true, river: 'comes' }, place: { view: 'pit' }, spot: 'pit-out' },
  'in-the-dark': { flags: { ...UNDER, lights: 4, squareSeen: true, river: 'in', way: 1 }, place: { view: 'dark' }, spot: 'bark-right' },
  rain: { flags: { ...UNDER, lights: 4, squareSeen: true, river: 'in', way: 4, rope: 'dog' }, place: { view: 'edge' } },
  'pours-it-out': { flags: { ...NIGHTS.first, risen: true, ewer: 'carried' }, place: { view: 'hers', items: ['ewer'] }, hold: 'ewer', spot: 'her-fire' },
  'she-comes-up': { flags: { ...NIGHTS.first, risen: true, hester: 'below', ewer: 'poured' }, place: { view: 'hers' }, spot: 'her-book' },
  'the-last-bolt': { flags: { ...NIGHTS.second, backDoor: 'outer', fat: 'carried' }, place: { view: 'kitchen', items: ['fat'] }, hold: 'fat', spot: 'back-door' },
  'stands-aside': { flags: { ...NIGHTS.second, backDoor: 'home', fat: 'used', hester: 'stairs' }, place: { view: 'kitchen' }, spot: 'kitchen-hearth' },
  'says-yes': { flags: NIGHTS.third, place: { view: 'hertable' }, spot: 'word-left' },
  'goes-into-mist': { flags: MIST.rising, place: { view: 'room' }, spot: 'mist-hearth' },
  'the-candles-go': { flags: { ...MIST.rising, pane: 'own' }, place: { view: 'room' }, spot: 'mist-candles' },
  'the-door-goes': { flags: { ...MIST.bare, well: 'sure' }, place: { view: 'room' }, spot: 'mist-garden-door' },
  'the-sea-sleeps': { flags: MIST.shore, place: { view: 'sea' } },
  'she-comes-in': { flags: { ...MIST.asked, novel: 'open', pin: 'hand' }, place: { view: 'novel', items: ['novel', 'hairpin'] }, spot: 'last-page' },
  'the-mist-closes': { flags: MIST.near, place: { view: 'sea', items: ['novel', 'hairpin'] }, hold: 'hairpin', spot: 'foam-near' },
  'the-first-morning': { flags: YEARS.eleven, place: { view: 'room' }, spot: 'eleven-window' },
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 8].map((year) => [`year-${year}`, { flags: YEARS[year], place: { view: 'run' } }])),
  'a-year-goes': { flags: YEARS[1], place: { view: 'run' }, spot: 'run-window' },
  'the-chains-break': { flags: YEARS[4], place: { view: 'run' }, spot: 'run-window' },
  'the-shelf-falls': { flags: YEARS[6], place: { view: 'run' }, spot: 'run-window' },
  'the-kitchen-by-day': { flags: YEARS[4], place: { view: 'runkitchen' } },
  'he-falls-asleep': { flags: YEARS[12], place: { view: 'run' }, spot: 'run-window' },
  'the-wheel-holds': { flags: YEARS.ready, place: { view: 'runclock', items: ['weight'] }, hold: 'weight', spot: 'clock-line' },
  'the-great-door': { flags: { ...THERE.front, knockedThere: true }, place: { view: 'gfront' }, spot: 'slit-there' },
  'the-other-house': { flags: THERE.below, place: { view: 'gkitchen' } },
  'she-sleeps-there': { flags: THERE.inside, place: { view: 'ghers' }, spot: 'there-her-blind' },
  'her-fire-goes-out': { flags: THERE.carrying, place: { view: 'ghers', items: ['green-ewer'] }, hold: 'green-ewer', spot: 'there-her-fire' },
  'she-writes-on-the-wall': { flags: THERE.below, place: { view: 'gkitchen' }, spot: 'there-cup' },
  'she-goes-past': { flags: THERE.asks, place: { view: 'gguest' }, spot: 'there-crank' },
  'everything-at-once': { flags: THERE.ready, place: { view: 'gguest' }, spot: 'there-crank' },
  'the-morning-after': { flags: THERE.morning, place: { view: 'dawn' } },
  'his-own-hand': { flags: STEPS.evening, place: { view: 'room' }, spot: 'eve-chair', long: true },
  'the-bolts-again': { flags: STEPS.standing, place: { view: 'door' }, spot: 'undone-bolts' },
  'the-hands-are-free': { flags: STEPS.day, place: { view: 'grey' }, spot: 'grey-chair' },
  'the-chair-walks': { flags: { ...STEPS.tied, chairNails: false }, place: { view: 'grey' }, spot: 'grey-chair' },
  'the-second-night': { flags: STEPS.cart, place: { view: 'grey' }, spot: 'grey-chair', long: true },
  'wool-to-wind': { flags: STEPS.tied, place: { view: 'daykitchen' }, spot: 'day-cup' },
  'the-book-is-opened': { flags: {}, place: { view: 'ruin' }, spot: 'ruin-find' },
  'the-key-falls': { flags: LAST.turning, place: { view: 'lock', items: ['needle'] }, hold: 'needle', spot: 'lock-keyhole' },
  'a-garden-with-no-way': { flags: LAST.shut, place: { view: 'door' }, spot: 'last-door' },
  'it-tries-the-handle': { flags: { ...LAST.half, taken: 2 }, place: { view: 'olddoor', items: ['prop'] }, hold: 'prop', spot: 'old-stone' },
  'the-flame-is-cut': { flags: { ...LAST.within, blankStone: 'in' }, place: { view: 'door', variant: 'before', items: ['point-mallet'] }, hold: 'point-mallet', spot: 'blank-stone', say: 2 },
  'the-props-give-way': { flags: LAST.page, place: { view: 'page' }, spot: 'my-half', say: 0, long: true },
  'the-house-falls': { flags: { ...LAST.page, lastPage: 4, like: 'polite' }, place: { view: 'page' }, spot: 'my-half', say: 0, long: true },
  'nothing-answers': { flags: { ...met, pair: 'held', ring: true, chisel: 'returned' }, place: { view: 'room' }, spot: 'to-kitchen' },
};
/** `SCENES=clock-runs` measures only some of them. */
const wanted = process.env.SCENES?.split(',') ?? Object.keys(scenes);

/** The text is moved on, but the show itself is never skipped. */
async function readOn(game) {
  if (await game.run(`!!document.querySelector('.line:not([hidden]) .more:not([hidden])')`)) await game.press('Enter');
  await game.sleep(120);
}

async function measure(name, soft) {
  const scene = scenes[name];
  const game = await openGame(url, { ...scene, settings: { soft } });
  try {
    await game.until('!!document.querySelector(".title-screen .main:not(:disabled)")');
    await game.begin();
    await game.sleep(700);
    const stop = await game.film({ maxWidth: 320 });
    if (scene.hold) await game.tap(`.item[data-id="${scene.hold}"]`);
    if (scene.spot) {
      await game.tap(`.hotspots [data-id="${scene.spot}"]`);
      const end = Date.now() + (scene.long ? 150_000 : 45_000);
      while (Date.now() < end && (await game.run('running.busy'))) await readOn(game);
      if (scene.say !== undefined) {
        // Answers that have just come do not listen yet.
        await game.sleep(400);
        await game.tap(`.options button:nth-child(${scene.say + 1})`);
        await game.sleep(200);
        if (!(await game.run('running.busy'))) throw new Error('Nothing began when that was said');
        while (Date.now() < end && (await game.run('running.busy'))) await readOn(game);
      }
    } else for (const end = Date.now() + 8000; Date.now() < end; ) await readOn(game);
    const frames = await stop();
    if (scene.spot && (await game.run('running.busy'))) throw new Error('The scene did not come to its end');
    const sheet = join(folder, `film-${name}${soft ? '-soft' : ''}.jpg`);
    const { worst, largest, seconds } = flashesIn(frames, sheet);
    if (game.problems.length > 0) throw new Error(game.problems.join('\n'));
    const ok = worst <= 3;
    if (!ok) process.exitCode = 1;
    return `${ok ? 'ok    ' : 'FAILED'} ${name}${soft ? ', soft' : ''}: at most ${worst} flashes in a second, brightest part ${largest.toFixed(2)}, ${frames.length} frames in ${seconds.toFixed(1)} s`;
  } catch (error) {
    process.exitCode = 1;
    return `FAILED ${name} ${error.stack}`;
  } finally {
    await game.close();
  }
}

const jobs = wanted.flatMap((name) => (scenes[name].spot ? [[name, false], [name, true]] : [[name, false]]));
// Four at a time: more would slow the frames down that are being measured.
await Promise.all(
  [0, 1, 2, 3].map(async (worker) => {
    for (const [name, soft] of jobs.filter((_, i) => i % 4 === worker)) console.log(await measure(name, soft));
  }),
);

// An open connection to a closed browser would keep the program waiting.
process.exit();
