import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ALMOST, EVENING, FIFTH, FOURTH, LAST, MIST, NIGHTS, openGame, STEPS, THERE, THIRD, UNDER, YEARS } from './browser.mjs';

/**
 * Takes pictures of the game in every view and time.
 * node tools/views.mjs [folder] [scene,scene*] [url]
 */
const [folder = 'screenshots', wanted, url = 'http://localhost:5173/'] = process.argv.slice(2);
mkdirSync(folder, { recursive: true });

const night = { bent: true, pressure: 1 };
const scenes = {};
for (const view of ['room', 'door', 'cabinet', 'clock']) {
  scenes[`${view}-now`] = { flags: night, place: { view } };
  scenes[`${view}-before`] = { flags: { ...night, ran: true }, place: { view, variant: 'before' } };
  scenes[`${view}-later`] = { flags: { ...night, ran: true }, place: { view, variant: 'later' } };
}
scenes['door-almost'] = { flags: ALMOST, place: { view: 'door' } };
scenes['room-almost'] = { flags: ALMOST, place: { view: 'room' } };

const below = { ...EVENING, kitchenMet: true, bolted: true };
const mended = { ...below, dayKnown: true, barSeen: true, lead: 'spent', ladle: 'spent', pencil: 'used' };
const together = { ...mended, hesterOut: true, tea: true };
const kitchen = { now: ['kitchen', 'butterydoor', 'backdoor', 'whitewall'], before: ['kitchen', 'backdoor', 'whitewall', 'buttery'], later: ['kitchen', 'whitewall', 'buttery'] };
for (const [variant, views] of Object.entries(kitchen))
  for (const view of views) {
    scenes[`${view}-${variant}`] = { flags: below, place: { view, variant } };
    scenes[`${view}-${variant}-mended`] = { flags: mended, place: { view, variant } };
    scenes[`${view}-${variant}-together`] = { flags: together, place: { view, variant } };
  }
scenes['kitchen-now-first'] = { flags: { ...EVENING, kitchenMet: true }, place: { view: 'kitchen' } };
scenes['backdoor-now-first'] = { flags: { ...EVENING, kitchenMet: true }, place: { view: 'backdoor' } };
scenes['butterydoor-now-barred'] = { flags: { ...together, barred: true }, place: { view: 'butterydoor' } };
scenes['kitchen-now-voice'] = { flags: { ...together, barred: true, voice: 'asked' }, place: { view: 'kitchen' } };

const found = { ...THIRD, basinMet: true, lid: 'found' };
const met = { ...found, lid: 'held', confessed: 'told', wentBack: true };
const almost = { ...met, pair: 'held', chisel: 'carried' };
const nights = {
  dust: { ...THIRD, basinMet: true },
  found,
  loose: { ...found, lid: 'loose', candle: 'lid' },
  laid: { ...found, lid: 'held', pair: 'laid', candle: 'lid' },
  one: met,
  held: almost,
  sealed: { ...almost, ring: true, chisel: 'returned' },
};
for (const [night, flags] of Object.entries(nights))
  for (const view of ['cellar', 'trap', 'stones']) {
    if (view === 'trap' && night === 'dust') continue;
    const variant = ['held', 'sealed'].includes(night) ? 'later' : 'now';
    scenes[`${view}-${night}`] = { flags: { ...flags, ...(view === 'trap' && { candle: 'lid' }) }, place: { view, variant } };
  }
scenes['kitchen-third-now'] = { flags: met, place: { view: 'kitchen' } };
scenes['kitchen-third-quiet'] = { flags: { ...nights.sealed, quiet: true }, place: { view: 'kitchen' } };
scenes['kitchen-third-before'] = { flags: met, place: { view: 'kitchen', variant: 'before' } };
scenes['kitchen-third-later'] = { flags: met, place: { view: 'kitchen', variant: 'later' } };
scenes['kitchen-third-later-sealed'] = { flags: nights.sealed, place: { view: 'kitchen', variant: 'later' } };

