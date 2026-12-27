import { beforeAll, describe, expect, it } from 'vitest';
import { explore } from '../src/engine/core/explore';
import { hotspotsFor, newGame, perform } from '../src/engine/core/rules';
import type { Action, GameState, HotspotDef } from '../src/engine/core/types';
import { boundsOf } from '../src/engine/view/hotspots';
import { createCues } from '../src/game/study/cues';
import { Mood } from '../src/game/study/mood';
import { study } from '../src/game/study/rules';
import { START, type StudyFlags } from '../src/game/study/state';

const click = (hotspot: string): Action => ({ type: 'click', hotspot });
const use = (item: string, hotspot: string): Action => ({ type: 'use', item, hotspot });
const back: Action = { type: 'do', name: 'back' };
const write: Action = { type: 'do', name: 'write' };

function run(actions: Action[], from = newGame(study).state): GameState<StudyFlags> {
  return actions.reduce((state, a) => perform(study, state, a).state, from);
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

/** The inventory and the buttons lie on top of the picture. */
const HUD = [
  { x: 0, y: 950, w: 380, h: 130 },
  { x: 1460, y: 966, w: 460, h: 114 },
];
const MIN = 83;

/** Lays a grid over every hotspot and counts the part of it that can really be clicked. */
function hardToHit(spots: HotspotDef<StudyFlags>[]): string[] {
  const boxes = spots.map((h) => boundsOf(h.area));
  const inside = (b: { x: number; y: number; w: number; h: number }, x: number, y: number) =>
    x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
  return boxes.flatMap((box, i) => {
    const step = 8;
    let free = 0;
    for (let x = box.x + step / 2; x < box.x + box.w; x += step)
      for (let y = box.y + step / 2; y < box.y + box.h; y += step)
        if (![...boxes.slice(i + 1), ...HUD].some((b) => inside(b, x, y))) free += step * step;
    const id = spots[i]?.id ?? '';
    if (Math.min(box.w, box.h) < MIN) return [`${id} is only ${box.w} x ${box.h}`];
    if (box.x < 0 || box.y < 0 || box.x + box.w > 1920 || box.y + box.h > 1080) return [`${id} is outside`];
    return free < MIN * MIN * 0.75 ? [`${id} is mostly covered: ${free} square units free`] : [];
  });
}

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

describe('every order of actions', () => {
  let result: ReturnType<typeof explore<StudyFlags>>;
  beforeAll(() => {
    result = explore(study, (s) => s.flags.written, 2_000_000);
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

  const wrong = (rule: (s: GameState<StudyFlags>) => boolean) => result.visited.filter((s) => !rule(s));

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
    const sets = new Map<string, HotspotDef<StudyFlags>[]>();
    for (const state of result.visited) {
      const spots = hotspotsFor(study, state);
      sets.set(spots.map((h) => h.id).join(), spots);
    }
    const problems = new Set<string>();
    for (const spots of sets.values()) for (const problem of hardToHit(spots)) problems.add(problem);
    expect([...problems]).toEqual([]);
  });

  it('never lets the door give in before the player has looked at it', () => {
    expect(wrong((s) => s.flags.pressure >= 1 === s.flags.bent)).toEqual([]);
  });
});

describe('the light', () => {
  it('starts the browser tests from the same flags as the game', async () => {
    const { START: copy } = await import('../tools/browser.mjs' as string);
    expect(copy).toEqual(START);
  });

  it('sinks when something is there, and only then', () => {
    const mood = new Mood();
    const { state } = newGame(study);
    const level = (s: GameState<StudyFlags>) => {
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
