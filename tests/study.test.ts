import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import pictures from '../public/art/study/index.json';
import { explore } from '../src/engine/core/explore';
import { hotspotsFor, newGame, perform } from '../src/engine/core/rules';
import type { Action, GameState, HotspotDef } from '../src/engine/core/types';
import { boundsOf } from '../src/engine/view/hotspots';
import { DAY_PICTURE, type Index, partsOf, rowsOf } from '../src/game/study/art';
import { createCues } from '../src/game/study/cues';
import layout from '../src/game/study/layout.json';
import { Mood } from '../src/game/study/mood';
import { study } from '../src/game/study/rules';
import { type Sight, sightOf } from '../src/game/study/sight';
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

/** Width and height from the first bytes of a WebP file, in each of its three forms. */
function sizeOf(file: string): [number, number] {
  const b = readFileSync(file);
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (kind === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
  }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

const index = pictures as unknown as Index;
const art = 'public/art/study';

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

describe('the first journey', () => {
  const said = (state: GameState<StudyFlags>, action: Action) =>
    perform(study, state, action)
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
    expect(study.migrate?.({ ...arrived(), flags }, 1)?.flags).toEqual({ ...flags, understood: true });
  });
});

describe('what the player must not miss', () => {
  const lines = (state: GameState<StudyFlags>, action: Action) =>
    perform(study, state, action).effects.flatMap((e) => (e.type === 'say' ? [e.line] : []));
  const bent = () => run(start.slice(0, -1));
  const later = () => run(start);
  const past = () => run([...start, ...toBefore]);

  it('has a clue on paper at every step of the way', () => {
    const clues: [GameState<StudyFlags>, Action, RegExp][] = [
      [bent(), click('hands-now'), /starting/],
      [run([back], bent()), click('armchair'), /catch on/],
      [run([click('right-wall-later')], later()), click('fallen-stone'), /flame/],
      [run([click('right-wall-later')], later()), click('fallen-door'), /nothing held it/],
      [run([click('right-wall-later')], later()), click('hollow'), /in my own wall/],
      [run([click('clock-later')], later()), click('pendulum-later'), /flame/],
      [run([click('right-wall-before')], past()), click('gap'), /narrower than a flag/],
      [run([click('niche-far')], past()), click('niche'), /PROPS IN HERE/],
    ];
    for (const [state, action, clue] of clues)
      expect(
        lines(state, action)
          .filter((l) => l.apart)
          .map((l) => l.text)
          .join(' '),
      ).toMatch(clue);
  });

  it('keeps the paper rare enough to stand out', () => {
    let clicks = 0;
    let papers = 0;
    for (const state of [bent(), run([back], bent()), past(), run([click('right-wall-before')], past())])
      for (const spot of hotspotsFor(study, state)) {
        const said = lines(state, click(spot.id));
        if (said.length === 0 || spot.kind === 'go') continue;
        clicks++;
        if (said.some((l) => l.apart)) papers++;
      }
    expect(papers / clicks).toBeLessThan(1 / 3);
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
    const sets = new Map<string, HotspotDef<StudyFlags>[]>();
    for (const state of result.visited) {
      const spots = hotspotsFor(study, state);
      sets.set(spots.map((h) => h.id).join(), spots);
    }
    const problems = new Set<string>();
    for (const spots of sets.values()) for (const problem of hardToHit(spots)) problems.add(problem);
    expect([...problems]).toEqual([]);
  });

  it('has a picture for everything that can be seen, in every look', () => {
    const missing = new Set<string>();
    const check = (sight: Sight) => {
      const key = `${sight.view}-${sight.time}`;
      const pictured = layout.pictured[sight.time] as Record<string, unknown>;
      for (const [part, value] of partsOf(sight)) {
        if (value === String(pictured[part]) || index[key]?.parts[part] === null) continue;
        const boxes = index[key]?.parts[part]?.[value];
        for (const set of ['plain', 'oil'] as const)
          if (
            boxes?.[set] === undefined ||
            (boxes[set] && !existsSync(`${art}/${set}/${key}-${part}-${value}.webp`))
          )
            missing.add(`${set}/${key}-${part}-${value}`);
      }
    };
    for (const state of result.visited) {
      const sight = sightOf(state);
      check(sight);
      // Only ever seen for a moment, when something comes to the window.
      if (sight.time === 'now')
        for (const sideWindow of ['dark', 'near', 'face', 'broken'] as const) check({ ...sight, sideWindow });
    }
    expect([...missing]).toEqual([]);
  });

  it('has pictures of the size that the list says', () => {
    const wrong: string[] = [];
    const check = (file: string, width: number, height: number) => {
      const [w, h] = sizeOf(`${art}/${file}.webp`);
      if (w !== width || h !== height) wrong.push(`${file}: ${w} x ${h}, not ${width} x ${height}`);
    };
    for (const [key, { parts }] of Object.entries(index)) {
      const [view, time] = key.split('-') as [string, 'now' | 'before' | 'later'];
      for (const set of ['plain', 'oil'] as const) {
        const rows = rowsOf(set, time).filter((row) => row !== 'day');
        check(`${set}/${key}`, 1920, 1080 * (rows.length + (key === DAY_PICTURE ? 1 : 0)));
        for (const [part, values] of Object.entries(parts))
          for (const [value, boxes] of Object.entries(values ?? {})) {
            const box = boxes[set];
            if (box) check(`${set}/${view}-${time}-${part}-${value}`, box[2], box[3] * rows.length);
          }
      }
    }
    for (const [key, { swing }] of Object.entries(index))
      if (swing) check(`swing/${key}`, swing[2], swing[3]);
    expect(Object.keys(index)).toHaveLength(12);
    expect(wrong).toEqual([]);
  });

  it('can move the pendulum by itself wherever it can be seen to swing', () => {
    const still: string[] = [];
    for (const state of result.visited) {
      const { view, time, pendulum } = sightOf(state);
      if (time === 'before' || (view !== 'room' && view !== 'clock')) continue;
      const picture = index[`${view}-${time}`];
      const empty = picture?.parts.pendulum?.[pendulum];
      if (!picture?.swing || !empty?.oil || !empty.plain) still.push(`${view}-${time} ${pendulum}`);
    }
    expect([...new Set(still)]).toEqual([]);
  });

  it('never lets the door give in before the player has looked at it', () => {
    expect(wrong((s) => s.flags.pressure >= 1 === s.flags.bent)).toEqual([]);
  });
});

describe('the light', () => {
  it('lets the days run past in the view that has a picture of them', () => {
    const { state } = newGame(study);
    const stopped = run([click('right-wall'), back, click('clock')], state);
    const { effects } = perform(study, stopped, click('pendulum'));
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
