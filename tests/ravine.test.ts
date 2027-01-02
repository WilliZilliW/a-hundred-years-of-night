import { beforeAll, describe, expect, it } from 'vitest';
import { explore } from '../src/engine/core/explore';
import { hintEntries } from '../src/engine/core/hints';
import { perform } from '../src/engine/core/rules';
import type { Action, GameState } from '../src/engine/core/types';
import { hardToHit } from '../src/engine/view/targets';
import { createCues } from '../src/game/cues';
import { Mood } from '../src/game/mood';
import { journal } from '../src/game/ravine/journal';
import layout from '../src/game/ravine/layout.json';
import { partsOf, sightOf } from '../src/game/ravine/sight';
import { type Index, RAVINE_LIGHTS } from '../src/game/room-art';
import { house } from '../src/game/rules';
import { type HouseFlags, presence, roomOf, VIEWS } from '../src/game/state';
import { tonight } from './begin';
import { missingPictures, wrongSizes } from './pictures';

type House = GameState<HouseFlags>;

const { FIFTH } = await import('../tools/browser.mjs' as string);
const pictures = (await import('../public/art/ravine/index.json' as string)).default as Index;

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

/** The fifth page, after a fourth night that ended well. */
function afternoon(changes: Partial<HouseFlags> = {}): House {
  const state = tonight();
  const flags = { ...state.flags, ...(FIFTH as HouseFlags), chapter: 4 as const };
  return run([{ type: 'do', name: 'turn-page' }], { ...state, flags: { ...flags, ...changes } });
}

const down = [use('rope', 'oak'), click('hole'), say(3), click('hole')];
const inside = [use('candles', 'dark-inside'), click('dark-inside'), click('onward'), click('two-lights')];
const round = [
  click('onward'),
  use('candles', 'near-niches'),
  click('to-ledge'),
  use('candles', 'ledge-niche'),
  click('round'),
];
const dark = [click('pit-out'), use('candle', 'passage-niche'), click('onward'), click('roof-above'), back];
const flood = [click('pit-out'), click('pit-out-wet')];
const home = [click('bark-right'), click('bark-ahead'), click('by-the-sleeve')];
const up = [
  click('rope-in'),
  use('rope-end', 'argus-mouth'),
  click('rope-in'),
  click('oak'),
  click('rope-over-edge'),
  click('rope-over-edge'),
  click('rope-over-edge'),
];
const all = [...down, ...inside, ...round, ...dark, ...flood, ...home, ...up];

describe('the way through', () => {
  it('goes from the edge, round the pit, and back to the edge', () => {
    const end = run(all, afternoon());
    expect(end.flags).toMatchObject({ nineteenthWritten: true, cellarKey: 'lost', squareSeen: true });
    expect(end.items).toEqual([]);
    expect(sightOf(end)).toMatchObject({ view: 'edge', dog: 'safe', rope: 'down' });
    expect(journal(end).paragraphs.at(-1)).toMatch(/what I sai$/);
  });

  it('opens saves from before this chapter', () => {
    const now = afternoon();
    const mine = [
      'rope',
      'sleeve',
      'echo',
      'feet',
      'fathom',
      'lights',
      'cellarKey',
      'squareSeen',
      'river',
      'way',
    ];
    const old = Object.fromEntries(Object.entries(now.flags).filter(([name]) => !mine.includes(name)));
    expect(house.migrate?.({ ...now, flags: old as HouseFlags }, 5)).toEqual(now);
  });

  it('leaves at home whatever he carried', () => {
    const state = tonight();
    const flags = { ...state.flags, ...(FIFTH as HouseFlags), chapter: 4 as const };
    const turned = run([{ type: 'do', name: 'turn-page' }], { ...state, flags, items: ['chisel'] });
    expect(turned.items).toEqual(['rope', 'candles']);
  });
});

