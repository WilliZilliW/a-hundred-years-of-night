import { beforeAll, describe, expect, it } from 'vitest';
import kitchenPictures from '../public/art/kitchen/index.json';
import studyPictures from '../public/art/study/index.json';
import { explore } from '../src/engine/core/explore';
import { hintEntries } from '../src/engine/core/hints';
import { perform } from '../src/engine/core/rules';
import type { Action, GameState } from '../src/engine/core/types';
import { hardToHit } from '../src/engine/view/targets';
import { createCues } from '../src/game/cues';
import kitchenLayout from '../src/game/kitchen/layout.json';
import * as kitchen from '../src/game/kitchen/sight';
import { Mood } from '../src/game/mood';
import type { Index } from '../src/game/room-art';
import { UPSTAIRS_LIGHTS } from '../src/game/room-art';
import { house } from '../src/game/rules';
import { type HouseFlags, presence, roomOf } from '../src/game/state';
import studyLayout from '../src/game/study/layout.json';
import * as study from '../src/game/study/sight';
import { journal } from '../src/game/upstairs/journal';
import layout from '../src/game/upstairs/layout.json';
import { partsOf, sightOf } from '../src/game/upstairs/sight';
import { tonight } from './begin';
import { missingPictures, wrongSizes } from './pictures';

type House = GameState<HouseFlags>;

const { FOURTH } = await import('../tools/browser.mjs' as string);
const upstairsPictures = (await import('../public/art/upstairs/index.json' as string)).default as Index;

const click = (hotspot: string): Action => ({ type: 'click', hotspot });
const use = (item: string, hotspot: string): Action => ({ type: 'use', item, hotspot });
const say = (option: number): Action => ({ type: 'choose', option });
const back: Action = { type: 'do', name: 'back' };

const run = (actions: Action[], from: House): House =>
  actions.reduce((state, action) => perform(house, state, action).state, from);
const texts = (state: House, action: Action) =>
  perform(house, state, action)
    .effects.flatMap((e) => (e.type === 'say' ? [e.line.text] : []))
    .join(' ');

/** The fourth evening, after a third one that ended well. */
function evening(changes: Partial<HouseFlags> = {}): House {
  const state = tonight();
  const flags = { ...state.flags, ...(FOURTH as HouseFlags), chapter: 3 as const, blind: 1 as const };
  return run([{ type: 'do', name: 'turn-page' }], { ...state, flags: { ...flags, ...changes } });
}

const to = (time: 'before' | 'now' | 'later', from: 'before' | 'now' | 'later') => [
  click(from === 'now' ? 'clock' : `clock-${from}`),
  click(`mark-${time}`),
];
const first = [click('to-kitchen-fourth'), click('steps-up')];
const word = [click('rungs-before'), click('lump'), use('lump', 'place-over-door'), back];
const rose = [click('rose-sack'), use('rose', 'window-before-up'), back];
const bell = [
  click('bell-box'),
  click('stair-door-before'),
  click('to-kitchen-fourth-before'),
  use('bell', 'bell-wire-before'),
  click('steps-before'),
];
const agree = [click('to-kitchen-fourth'), click('hester'), say(1), say(0), click('steps-up')];
const prepare = [
  ...first,
  ...to('before', 'now'),
  click('up-before'),
  ...word,
  ...rose,
  ...bell,
  ...to('now', 'before'),
];
const sit = [click('armchair'), say(0)];
const night = [
  click('night-up'),
  click('night-rungs'),
  click('night-stone'),
  back,
  click('night-window'),
  click('night-crank'),
  click('stair-door'),
  click('to-kitchen-fourth'),
  click('steps-up'),
];

describe('the way through', () => {
  it('goes from the wind to the page', () => {
    const state = run([...prepare, ...agree, ...sit, ...night, { type: 'do', name: 'write' }], evening());
    expect(state.flags).toMatchObject({ night: 'over', eleventhWritten: true });
    expect(state.items).toEqual([]);
    expect(journal(state).margin?.join()).toMatch(/I who rang/);
  });

  it('shows how tonight will go, and that it has changed', () => {
    const before = run([...first, ...to('later', 'now')], evening());
    expect(study.sightOf(before).door).toBe('forced');
    const up = run([click('up-later')], before);
    expect(sightOf(up)).toMatchObject({ window: 'broken', pipe: 'irons', coping: 'corner' });
    const down = run([click('to-kitchen-fourth-later')], before);
    expect(kitchen.sightOf(down)).toMatchObject({ back: 'open', bell: 'wire' });
    const after = run([...prepare, ...agree, ...to('later', 'now')], evening());
    expect(study.sightOf(after).door).toBe('standing');
    expect(sightOf(run([click('up-later')], after))).toMatchObject({ window: 'stems', coping: 'door' });
    expect(kitchen.sightOf(run([click('to-kitchen-fourth-later')], after))).toMatchObject({
      back: 'guarded',
      bell: 'hung',
      chair: 'one',
    });
  });

  it('remembers what he told his sister', () => {
    const end = (confessed: 'told' | 'hid') =>
      run([...prepare, ...agree, ...sit, ...night.slice(0, 7)], evening({ confessed }));
    expect(texts(end('told'), click('to-kitchen-fourth'))).toMatch(/All three bolts are home/);
    expect(texts(end('hid'), click('to-kitchen-fourth'))).toMatch(/Two of the bolts are drawn/);
  });

  it('opens saves from before this chapter', () => {
    const now = evening();
    const old = Object.fromEntries(
      Object.entries(now.flags).filter(([name]) => !['word', 'lump', 'rose', 'bell', 'night'].includes(name)),
    );
    expect(house.migrate?.({ ...now, flags: old }, 4)).toEqual(now);
  });
});

