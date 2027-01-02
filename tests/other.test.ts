import { beforeAll, describe, expect, it } from 'vitest';
import { explore } from '../src/engine/core/explore';
import { hintEntries } from '../src/engine/core/hints';
import { perform } from '../src/engine/core/rules';
import type { Action, GameState } from '../src/engine/core/types';
import { hardToHit } from '../src/engine/view/targets';
import { createCues } from '../src/game/cues';
import { Mood } from '../src/game/mood';
import { journal } from '../src/game/other/journal';
import { partsOf, sightOf } from '../src/game/other/sight';
import { below, OTHER, ready } from '../src/game/other/state';
import { type Index, OTHER_LIGHTS } from '../src/game/room-art';
import { house } from '../src/game/rules';
import { type HouseFlags, presence } from '../src/game/state';
import { tonight } from './begin';
import { missingPictures, wrongSizes } from './pictures';

type House = GameState<HouseFlags>;

const { NINTH } = await import('../tools/browser.mjs' as string);
const pictures = (await import('../public/art/other/index.json' as string)).default as Index;

const click = (hotspot: string): Action => ({ type: 'click', hotspot });
const use = (item: string, hotspot: string): Action => ({ type: 'use', item, hotspot });
const say = (option: number): Action => ({ type: 'choose', option });

const run = (actions: Action[], from: House): House =>
  actions.reduce((state, action) => perform(house, state, action).state, from);
const effects = (state: House, action: Action) => perform(house, state, action).effects;
const cuesOf = (state: House, action: Action) =>
  effects(state, action).flatMap((e) => (e.type === 'cue' ? [e.name] : []));

/** He has written down the end of the world, and turns the page. */
function front(changes: Partial<HouseFlags> = {}): House {
  const state = tonight();
  const flags = { ...state.flags, ...(NINTH as HouseFlags), sixteenthWritten: true, ...changes };
  return run([{ type: 'do', name: 'turn-page' }], { ...state, view: 'run', flags });
}

const enter = [click('garden-door-there'), click('slit-there')];
// What the doors and the stairs ask: kitchen, empty bedroom, Hester\u2019s room, and then the latch.
const toKitchen = [click('there-door'), say(0)];
const toGuest = [click('there-door'), say(1)];
const toHers = [click('there-door'), say(2)];
const latch = [click('there-door'), say(3)];
const fromHers = { guest: [click('there-her-door'), say(0)], study: [click('there-her-door'), say(1)] };
const fromKitchen = { guest: [click('there-stairs'), say(1)], study: [click('there-stairs'), say(2)] };
const fire = [click('there-ewer'), use('green-ewer', 'there-her-fire')];
const shortWay = [
  ...toHers,
  ...fire,
  click('there-her-door'),
  say(2),
  click('there-cup'),
  ...fromKitchen.study,
  ...latch,
  ...toGuest,
  click('there-crank'),
];
const finish = [click('dawn-argus'), say(3), say(0), click('dawn-page')];

describe('the way through', () => {
  it('goes from the plain to the morning after', () => {
    const start = front();
    expect(start).toMatchObject({
      view: 'gfront',
      variant: 'now',
      items: [],
      flags: { chapter: 9, other: 'front' },
    });
    const inside = run(enter, start);
    expect(inside).toMatchObject({ view: 'gstudy', flags: { other: 'inside' } });
    const home = run(shortWay, inside);
    expect(home).toMatchObject({ view: 'dawn', items: [], flags: { other: 'home', homeDoor: 'shut' } });
    const end = run(finish, home);
    expect(end.flags).toMatchObject({ heap: true, homeDoor: 'ajar', seventeenthWritten: true });
    expect(journal(end).margin).toEqual(['She heard.']);
  });

  it('lets him in by the door and the window in any order', () => {
    expect(run([...enter].reverse(), front()).flags.other).toBe('inside');
  });

  it('opens saves from before this chapter', () => {
    const now = front();
    const old = Object.fromEntries(Object.entries(now.flags).filter(([name]) => !(name in OTHER)));
    const flags = { ...now.flags, ...OTHER };
    expect(house.migrate?.({ ...now, flags: old as HouseFlags }, 9)).toEqual({ ...now, flags });
  });
});

describe('what Hester hears', () => {
  const inside = () => run(enter, front());

  it('is nothing at all while she sleeps', () => {
    const rung = run([...toGuest, click('there-crank')], inside());
    expect(rung.flags).toMatchObject({ blamedWind: false, wentPast: false, nearer: 0 });
  });

  it('is the wind, as long as she has not seen the sign', () => {
    const up = run([...toHers, ...fire, ...fromHers.guest], inside());
    expect(below(up.flags)).toBe(true);
    expect(run([click('there-crank')], up).flags).toMatchObject({ blamedWind: true, other: 'inside' });
  });

  it('is somebody, but the door is shut', () => {
    const asked = run([...toHers, ...fire, click('there-her-door'), say(2), click('there-cup')], inside());
    expect(asked.flags.asksWhere).toBe(true);
    const rung = run([...fromKitchen.guest, click('there-crank')], asked);
    expect(rung).toMatchObject({ view: 'gguest', flags: { wentPast: true, other: 'inside' } });
  });

  it('shuts an open door again, until she knows that it is not the draught', () => {
    const early = run([...latch, ...toHers, ...fire], inside());
    expect(early.flags.greenDoor).toBe('shut');
    const again = run([...fromHers.study, ...latch], early);
    expect(again.flags.greenDoor).toBe('shut');
    const asked = run([...toKitchen, click('there-cup'), ...fromKitchen.study, ...latch], again);
    expect(asked.flags.greenDoor).toBe('open');
    expect(ready(asked.flags)).toBe(true);
  });

  it('can be told in any order', () => {
    // The sign first, then the fire, and the door last.
    const cup = run([...toKitchen, click('there-cup')], inside());
    expect(cup.flags.asksWhere).toBe(false);
    const seen = run([click('there-stairs'), say(0), ...fire], cup);
    expect(seen.flags.asksWhere).toBe(true);
    expect(run([...fromHers.study, ...latch, ...toGuest, click('there-crank')], seen).flags.other).toBe(
      'home',
    );
  });

  it('does not wake her when she can mend it in her sleep', () => {
    const before = run(toHers, inside());
    expect(run([click('there-her-blind')], before).flags).toEqual(before.flags);
    expect(cuesOf(before, click('there-her-blind'))).toEqual(['her-blind-there', 'she-turns-over']);
  });
});

