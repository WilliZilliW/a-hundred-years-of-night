import { beforeAll, describe, expect, it } from 'vitest';
import { explore } from '../src/engine/core/explore';
import { hintEntries } from '../src/engine/core/hints';
import { hotspotsFor, newGame, perform } from '../src/engine/core/rules';
import type { Action, GameState } from '../src/engine/core/types';
import { hardToHit } from '../src/engine/view/targets';
import { createCues } from '../src/game/cues';
import { journal } from '../src/game/journal';
import { partsOf as kitchenParts, sightOf as kitchenSight } from '../src/game/kitchen/sight';
import { hotspots } from '../src/game/last';
import pages from '../src/game/last/pages.json';
import { partsOf, type Sight, sightOf } from '../src/game/last/sight';
import { allDone, LAST } from '../src/game/last/state';
import { Mood } from '../src/game/mood';
import { type Index, LAST_LIGHTS } from '../src/game/room-art';
import { house } from '../src/game/rules';
import { type HouseFlags, roomOf } from '../src/game/state';
import { partsOf as studyParts, sightOf as studySight } from '../src/game/study/sight';
import { tonight } from './begin';
import { missingPictures, wrongSizes } from './pictures';

type House = GameState<HouseFlags>;

const { ELEVENTH } = await import('../tools/browser.mjs' as string);
const load = async (path: string) => (await import(path)).default;
const pictures: Index = await load('../public/art/last/index.json');
const studyPictures: Index = await load('../public/art/study/index.json');
const studyLayout = await load('../src/game/study/layout.json');
const kitchenPictures: Index = await load('../public/art/kitchen/index.json');
const kitchenLayout = await load('../src/game/kitchen/layout.json');

const click = (hotspot: string): Action => ({ type: 'click', hotspot });
const use = (item: string, hotspot: string): Action => ({ type: 'use', item, hotspot });
const back: Action = { type: 'do', name: 'back' };

const effects = (state: House, action: Action) => perform(house, state, action).effects;
const spoken = (state: House, action: Action) =>
  effects(state, action)
    .flatMap((e) => (e.type === 'say' ? [e.line.text] : []))
    .join(' ');

/** What is chosen by its words, because they are what matters here. */
type Step = Action | { say: string };
function run(steps: Step[], from: House): House {
  return steps.reduce((state, step) => {
    if (!('say' in step)) return perform(house, state, step).state;
    const talk = house.talks?.[state.talk?.id ?? '']?.nodes[state.talk?.node ?? ''];
    const open = (talk?.options ?? []).filter((o) => o.when?.(state) ?? true);
    const option = open.findIndex(({ text }) =>
      (typeof text === 'string' ? text : text(state)).includes(step.say),
    );
    if (option < 0) throw new Error(`Nobody can say ${step.say} here`);
    return perform(house, state, { type: 'choose', option }).state;
  }, from);
}

/** The morning after the strings is written down, and there is one page more. */
function evening(changes: Partial<HouseFlags> = {}): House {
  const state = tonight();
  const flags = { ...state.flags, ...(ELEVENTH as HouseFlags), ...changes };
  return run([{ type: 'do', name: 'turn-page' }], { ...state, view: 'grey', flags });
}

const takePen: Step[] = [{ say: 'Hold out a hand' }];
const needle: Step[] = [
  click('last-old-door'),
  click('old-door'),
  click('last-knitting'),
  use('needle', 'last-cellar-door'),
  back,
  click('last-steps'),
];
const callHer: Step[] = [click('last-him'), { say: 'his sister' }, { say: 'need not come' }];
const oneProp = (side: string): Step[] => [
  click('last-garden-door'),
  click(`last-prop-${side}`),
  back,
  use('prop', 'last-old-door'),
  back,
];
const props = [...oneProp('right'), ...oneProp('left')];
const note = (gap: keyof typeof pages.margin, what: 'right' | 'warning' | 'wrong' = 'right'): Step[] => [
  click(`gap-${gap}`),
  { say: pages.margin[gap][what] },
];
const firstPage: Step[] = [click('last-diary'), { say: 'the first page' }];
const margin = [...firstPage, ...note('clock'), ...note('door'), ...note('cabinet')];
const leaf: Step[] = [click('last-diary'), { say: 'the end of it' }];
const toNoon: Step[] = [click('last-clock'), click('last-mark-before')];
const noon: Step[] = [
  click('noon-lock'),
  click('noon-steps'),
  click('noon-tools'),
  click('noon-up'),
  click('noon-opening'),
  click('blank-stone'),
  use('packet', 'hollow-stone'),
  click('pulled-stone'),
  use('point-mallet', 'blank-stone'),
  { say: 'A flame' },
  back,
];
const toTonight: Step[] = [click('noon-clock'), click('last-mark-now')];
const wall = [...leaf, ...toNoon, ...noon, ...toTonight];
const write: Step[] = [click('last-diary'), click('my-half'), { say: 'never once rude' }];

