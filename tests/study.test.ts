import { beforeAll, describe, expect, it } from 'vitest';
import pictures from '../public/art/study/index.json';
import { explore } from '../src/engine/core/explore';
import { hotspotsFor, perform } from '../src/engine/core/rules';
import type { Action, GameState } from '../src/engine/core/types';
import { hardToHit } from '../src/engine/view/targets';
import { createCues } from '../src/game/cues';
import { Mood } from '../src/game/mood';
import { DAY_PICTURE, type Index } from '../src/game/room-art';
import { house } from '../src/game/rules';
import { type HouseFlags, START } from '../src/game/state';
import layout from '../src/game/study/layout.json';
import { partsOf, type Sight, sightOf } from '../src/game/study/sight';
import { STUDY } from '../src/game/study/state';
import { tonight } from './begin';
import { missingPictures, wrongSizes } from './pictures';

const click = (hotspot: string): Action => ({ type: 'click', hotspot });
const use = (item: string, hotspot: string): Action => ({ type: 'use', item, hotspot });
const back: Action = { type: 'do', name: 'back' };
const write: Action = { type: 'do', name: 'write' };

function run(actions: Action[], from = tonight()): GameState<HouseFlags> {
  return actions.reduce((state, a) => perform(house, state, a).state, from);
}

const start = [click('right-wall'), back, click('clock'), click('pendulum')];
const toBefore = [click('clock-later'), click('mark-before')];
const getKey = [click('right-wall-before'), click('marked-stone'), click('packet'), back];
const setStop = [click('right-wall-before'), click('dressed-stone'), use('stop', 'gap'), back];
const home = [click('clock-before'), click('mark-now')];
const getPlanks = [click('cabinet'), use('key', 'cabinet-door'), click('planks'), back];
const finish = [
  click('right-wall'),
  use('planks', 'garden-door'),
  click('first-prop'),
  click('second-prop'),
  write,
];

const index = pictures as unknown as Index;

describe('the way through', () => {
  it('works with the key first', () => {
    const end = run([...start, ...toBefore, ...getKey, ...setStop, ...home, ...getPlanks, ...finish]);
    expect(end.flags).toMatchObject({ written: true, braced: 3 });
    expect(end.items).toEqual([]);
  });

  it('works with the stone last, after the planks have skidded', () => {
    const early = run([...start, ...toBefore, ...getKey, ...home, ...getPlanks, click('right-wall')]);
    const skid = run([use('planks', 'garden-door')], early);
    expect(skid.items).toEqual(['planks']);
    expect(skid.flags.floorMet).toBe(true);
    const end = run([back, click('clock'), click('mark-before'), ...setStop, ...home, ...finish], skid);
    expect(end.flags.written).toBe(true);
  });
});

describe('the first journey', () => {
  const said = (state: GameState<HouseFlags>, action: Action) =>
    perform(house, state, action)
      .effects.flatMap((e) => (e.type === 'say' ? [e.line.text] : []))
      .join(' ');
  const arrived = () => run(start);

  it('does not let him understand at once', () => {
    const stopped = run(start.slice(0, -1));
    expect(said(stopped, click('pendulum'))).not.toMatch(/years/);
    expect(arrived().flags.understood).toBe(false);
  });

  it('lets him understand at the first proof, once, whichever it is', () => {
    const proofs = [
      [click('table-later')],
      [click('right-wall-later'), click('hollow')],
      [click('clock-later')],
    ];
    for (const proof of proofs) {
      const before = run(proof.slice(0, -1), arrived());
      const last = proof.at(-1) as Action;
      expect(said(before, last)).toMatch(/a hundred years went by/);
      const after = run([last], before);
      expect(after.flags.understood).toBe(true);
      for (const other of ['table-later', 'clock-later'])
        expect(said(after.view === 'room' ? after : run([back], after), click(other))).not.toMatch(/went by/);
    }
  });

  it('gives him his dry humour back on the next visit', () => {
    const chair = click('armchair-later');
    expect(said(arrived(), chair)).not.toMatch(/offended/);
    const again = run(
      [click('clock-later'), click('mark-now'), click('clock'), click('mark-later')],
      arrived(),
    );
    expect(said(again, chair)).toMatch(/offended/);
  });

  it('opens saves from before this moment existed', () => {
    const { understood: _, ...flags } = arrived().flags;
    expect(house.migrate?.({ ...arrived(), flags }, 1)?.flags).toEqual({
      ...START,
      ...flags,
      understood: true,
    });
  });

  it('opens saves from before the second chapter', () => {
    const now = arrived();
    const old = Object.fromEntries(Object.entries(now.flags).filter(([name]) => name in STUDY));
    expect(house.migrate?.({ ...now, flags: old }, 2)).toEqual(now);
  });
});