const eve = { ...FOURTH, eveMet: true };
const prepared = { ...eve, word: 'door', lump: 'back', rose: 'planted', bell: 'hung', agreed: true };
for (const [state, flags] of Object.entries({ first: eve, prepared }))
  for (const variant of ['now', 'before', 'later'])
    for (const view of ['bedroom', 'ledge', 'roof', 'kitchen', 'room', 'door'])
      scenes[`fourth-${view}-${variant}-${state}`] = { flags, place: { view, variant } };
for (const [night, view] of [
  ['push', 'bedroom'],
  ['push', 'roof'],
  ['glass', 'roof'],
  ['climb', 'bedroom'],
  ['climb', 'ledge'],
  ['voice', 'bedroom'],
  ['voice', 'ledge'],
  ['rung', 'bedroom'],
  ['over', 'kitchen'],
])
  scenes[`fourth-night-${night}-${view}`] = { flags: { ...prepared, night }, place: { view } };

const wave = { ...UNDER, lights: 4, squareSeen: true, cellarKey: 'lost', river: 'in' };
for (const [name, view, flags] of [
  ['first', 'edge', FIFTH],
  ['tied', 'edge', { ...FIFTH, rope: 'oak' }],
  ['first', 'mouth', { ...FIFTH, rope: 'oak', sleeve: 'let-go', echo: 'heard' }],
  ['lit', 'mouth', { ...UNDER, feet: 'none' }],
  ['first', 'passage', { ...UNDER, feet: 'none' }],
  ['first', 'behind', { ...UNDER, feet: 'near' }],
  ['dog', 'passage', UNDER],
  ['first', 'pit', UNDER],
  ['two', 'pit', { ...UNDER, lights: 1 }],
  ['one', 'narrow', { ...UNDER, lights: 1 }],
  ['three', 'narrow', { ...UNDER, lights: 2 }],
  ['fourteen', 'pit', { ...UNDER, lights: 3 }],
  ['fourteen', 'passage', { ...UNDER, lights: 3 }],
  ['fifteen', 'passage', { ...UNDER, lights: 4 }],
  ['fifteen', 'pit', { ...UNDER, lights: 4 }],
  ['round', 'pit', { ...UNDER, lights: 4, squareSeen: true, river: 'comes' }],
  ['round', 'above', { ...UNDER, lights: 4, squareSeen: true, river: 'comes' }],
  ['river', 'pit', wave],
  ['river', 'dark', { ...wave, way: 1 }],
  ['river', 'mouth', { ...wave, way: 4 }],
  ['tied', 'mouth', { ...wave, way: 4, rope: 'dog' }],
  ['river', 'edge', { ...wave, way: 4, rope: 'dog' }],
  ['safe', 'edge', { ...wave, way: 4, rope: 'turn', nineteenthWritten: true }],
])
  scenes[`fifth-${view}-${name}`] = { flags, place: { view } };

const { first, second, third } = NIGHTS;
for (const [name, view, flags] of [
  ['first', 'hers', first],
  ['window', 'hers', { ...first, risen: true, hester: 'window', yard: true }],
  ['taken', 'hers', { ...first, risen: true, hester: 'window', yard: true, ewer: 'carried' }],
  ['carried', 'hers', { ...first, risen: true, ewer: 'carried' }],
  ['alone', 'hers', { ...first, risen: true, hester: 'below', ewer: 'poured' }],
  ['second', 'hers', second],
  ['study', 'room', second],
  ['ajar', 'kitchen', second],
  ['shut', 'kitchen', { ...second, backDoor: 'shut' }],
  ['outer', 'kitchen', { ...second, backDoor: 'outer', fat: 'carried' }],
  ['watched', 'kitchen', { ...second, backDoor: 'home', fat: 'used', hester: 'stairs' }],
  ['felt', 'kitchen', { ...second, backDoor: 'home', fat: 'used', hester: 'backdoor' }],
  ['third', 'hers', third],
  ['asking', 'hertable', third],
  ['sign', 'hertable', { ...third, asked: 9, sign: true }],
  ['asked', 'hers', { ...third, asked: 10, sign: true }],
])
  scenes[`sixth-${view}-${name}`] = { flags, place: { view } };