describe('the ruin', () => {
  it('is where the game begins, and it begins with a book', () => {
    expect(newGame(house).state).toMatchObject({ view: 'ruin', variant: 'now', flags: { lifted: 0 } });
    expect(tonight()).toMatchObject({ view: 'room', variant: 'now', flags: { chapter: 1, lifted: 2 } });
  });

  it('tells the night as it was told before there was a ruin', () => {
    const found = ['stone-above', 'stone-below'].reduce(
      (state, id) => perform(house, state, click(id)).state,
      newGame(house).state,
    );
    expect(spoken(found, click('ruin-find'))).toContain('Ten past two in the morning');
  });

  it('does not let anybody turn round and go home', () => {
    expect(house.actions?.back?.when?.(newGame(house).state)).toBe(false);
  });
});

describe('the way through', () => {
  it('goes from the last entry to the ruin and back to the first page', () => {
    const start = evening();
    expect(start).toMatchObject({
      view: 'room',
      variant: 'now',
      items: [],
      talk: { id: 'pen' },
      flags: { chapter: 11, last: 'evening' },
    });
    const given = run(takePen, start);
    expect(given.flags.last).toBe('given');
    const shut = run([...needle, ...callHer, ...props], given);
    expect(shut.flags).toMatchObject({ oldDoor: 2, herPlace: 'fire', last: 'given' });
    const page = run([...margin, ...wall], shut);
    expect(page).toMatchObject({ view: 'room', variant: 'now', items: [], flags: { last: 'page' } });
    const over = run([...write, { say: 'Do not come here' }], page);
    expect(over).toMatchObject({ view: 'ruinafter', flags: { last: 'ruin', lastWord: 'open' } });
    const end = run([click('after-diary')], over);
    expect(end).toMatchObject({ view: 'first', flags: { last: 'end' } });
    expect(journal(end).margin).toEqual([
      pages.margin.clock.right,
      pages.margin.door.right,
      pages.margin.cabinet.right,
    ]);
    expect(house.actions?.['close-book']?.when?.(end)).toBe(true);
  });

  it('does not need Hester when she has gone with the carrier', () => {
    const shut = run([...takePen, ...needle, ...props], evening({ herWay: 'cart' }));
    expect(shut.flags).toMatchObject({ oldDoor: 2, herPlace: 'upstairs' });
  });

  it('opens saves from before this chapter', () => {
    const now = evening();
    const old = Object.fromEntries(Object.entries(now.flags).filter(([name]) => !(name in LAST)));
    const flags = { ...now.flags, ...LAST, lifted: 2 };
    expect(house.migrate?.({ ...now, flags: old as HouseFlags }, 11)).toEqual({ ...now, flags });
  });
});