describe('what happens, as against what a click tells', () => {
  const lines = (state: GameState<HouseFlags>, action: Action) =>
    perform(house, state, action).effects.flatMap((e) => (e.type === 'say' ? [e.line] : []));
  const bent = () => run(start.slice(0, -1));
  const later = () => run(start);
  const past = () => run([...start, ...toBefore]);

  it('stands apart when something happens', () => {
    const events: [GameState<HouseFlags>, Action, RegExp][] = [
      [tonight(), click('right-wall'), /clock has stopped/],
      [bent(), click('pendulum'), /What is this/],
      [run([click('clock-later')], later()), click('mark-before'), /Daylight/],
      [run([click('clock-before')], past()), click('mark-now'), /Candles/],
    ];
    for (const [state, action, event] of events) {
      const apart = lines(state, action).filter((l) => l.apart);
      expect(apart.map((l) => l.text).join(' ')).toMatch(event);
    }
  });

  it('stays in the box when a click only tells about a thing', () => {
    for (const state of [bent(), run([back], bent()), past(), run([click('right-wall-before')], past())])
      for (const spot of hotspotsFor(house, state)) {
        if (spot.kind !== 'look') continue;
        expect(lines(state, click(spot.id)).filter((l) => l.apart)).toEqual([]);
      }
  });
});