const { rising, bare, shore, near, torn } = MIST;
const some = { chairGone: true, mirrorGone: true, hearthGone: true };
for (const [name, view, flags] of [
  ['rising', 'room', rising],
  ['lights', 'room', { ...rising, ...some, pane: 'seen' }],
  ['novel', 'room', { ...rising, ...some, shelfGone: true, innerGone: true, pane: 'own' }],
  ['dark', 'room', { ...rising, ...some, shelfGone: true, innerGone: true, pane: 'left', candlesGone: true }],
  ['bare', 'room', bare],
  ['door', 'room', { ...bare, well: 'heard' }],
  ['far', 'sea', { ...shore, her: 'asked' }],
  ['sat', 'sea', { ...shore, her: 'asked', novel: 'open' }],
  ['near', 'sea', near],
  ['behind', 'strand', shore],
  ['pin', 'novel', { ...shore, her: 'asked', novel: 'open' }],
  ['rust', 'novel', { ...shore, her: 'asked', novel: 'open', pin: 'hand' }],
  ['strips', 'leaves', torn],
  ['lifted', 'leaves', { ...torn, strips: 'da-ceb' }],
  ['whole', 'leaves', { ...torn, strips: 'abcdef' }],
  ['words', 'leaves', { ...torn, strips: 'abcdef', must: 'go', trust: 'hester', again: 'yes' }],
  ['other', 'leaves', { ...torn, strips: 'abcdef', must: 'stay', trust: 'hand', again: 'no' }],
  ['morning', 'room', { ...torn, strips: 'abcdef', must: 'go', trust: 'hester', again: 'yes', decemberWritten: true }],
])
  scenes[`seventh-${view}-${name}`] = { flags, place: { view } };

const all = { scissors: 'taken', wireEnd: 'free', bellWire: 'taken', weight: 'taken', glass: 'wiped', collar: 'dust' };
scenes['eighth-room-eleven'] = { flags: YEARS.eleven, place: { view: 'room' } };
for (let year = 1; year <= 12; year++) {
  scenes[`eighth-run-${String(year).padStart(2, '0')}`] = { flags: YEARS[year], place: { view: 'run' } };
  if (year % 2 === 1) scenes[`eighth-clock-${year}`] = { flags: YEARS[year], place: { view: 'runclock' } };
}
for (const year of [1, 4, 5]) scenes[`eighth-kitchen-${year}`] = { flags: YEARS[year], place: { view: 'runkitchen' } };
for (const year of [4, 5, 7, 9]) {
  const flags = { ...YEARS[year], ...all, hung: year > 6 ? 'ring' : 'none' };
  scenes[`eighth-run-${year}-all`] = { flags, place: { view: 'run' } };
  if (year > 4) scenes[`eighth-clock-${year}-all`] = { flags, place: { view: 'runclock' } };
}
scenes['eighth-kitchen-3-all'] = { flags: { ...YEARS[3], ...all }, place: { view: 'runkitchen' } };
scenes['eighth-run-end'] = { flags: YEARS.held, place: { view: 'run' } };
scenes['eighth-clock-end'] = { flags: YEARS.held, place: { view: 'runclock' } };

scenes['ninth-front'] = { flags: THERE.front, place: { view: 'gfront' } };
for (const [name, view] of [
  ['inside', 'gstudy'], ['ready', 'gstudy'], ['inside', 'gkitchen'], ['below', 'gkitchen'], ['ready', 'gkitchen'],
  ['inside', 'gguest'], ['inside', 'ghers'], ['carrying', 'ghers'], ['below', 'ghers'],
  ['closing', 'dawn'], ['morning', 'dawn'], ['ajar', 'dawn'],
])
  scenes[`ninth-${view}-${name}`] = { flags: THERE[name], place: { view, items: name === 'carrying' ? ['green-ewer'] : [] } };

for (const [name, view, items = []] of [
  ['evening', 'room'], ['standing', 'door'], ['day', 'grey'], ['things', 'grey', ['hammer', 'clothes-line']], ['loops', 'grey'],
  ['tied', 'grey'], ['after', 'grey'], ['day', 'daykitchen'], ['things', 'daykitchen', ['hammer', 'clothes-line']],
  ['cart', 'daykitchen'], ['wool', 'wool'], ['bound', 'bound'], ['bound', 'arm'], ['written', 'arm'],
])
  scenes[`tenth-${view}-${name}`] = { flags: STEPS[name], place: { view, items } };