describe('what has always been so', () => {
  const given = () => run(takePen, evening());
  const shut = () => run([...needle, ...callHer, ...props], given());

  it('only lets those lines stay in the margin that were always there', () => {
    for (const gap of ['clock', 'door', 'cabinet'] as const)
      for (const what of ['warning', 'wrong'] as const) {
        const before = run(firstPage, given());
        expect(run(note(gap, what), before).flags).toEqual(before.flags);
      }
  });

  it('remembers whether anybody asked for a hint on the first evening', () => {
    const almost = run([...firstPage, ...note('clock'), ...note('door'), click('gap-cabinet')], given());
    const option = 1;
    const last: Action = { type: 'choose', option };
    expect(spoken(almost, last)).toContain('I never asked for them');
    expect(spoken({ ...almost, hints: { clock: 1 } }, last)).toContain('I had asked for them');
  });

  it('only lets the old door be shut when nobody is on the wrong side of it', () => {
    const carried = run([click('last-garden-door'), click('last-prop-right'), back], given());
    expect(run([use('prop', 'last-old-door')], carried)).toMatchObject({
      items: ['prop'],
      flags: { oldDoor: 0 },
    });
    const fell = run([use('prop', 'last-old-door')], run(needle, carried));
    expect(fell.flags.oldDoor).toBe(0);
    expect(run([back, ...callHer, use('prop', 'last-old-door')], fell).flags.oldDoor).toBe(1);
  });

  it('only comes back from the builders when the wall is as he found it', () => {
    const there = run([...leaf, ...toNoon], shut());
    expect(there).toMatchObject({ variant: 'before', items: ['blank-leaf'] });
    for (let n = 0; n < noon.length - 1; n++) {
      const some = run(noon.slice(0, n), there);
      if (some.talk) continue;
      const home: Step[] = some.view === 'door' ? [back, ...toTonight] : toTonight;
      const tried = some.view === 'kitchen' ? run([click('noon-up'), ...home], some) : run(home, some);
      expect(tried.variant).toBe('before');
    }
    expect(run([...noon, ...toTonight], there)).toMatchObject({
      variant: 'now',
      items: [],
      flags: { keyHidden: true, tools: 'boards' },
    });
  });

  it('can not be Hester at the door when she sits at the fire', () => {
    const page = run([...margin, ...wall], shut());
    const last = run(write, page);
    expect(last.talk?.id).toBe('one-more-sentence');
    expect(() => run([{ say: 'only Hester' }], last)).toThrow();
    const away = run([...takePen, ...needle, ...props, ...margin, ...wall], evening({ herWay: 'cart' }));
    expect(run([...write, { say: 'only Hester' }], away).flags.lastWord).toBe('hester');
  });

  it('gives the page to the other hand from the middle on', () => {
    expect(journal(evening()).paragraphs).toEqual(pages.last.left);
    const mine = journal(given());
    expect(mine.paragraphs[0]).toContain(pages.last.left.at(-1));
    expect(mine.paragraphs.length).toBeGreaterThan(3);
  });
});