describe('the morning', () => {
  const home = (changes: Partial<HouseFlags> = {}) => run([...enter, ...shortWay], front(changes));
  const spoken = (state: House, action: Action) =>
    effects(state, action)
      .flatMap((e) => (e.type === 'say' ? [e.line.text] : []))
      .join(' ');

  it('remembers what the player advised her to do', () => {
    const asks = (advice: HouseFlags['advice']) =>
      spoken(run([click('dawn-argus')], home({ advice })), say(0));
    expect(asks('tell')).toContain('Somebody asked me to');
    expect(asks('keep')).toContain('It was morning');
    expect(asks('none')).toContain('as if it had been a view');
  });

  it('remembers how he came by the ring', () => {
    const alive = run([...enter, ...shortWay], front({ collar: 'alive' }));
    expect(spoken(alive, click('dawn-argus'))).toContain('He lifted his chin for me');
    expect(spoken(home(), click('dawn-argus'))).toContain('I have picked it up once already');
  });

  it('does not let him write before he has seen to both of them', () => {
    expect(run([click('dawn-page')], home()).flags.seventeenthWritten).toBe(false);
    expect(run([click('dawn-argus'), say(0), click('dawn-page')], home()).flags.seventeenthWritten).toBe(
      false,
    );
  });
});

describe('every order of actions', () => {
  let result: ReturnType<typeof explore<HouseFlags>>;
  beforeAll(() => {
    result = explore(house, (s) => s.flags.seventeenthWritten, {
      limit: 2_000_000,
      from: [front()],
      until: (s) => s.flags.chapter > 9,
    });
    // The page after the last one belongs to the next chapter.
    result.visited = result.visited.filter((s) => s.flags.chapter === 9);
    console.info(
      `${result.states} states, ${result.actions} actions, shortest way ${result.shortest?.length} actions`,
    );
  }, 240_000);

  const wrong = (rule: (s: House) => boolean) => result.visited.filter((s) => !rule(s));

  it('never gets stuck, and always gets an answer', () => {
    expect(result.deadEnds).toEqual([]);
    expect(result.silent).toEqual([]);
  });

  it('can be done in one night, and not by chance', () => {
    expect(result.shortest?.length).toBeGreaterThan(14);
  });

  it('never says that something does not work', () => {
    for (const line of result.spoken)
      expect(line).not.toMatch(/doesn.t work|does not work|can.t do that|nothing happens/i);
  });

  it('never has one thing in two places', () => {
    expect(wrong((s) => s.items.includes('green-ewer') === (s.flags.greenEwer === 'carried'))).toEqual([]);
    expect(wrong((s) => s.items.length <= 1)).toEqual([]);
  });

  it('is always where the page says that it is', () => {
    expect(wrong((s) => s.variant === 'now' && s.flags.chapter === 9)).toEqual([]);
    expect(wrong((s) => (s.view === 'gfront') === (s.flags.other === 'front'))).toEqual([]);
    expect(wrong((s) => (s.view === 'dawn') === (s.flags.other === 'home'))).toEqual([]);
    expect(wrong((s) => !presence(s))).toEqual([]);
  });

  it('comes home only when everything is there', () => {
    expect(wrong((s) => s.flags.other !== 'home' || ready(s.flags))).toEqual([]);
  });

  it('always has a hint for what is left to do', () => {
    const lost = result.visited.filter(
      (s) =>
        !s.flags.seventeenthWritten &&
        // Until he has tried to wake him he has only to look round.
        (s.flags.other !== 'inside' || s.flags.metHimself) &&
        !hintEntries(house, s).some((entry) => !entry.solved),
    );
    expect(lost.map((s) => [s.view, s.flags])).toEqual([]);
  });

  it('has a sound and a show for every cue', () => {
    const cues = createCues(new Mood());
    for (const name of result.cues) if (name !== 'journal') expect(cues).toHaveProperty(name);
  });

  it('has hotspots that are easy to hit and never hidden', () => {
    expect(hardToHit(house, result.visited)).toEqual([]);
  });

  it('has no event too long for two rows', () => {
    expect(result.events.size).toBeGreaterThan(10);
    expect([...result.events].filter((text) => text.length > 115)).toEqual([]);
  });

  it('has a picture for everything that can be seen', () => {
    expect(missingPictures('other', pictures, { now: {} }, partsOf, result.visited.map(sightOf))).toEqual([]);
  });

  it('has pictures of the size that is written in the list', () => {
    expect(wrongSizes('other', pictures, OTHER_LIGHTS)).toEqual([]);
  });
});