for (const undone of [1, 2, 3, 4, 5]) scenes[`tenth-door-undone-${undone}`] = { flags: { ...STEPS.standing, undone }, place: { view: 'door' } };
scenes['tenth-daykitchen-open'] = { flags: { ...STEPS.day, parcel: 'open' }, place: { view: 'daykitchen' } };

for (const [name, lifted] of [['found', 0], ['one', 1], ['book', 2]]) scenes[`first-ruin-${name}`] = { flags: { lifted }, place: { view: 'ruin' } };
for (const [name, view, items = [], variant = 'now'] of [
  ['given', 'room'], ['half', 'room', ['prop']], ['hidden', 'room'], ['page', 'room'], ['half', 'door', ['prop']], ['shut', 'door'],
  ['given', 'olddoor'], ['half', 'olddoor'], ['shut', 'olddoor'], ['turning', 'kitchen'], ['fell', 'kitchen'],
  ['turning', 'lock', ['needle']], ['fell', 'lock'], ['given', 'first'], ['two', 'first'], ['page', 'page'],
  ['leaf', 'room', ['blank-leaf'], 'before'], ['packet', 'room', ['packet', 'point-mallet'], 'before'], ['leaf', 'door', ['blank-leaf'], 'before'],
  ['open', 'door', ['packet', 'point-mallet'], 'before'], ['within', 'door', ['point-mallet'], 'before'], ['marked', 'door', ['point-mallet'], 'before'],
  ['leaf', 'kitchen', ['blank-leaf'], 'before'], ['packet', 'kitchen', ['packet', 'point-mallet'], 'before'], ['ruin', 'ruinafter'],
])
  scenes[`eleventh-${view}-${name}${variant === 'now' ? '' : '-before'}`] = { flags: LAST[name], place: { view, items, variant } };
for (const lastPage of [1, 3, 4])
  scenes[`eleventh-page-written-${lastPage}`] = { flags: { ...LAST.page, lastPage, like: lastPage > 1 ? 'afraid' : 'none' }, place: { view: 'page' } };
for (const lastPage of [2, 4]) scenes[`eleventh-olddoor-gives-${lastPage}`] = { flags: { ...LAST.page, lastPage }, place: { view: 'olddoor' } };
for (const lastWord of ['open', 'afraid', 'hester', 'hand'])
  scenes[`eleventh-page-word-${lastWord}`] = { flags: { ...LAST.page, lastPage: 4, like: 'mended', lastWord }, place: { view: 'page' } };
scenes['eleventh-olddoor-open'] = { flags: { ...LAST.page, lastPage: 4, lastWord: 'open' }, place: { view: 'olddoor' } };
scenes['eleventh-ruinafter-cart'] = { flags: { ...LAST.ruin, herWay: 'cart' }, place: { view: 'ruinafter' } };

const matches = (name) => wanted.split(',').some((w) => (w.endsWith('*') ? name.startsWith(w.slice(0, -1)) : name === w));
const names = Object.keys(scenes).filter((name) => !wanted || matches(name));
// Four browsers share the work.
const jobs = [0, 1, 2, 3].map(async (worker) => {
  for (const name of names.filter((_, i) => i % 4 === worker)) {
    const game = await openGame(url, scenes[name]);
    try {
      await game.until('!!document.querySelector(".title-screen .main:not(:disabled)")');
      await game.begin();
      await game.run(`document.activeElement?.blur()`);
      await game.point(4, 540);
      await game.sleep(1200);
      await game.shot(join(folder, `${name}.png`));
      const pace = await game.run(
        `new Promise((done) => { let n = 0; const from = performance.now(); const step = () => { if (++n < 60) requestAnimationFrame(step); else done(Math.round((performance.now() - from) / 59)); }; requestAnimationFrame(step); })`,
      );
      console.log(`${name}: ${pace} ms a frame`);
      if (game.problems.length > 0) throw new Error(`${name}: ${game.problems[0].slice(0, 400)}`);
    } finally {
      await game.close();
    }
  }
});
const failed = (await Promise.allSettled(jobs)).filter((r) => r.status === 'rejected');
for (const { reason } of failed) console.error(reason.message);
process.exit(failed.length ? 1 : 0);