describe('every order of actions', () => {
  let results: ReturnType<typeof explore<HouseFlags>>[];
  let visited: House[];
  const every = <T>(pick: (r: (typeof results)[number]) => Iterable<T>): T[] =>
    results.flatMap((r) => [...pick(r)]);
  const wrong = (rule: (s: House) => boolean) => visited.filter((s) => !rule(s));

  beforeAll(() => {
    const end = (s: Readonly<House>) => s.flags.last === 'end';
    const found = explore(house, (s) => s.view === 'room', { until: (s) => s.view === 'room' });
    const nights = (['wax', 'cart'] as const).map((herWay) =>
      explore(house, end, { limit: 2_000_000, from: [evening({ herWay })] }),
    );
    results = [found, ...nights];
    visited = every((r) => r.visited).filter((s) => roomOf(s.view) === 'last' || s.flags.chapter === 11);
    for (const { states, actions, shortest } of results)
      console.info(`${states} states, ${actions} actions, shortest way ${shortest?.length} actions`);
  }, 400_000);

  it('never gets stuck, and always gets an answer', () => {
    expect(every((r) => r.deadEnds)).toEqual([]);
    expect(every((r) => r.silent)).toEqual([]);
  });

  it('can be done in one evening, and not by chance', () => {
    expect(results.at(-1)?.shortest?.length).toBeGreaterThan(40);
  });

  it('never says that something does not work', () => {
    for (const line of every((r) => r.spoken))
      expect(line).not.toMatch(/doesn.t work|does not work|can.t do that|nothing happens/i);
  });

  it('never has one thing in two places', () => {
    expect(wrong((s) => s.items.includes('needle') === (s.flags.needle === 'carried'))).toEqual([]);
    expect(wrong((s) => s.items.includes('prop') === s.flags.taken - s.flags.oldDoor > 0)).toEqual([]);
    expect(wrong((s) => s.items.includes('blank-leaf') === (s.flags.leaf === 'carried'))).toEqual([]);
    expect(wrong((s) => s.items.includes('packet') === (s.flags.leaf === 'packet'))).toEqual([]);
    expect(wrong((s) => s.items.includes('point-mallet') === (s.flags.tools === 'carried'))).toEqual([]);
  });

  it('only begins the last page when everything has been done', () => {
    const begun = ['page', 'ruin', 'end'];
    expect(
      wrong((s) => begun.includes(s.flags.last) === (s.flags.chapter === 11 && allDone(s.flags))),
    ).toEqual([]);
  });

  it('never leaves Hester on the wrong side of the door', () => {
    expect(
      wrong((s) => s.flags.herWay !== 'wax' || s.flags.oldDoor === 0 || s.flags.herPlace === 'fire'),
    ).toEqual([]);
    expect(wrong((s) => s.view !== 'kitchen' || s.variant === 'before' || s.flags.oldDoor === 0)).toEqual([]);
  });

  it('always has a hint for what is left to do', () => {
    const lost = visited.filter(
      (s) =>
        !['ruin', 'end'].includes(s.flags.last) &&
        !(s.view === 'room' && s.flags.chapter === 1) &&
        !hintEntries(house, s).some((entry) => !entry.solved),
    );
    expect(lost.map((s) => [s.view, s.flags])).toEqual([]);
  });

  it('has a sound and a show for every cue', () => {
    const cues = createCues(new Mood());
    for (const name of every((r) => r.cues)) if (name !== 'journal') expect(cues).toHaveProperty(name);
  });

  it('has nothing in it that belongs to another page', () => {
    const own = new Set(hotspots.map(({ id }) => id));
    const last = visited.filter((s) => s.flags.chapter === 11);
    const strangers = last.flatMap((s) => hotspotsFor(house, s).filter(({ id }) => !own.has(id)));
    expect([...new Set(strangers.map(({ id }) => id))]).toEqual([]);
  });

  it('has hotspots that are easy to hit and never hidden', () => {
    expect(hardToHit(house, visited)).toEqual([]);
  });

  it('has no event too long for two rows', () => {
    expect(every((r) => r.events).length).toBeGreaterThan(20);
    expect(every((r) => r.events).filter((text) => text.length > 115)).toEqual([]);
  });

  it('has a picture for everything that can be seen', () => {
    const at = (room: string) => visited.filter((s) => roomOf(s.view) === room);
    const passing = [
      ...(['warning', 'wrong'] as const).flatMap((what): Sight[] =>
        (['clock', 'door', 'cabinet'] as const).map((gap) => ({ view: 'first', time: 'now', [gap]: what })),
      ),
      { view: 'lock', time: 'now', key: 'turned' },
      { view: 'olddoor', time: 'now', door: 'ajar', props: 'fallen' },
    ] as Sight[];
    // The page is written on while cues are playing.
    const last = at('last').map(sightOf);
    const words = ['open', 'afraid', 'hester', 'hand'].map((word) => ({
      view: 'page',
      time: 'now',
      last: word,
    }));
    expect(
      missingPictures('last', pictures, { now: {} }, partsOf, [...last, ...passing, ...(words as Sight[])]),
    ).toEqual([]);
    expect(
      missingPictures('study', studyPictures, studyLayout.pictured, studyParts, at('study').map(studySight)),
    ).toEqual([]);
    expect(
      missingPictures(
        'kitchen',
        kitchenPictures,
        kitchenLayout.pictured,
        kitchenParts,
        at('kitchen').map(kitchenSight),
      ),
    ).toEqual([]);
  });

  it('has pictures of the size that is written in the list', () => {
    expect(wrongSizes('last', pictures, LAST_LIGHTS)).toEqual([]);
  });
});