describe('sitting down too early', () => {
  const cases: [string, Action[], keyof HouseFlags][] = [
    ['nothing is ready', first, 'doorSeen'],
    [
      'only the stone',
      [
        ...first,
        ...to('before', 'now'),
        click('up-before'),
        ...word,
        click('stair-door-before'),
        ...to('now', 'before'),
      ],
      'glassSeen',
    ],
    ['all but Hester', prepare, 'openSeen'],
  ];
  it.each(cases)('costs nothing and shows what gives way: %s', (_, actions, seen) => {
    const state = run(actions, evening());
    const woken = run(sit, state);
    expect(woken.flags).toEqual({ ...state.flags, [seen]: true });
    expect([woken.view, woken.variant, woken.items]).toEqual(['room', 'now', state.items]);
  });
});

describe('every order of actions', () => {
  let result: ReturnType<typeof explore<HouseFlags>>;
  beforeAll(() => {
    result = explore(house, (s) => s.flags.eleventhWritten, {
      limit: 2_000_000,
      from: [evening({ plateFell: true })],
      until: (s) => s.flags.chapter > 4,
    });
    console.info(
      `${result.states} states, ${result.actions} actions, shortest way ${result.shortest?.length} actions`,
    );
  }, 240_000);

  const wrong = (rule: (s: House) => boolean) => result.visited.filter((s) => !rule(s));

  it('never gets stuck, and always gets an answer', () => {
    expect(result.deadEnds).toEqual([]);
    expect(result.silent).toEqual([]);
  });

  it('never says that something does not work', () => {
    for (const line of result.spoken)
      expect(line).not.toMatch(/doesn.t work|does not work|can.t do that|nothing happens/i);
  });

  it('never has one thing in two places', () => {
    expect(result.visited.length).toBeGreaterThan(1000);
    for (const [item, flag] of [
      ['lump', 'lump'],
      ['rose', 'rose'],
      ['bell', 'bell'],
    ] as const)
      expect(wrong((s) => s.items.includes(item) === (s.flags[flag] === 'carried'))).toEqual([]);
  });

  it('only lets the night begin when everything is ready, and keeps him in it', () => {
    expect(
      wrong(({ flags: f }) => f.night === 'none' || (f.word === 'door' && f.rose === 'planted' && f.agreed)),
    ).toEqual([]);
    expect(wrong((s) => !presence(s) || (s.variant === 'now' && roomOf(s.view) !== 'kitchen'))).toEqual([]);
  });

  it('begins in one of few houses, whichever way the third night went', () => {
    const ways = [
      evening(),
      evening({ chalk: false, placeSeen: false, leanSeen: false, blind: 0, candle: 'lid' }),
      evening({ wentBack: false, knocked: false }),
    ].map((s) => JSON.stringify(s.flags));
    expect(new Set(ways).size).toBe(1);
  });

  it('always has a hint for what is left to do', () => {
    const lost = result.visited.filter(
      (s) => s.flags.night !== 'over' && !hintEntries(house, s).some((entry) => !entry.solved),
    );
    expect(lost).toEqual([]);
  });

  it('has a sound and a show for every cue', () => {
    const cues = createCues(new Mood());
    for (const name of result.cues) if (name !== 'journal') expect(cues).toHaveProperty(name);
  });

  it('has hotspots that are easy to hit and never hidden', () => {
    expect(hardToHit(house, result.visited)).toEqual([]);
  });

  it('has no event too long for two rows', () => {
    expect(result.events.size).toBeGreaterThan(5);
    expect([...result.events].filter((text) => text.length > 115)).toEqual([]);
  });

  it('has a picture for everything that can be seen', () => {
    const inRoom = (room: string) => result.visited.filter((s) => roomOf(s.view) === room);
    expect(
      missingPictures(
        'upstairs',
        upstairsPictures,
        layout.pictured,
        partsOf,
        inRoom('upstairs').map(sightOf),
      ),
    ).toEqual([]);
    const down = kitchenPictures as unknown as Index;
    expect(
      missingPictures(
        'kitchen',
        down,
        kitchenLayout.pictured,
        kitchen.partsOf,
        inRoom('kitchen').map(kitchen.sightOf),
      ),
    ).toEqual([]);
    const above = studyPictures as unknown as Index;
    expect(
      missingPictures(
        'study',
        above,
        studyLayout.pictured,
        study.partsOf,
        inRoom('study').map(study.sightOf),
      ),
    ).toEqual([]);
  });

  it('has pictures of the size that is written in the list', () => {
    expect(wrongSizes('upstairs', upstairsPictures, UPSTAIRS_LIGHTS)).toEqual([]);
  });
});