describe('the candle in his hand', () => {
  const fourteen = run([...down, ...inside, ...round], afternoon());

  it('has to go before he can see the roof', () => {
    expect(fourteen.flags.lights).toBe(3);
    expect(texts(fourteen, click('roof-above'))).toMatch(/fifteenth that I see/);
    expect(run([click('roof-above')], fourteen).view).toBe('pit');
    const seen = run(dark.slice(0, 4), fourteen);
    expect(seen).toMatchObject({ view: 'above', flags: { squareSeen: true, river: 'comes' } });
  });

  it('stays in his hand until the others are out', () => {
    const early = run([...down, ...inside], afternoon());
    expect(run([use('candle', 'passage-niche')], early).flags.lights).toBe(0);
  });

  it('makes the flames bow one after another, and not all at once', () => {
    const mood = new Mood();
    const pit = run(dark, fourteen);
    expect(presence(pit)).toBe(true);
    mood.follow(pit);
    const lows = { a2: 2, b: 2, b2: 2, fire: 2 };
    for (let s = 0; s < 40; s += 0.05) {
      const light = mood.light(s);
      const levels = Object.keys(lows).map((name) => light[name as keyof typeof lows]);
      expect(levels.filter((level) => level < 0.55).length).toBeLessThanOrEqual(2);
      for (const name of Object.keys(lows) as (keyof typeof lows)[])
        lows[name] = Math.min(lows[name], light[name]);
    }
    for (const low of Object.values(lows)) expect(low).toBeLessThan(0.5);
  });
});

describe('the dark', () => {
  const wet = run([...down, ...inside, ...round, ...dark, ...flood], afternoon());

  it('takes nothing for a wrong way', () => {
    for (const spot of ['bark-left', 'barks-behind', 'listen'])
      expect(run([click(spot)], wet).flags).toEqual(wet.flags);
    const second = run([click('bark-right')], wet);
    for (const spot of ['hester-hand', 'barks-round', 'listen'])
      expect(run([click(spot)], second).flags).toEqual(second.flags);
    const third = run([click('bark-ahead')], second);
    expect(run([click('hester-again')], third).flags).toEqual(third.flags);
  });

  it('tells in words what is heard, and where', () => {
    expect(texts(wet, click('listen'))).toMatch(/on the right.*on the left/);
  });
});

describe('every order of actions', () => {
  let result: ReturnType<typeof explore<HouseFlags>>;
  beforeAll(() => {
    result = explore(house, (s) => s.flags.nineteenthWritten, {
      limit: 2_000_000,
      from: [afternoon()],
      until: (s) => s.flags.chapter > 5,
    });
    // The page after the last one belongs to the next chapter.
    result.visited = result.visited.filter((s) => s.flags.chapter === 5);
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
    expect(wrong((s) => s.items.includes('rope') === (s.flags.rope === 'coil'))).toEqual([]);
    expect(wrong((s) => s.items.includes('rope-end') === (s.flags.rope === 'end'))).toEqual([]);
    expect(wrong((s) => s.items.includes('candles') === s.flags.lights < 3)).toEqual([]);
    expect(
      wrong((s) => s.items.includes('candle') === (s.flags.echo === 'known' && s.flags.lights < 4)),
    ).toEqual([]);
  });

  it('never leaves the place, and never the time', () => {
    expect(
      wrong((s) => s.variant === 'now' && s.flags.chapter === 5 && roomOf(s.view) === 'ravine').map(
        (s) => s.view,
      ),
    ).toEqual([]);
  });

  it('always has a hint for what is left to do', () => {
    const lost = result.visited.filter(
      (s) => !s.flags.nineteenthWritten && !hintEntries(house, s).some((entry) => !entry.solved),
    );
    expect(lost.map((s) => s.flags)).toEqual([]);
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
    expect(
      missingPictures('ravine', pictures, layout.pictured, partsOf, result.visited.map(sightOf)),
    ).toEqual([]);
  });

  it('has pictures of the size that is written in the list', () => {
    expect(wrongSizes('ravine', pictures, RAVINE_LIGHTS)).toEqual([]);
  });

  it('is the only room that has views of these names', () => {
    const names = Object.values(VIEWS).flat();
    expect(names.length).toBe(new Set(names).size);
  });
});