describe('every order of actions', () => {
  let result: ReturnType<typeof explore<HouseFlags>>;
  beforeAll(() => {
    // The next page is explored by itself, in kitchen.test.ts.
    result = explore(house, (s) => s.flags.written, {
      limit: 2_000_000,
      from: [tonight()],
      until: (s) => s.flags.chapter > 1,
    });
    console.info(
      `${result.states} states, ${result.actions} actions, shortest way ${result.shortest?.length} actions`,
    );
  }, 60_000);

  it('never gets stuck, and always gets an answer', () => {
    expect(result.deadEnds).toEqual([]);
    expect(result.silent).toEqual([]);
  });

  it('never says that something does not work', () => {
    for (const line of result.spoken)
      expect(line).not.toMatch(/doesn.t work|does not work|can.t do that|nothing happens/i);
  });

  const wrong = (rule: (s: GameState<HouseFlags>) => boolean) => result.visited.filter((s) => !rule(s));

  it('never lets him leave the first ruin without understanding it', () => {
    expect(wrong((s) => !s.flags.ran || s.variant === 'later' || s.flags.understood)).toEqual([]);
  });

  it('shows the later time before the time of the builders', () => {
    expect(wrong((s) => !s.flags.sawBefore || s.flags.ran)).toEqual([]);
  });

  it('never has one thing in two places', () => {
    const { visited } = result;
    expect(visited.length).toBeGreaterThan(1000);
    expect(
      wrong(
        ({ items, flags }) => items.includes('key') === (flags.keyStone === 'empty' && !flags.cabinetOpen),
      ),
    ).toEqual([]);
    expect(wrong(({ items, flags }) => items.includes('stop') === (flags.stop === 'carried'))).toEqual([]);
    expect(wrong(({ items, flags }) => items.includes('planks') === (flags.planks === 'carried'))).toEqual(
      [],
    );
  });

  it('has a sound and a show for every cue', () => {
    const cues = createCues(new Mood());
    for (const name of result.cues) if (name !== 'journal') expect(cues).toHaveProperty(name);
  });

  it('has hotspots that are easy to hit and never hidden', () => {
    expect(hardToHit(house, result.visited)).toEqual([]);
  });

  it('has a picture for everything that can be seen', () => {
    const sights = result.visited.flatMap((state): Sight[] => {
      const sight = sightOf(state);
      // Only ever seen for a moment, when something comes to the window.
      const passing = ['dark', 'near', 'face', 'broken'] as const;
      return [
        sight,
        ...(sight.time === 'now' ? passing.map((sideWindow) => ({ ...sight, sideWindow })) : []),
      ];
    });
    expect(missingPictures('study', index, layout.pictured, partsOf, sights)).toEqual([]);
  });

  it('has pictures of the size that the list says', () => {
    expect(Object.keys(index)).toHaveLength(12);
    expect(wrongSizes('study', index)).toEqual([]);
  });

  it('can move the pendulum by itself wherever it can be seen to swing', () => {
    const still: string[] = [];
    for (const state of result.visited) {
      const { view, time, pendulum } = sightOf(state);
      if (time === 'before' || (view !== 'room' && view !== 'clock')) continue;
      const picture = index[`${view}-${time}`];
      if (!picture?.swing || !picture.parts.pendulum?.[pendulum]) still.push(`${view}-${time} ${pendulum}`);
    }
    expect([...new Set(still)]).toEqual([]);
  });

  it('has no event too long for two rows', () => {
    expect(result.events.size).toBeGreaterThan(5);
    expect([...result.events].filter((text) => text.length > 115)).toEqual([]);
  });

  it('never lets the door give in before the player has looked at it', () => {
    expect(wrong((s) => s.flags.pressure >= 1 === s.flags.bent)).toEqual([]);
  });
});

describe('the light', () => {
  it('lets the days run past in the view that has a picture of them', () => {
    const state = tonight();
    const stopped = run([click('right-wall'), back, click('clock')], state);
    const { effects } = perform(house, stopped, click('pendulum'));
    const cue = effects.findIndex((e) => e.type === 'cue' && e.name === 'clock-runs');
    const shown = effects.slice(0, cue).findLast((e) => e.type === 'show');
    expect(shown?.type === 'show' && `${shown.state.view}-${shown.state.variant}`).toBe(DAY_PICTURE);
  });

  it('starts the browser tests from the same flags as the game', async () => {
    const { START: copy } = await import('../tools/browser.mjs' as string);
    expect(copy).toEqual(START);
  });

  it('sinks when something is there, and only then', () => {
    const mood = new Mood();
    const state = tonight();
    const level = (s: GameState<HouseFlags>) => {
      mood.follow(s);
      let light = mood.light(0);
      for (let t = 0; t < 8; t += 0.05) light = mood.light(t);
      return light.a + light.a2;
    };
    expect(level(state)).toBeGreaterThan(0.85);
    expect(level({ ...state, flags: { ...state.flags, bent: true } })).toBeLessThan(0.4);
    expect(level({ ...state, flags: { ...state.flags, bent: true, ran: true } })).toBeGreaterThan(0.85);
  });

  it('never flickers enough to count as a flash', () => {
    const mood = new Mood();
    let [low, high] = [9, 0];
    for (let t = 0; t < 120; t += 1 / 60) {
      const light = mood.light(t);
      const total = (light.a + light.a2 + light.b + light.b2) / 2;
      if (t > 5) [low, high] = [Math.min(low, total), Math.max(high, total)];
    }
    expect(high - low).toBeLessThan(0.2);
  });
});
