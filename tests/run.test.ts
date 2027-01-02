import { beforeAll, describe, expect, it } from 'vitest';
import { explore } from '../src/engine/core/explore';
import { hintEntries } from '../src/engine/core/hints';
import { perform } from '../src/engine/core/rules';
import type { Action, GameState } from '../src/engine/core/types';
import { hardToHit } from '../src/engine/view/targets';
import { createCues } from '../src/game/cues';
import { type Light, Mood } from '../src/game/mood';
import { type Index, RUN_LIGHTS } from '../src/game/room-art';
import { house } from '../src/game/rules';
import { journal } from '../src/game/run/journal';
import { partsOf, sightOf } from '../src/game/run/sight';
import { Days, type Sky, skyOf } from '../src/game/run/sky';
import { BREAKS, RUN, SLEEPS } from '../src/game/run/state';
import { type HouseFlags, presence, roomOf } from '../src/game/state';
import studyLayout from '../src/game/study/layout.json';
import * as study from '../src/game/study/sight';
import { tonight } from './begin';
import { missingPictures, wrongSizes } from './pictures';

type House = GameState<HouseFlags>;

const { EIGHTH } = await import('../tools/browser.mjs' as string);
const pictures = (await import('../public/art/run/index.json' as string)).default as Index;
const studyPictures = (await import('../public/art/study/index.json' as string)).default as Index;

const click = (hotspot: string): Action => ({ type: 'click', hotspot });
const use = (item: string, hotspot: string): Action => ({ type: 'use', item, hotspot });
const back: Action = { type: 'do', name: 'back' };

const run = (actions: Action[], from: House): House =>
  actions.reduce((state, action) => perform(house, state, action).state, from);
const cuesOf = (state: House, action: Action) =>
  perform(house, state, action).effects.flatMap((e) => (e.type === 'cue' ? [e.name] : []));

/** He has put the torn leaf away, and turns the page. */
function eleven(changes: Partial<HouseFlags> = {}): House {
  const state = tonight();
  const flags = { ...state.flags, ...(EIGHTH as HouseFlags), ...changes };
  return run([{ type: 'do', name: 'turn-page' }], { ...state, flags });
}

/** Down for the scissors and up again, and then he waits until the chains have gone. */
const scissors = [click('eleven-inner'), click('below-scissors'), click('below-steps')];
const wait = (times: number) => Array.from({ length: times }, () => click('run-window'));
const weight = [click('run-clock'), click('clock-cones'), back];
const wire = [use('scissors', 'run-wire'), click('run-clock'), use('bell-wire', 'clock-wheel')];
const ring = [back, click('run-ashes'), click('run-clock'), use('dog-ring', 'clock-line')];
const shortWay = [...scissors, ...wait(2), ...weight, ...wire, ...ring, use('weight', 'clock-line')];
const written = [click('end-mound'), click('end-page')];

describe('the way through', () => {
  it('goes from eleven o\u2019clock to the end of the world', () => {
    const start = eleven();
    expect(start).toMatchObject({ view: 'room', items: [], flags: { chapter: 8, years: 0, run: 'runs' } });
    const held = run(shortWay, start);
    expect(held).toMatchObject({ view: 'run', items: [], flags: { run: 'held', hung: 'weight' } });
    expect(held.flags.years).toBeLessThan(SLEEPS);
    const end = run(written, held);
    expect(end.flags).toMatchObject({ found: true, sixteenthWritten: true });
    expect(journal(end).paragraphs.join(' ')).toContain('I do not know who is writing this.');
  });

  it('can be done with the bell taken off its wire, and with the ring from a living dog', () => {
    const held = run(
      [
        click('run-collar'),
        click('run-inner'),
        click('below-bell'),
        click('below-steps'),
        ...wait(1),
        ...weight,
        click('run-wire'),
        click('run-clock'),
        use('bell-wire', 'clock-wheel'),
        use('dog-ring', 'clock-line'),
        use('weight', 'clock-line'),
      ],
      eleven(),
    );
    expect(held.flags).toMatchObject({ run: 'held', collar: 'alive', wireEnd: 'free', scissors: 'table' });
    expect(journal(run(written, held)).paragraphs.join(' ')).toContain('he lifted his chin for me');
  });

  it('opens saves from before this chapter', () => {
    const now = eleven();
    const old = Object.fromEntries(Object.entries(now.flags).filter(([name]) => !(name in RUN)));
    const flags = { ...now.flags, ...RUN };
    expect(house.migrate?.({ ...now, flags: old as HouseFlags }, 8)).toEqual({ ...now, flags });
  });
});

describe('the years', () => {
  it('cost nothing for looking', () => {
    const late = run([...scissors, ...wait(3)], eleven());
    for (const spot of ['run-hearth', 'run-side-window', 'run-garden-door', 'run-chair', 'run-inner-shut'])
      expect(run([click(spot)], late).flags.years, spot).toBe(late.flags.years);
  });

  it('cost nothing for what comes to nothing', () => {
    const wired = run([...scissors, ...wait(2), ...weight, ...wire], eleven());
    const slipped = run([use('weight', 'clock-line')], wired);
    expect(slipped.flags).toEqual(wired.flags);
    expect(slipped.items).toContain('weight');
  });

  it('break the chains in the same year wherever he is', () => {
    const up = run([...scissors, ...wait(1)], eleven());
    expect(cuesOf(up, click('run-window'))).toContain('chains-break');
    const below = run(
      [click('eleven-window'), ...wait(1), click('run-inner'), click('below-scissors')],
      eleven(),
    );
    expect(below).toMatchObject({ view: 'runkitchen', flags: { years: BREAKS - 1 } });
    expect(cuesOf(below, click('below-bell'))).toContain('chains-break-far');
  });

  it('do not shut him in below', () => {
    const below = run(
      [click('eleven-window'), ...wait(2), click('run-inner'), click('below-scissors')],
      eleven(),
    );
    expect(below).toMatchObject({ view: 'runkitchen', flags: { years: BREAKS } });
    expect(run([click('below-bell')], below)).toMatchObject({ view: 'run', flags: { years: BREAKS + 1 } });
  });

  it('end with eleven o\u2019clock, and nothing is lost but the time', () => {
    const slept = run([click('eleven-window'), ...wait(SLEEPS - 1)], eleven());
    const fresh = eleven();
    expect(slept).toMatchObject({ view: 'room', items: [], flags: { ...fresh.flags, slept: 1 } });
    expect(run(shortWay, slept).flags.run).toBe('held');
  });

  it('do not let him write before he knows who is writing', () => {
    const held = run(shortWay, eleven());
    expect(run([click('end-page'), click('end-page')], held).flags.sixteenthWritten).toBe(false);
  });

  it('are not something that comes nearer', () => {
    for (let i = 0; i <= shortWay.length; i++)
      expect(presence(run(shortWay.slice(0, i), eleven()))).toBe(false);
  });
});

describe('the sun', () => {
  const years = Array.from({ length: SLEEPS - 1 }, (_, i) => i + 1);
  const skyIn = (year: number, view: string, soft = false) =>
    skyOf({ ...eleven(), view, flags: { ...eleven().flags, years: year } } as House, soft) as Sky;
  const sumOf = ({ a, a2, b, b2 }: Light) => (a as number) + (a2 as number) + (b as number) + (b2 as number);

  /** How often in any one second the light goes down by a tenth and up again. That is what counts as a flash. */
  function flashes(level: number[], rate: number): number {
    const turns: number[] = [];
    let [low, high, falling] = [level[0] as number, level[0] as number, true];
    level.forEach((now, i) => {
      if (falling) {
        low = Math.min(low, now);
        if (now > low + 0.1) [falling, high] = [false, now];
      } else {
        high = Math.max(high, now);
        if (now < high - 0.1) {
          [falling, low] = [true, now];
          turns.push(i);
        }
      }
    });
    return Math.max(0, ...turns.map((at) => turns.filter((t) => t >= at && t < at + rate).length));
  }

  it('never flashes more than three times in a second, however much is done', () => {
    for (const view of ['run', 'runkitchen'])
      for (const year of years.filter((y) => view === 'run' || y <= BREAKS)) {
        const days = new Days();
        const light: Light[] = [];
        for (let i = 0; i < 30 * 60; i++) {
          // Somebody who clicks as fast as the picture allows.
          if (i % 90 === 0) days.rush();
          light.push(days.light(1 / 60, skyIn(year, view)));
        }
        for (const name of ['a', 'a2', 'b', 'b2', 'fire'] as const)
          expect(
            flashes(
              light.map((l) => l[name] as number),
              60,
            ),
            `${view} ${year} ${name}`,
          ).toBeLessThanOrEqual(3);
        expect(flashes(light.map(sumOf), 60), `${view} ${year}`).toBeLessThanOrEqual(3);
      }
  });

  it('is slow for somebody who wants it gentle', () => {
    for (const year of years) {
      const days = new Days();
      const level = Array.from({ length: 30 * 60 }, () =>
        sumOf(days.light(1 / 60, skyIn(year, 'run', true))),
      );
      expect(flashes(level, 60), `${year}`).toBeLessThanOrEqual(1);
    }
  });

  it('never jumps, from one year to the next', () => {
    const days = new Days();
    let before: Light | undefined;
    for (const year of years)
      for (let i = 0; i < 240; i++) {
        const now = days.light(1 / 60, skyIn(year, 'run'));
        if (before)
          for (const name of ['a', 'a2', 'b', 'b2', 'fire'] as const)
            expect(
              Math.abs((now[name] as number) - (before[name] as number)),
              `${year} ${name}`,
            ).toBeLessThan(0.1);
        before = { ...now };
      }
  });

  it('is not there at eleven, nor when everything has been stopped', () => {
    expect(skyOf(eleven())).toBeUndefined();
    expect(skyOf(run(shortWay, eleven()))).toBeUndefined();
  });
});

describe('every order of actions', () => {
  let result: ReturnType<typeof explore<HouseFlags>>;
  beforeAll(() => {
    result = explore(house, (s) => s.flags.sixteenthWritten, {
      limit: 2_000_000,
      from: [eleven()],
      until: (s) => s.flags.chapter > 8,
    });
    // The page after the last one belongs to the next chapter.
    result.visited = result.visited.filter((s) => s.flags.chapter === 8);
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
    // Twelve years are enough, and every way through has to come by all of it.
    expect(result.shortest?.length).toBeGreaterThan(12);
  });

  it('never says that something does not work', () => {
    for (const line of result.spoken)
      expect(line).not.toMatch(/doesn.t work|does not work|can.t do that|nothing happens/i);
  });

  it('never has one thing in two places', () => {
    const held = (s: House) => s.flags.run === 'held';
    expect(wrong((s) => s.items.includes('scissors') === (s.flags.scissors === 'taken' && !held(s)))).toEqual(
      [],
    );
    expect(
      wrong(
        (s) => s.items.includes('bell-wire') === (s.flags.bellWire === 'taken' && s.flags.hung === 'none'),
      ),
    ).toEqual([]);
    expect(
      wrong(
        (s) =>
          s.items.includes('dog-ring') ===
          (s.flags.collar !== 'on' && s.flags.hung !== 'ring' && s.flags.hung !== 'weight'),
      ),
    ).toEqual([]);
    expect(wrong((s) => s.items.includes('weight') === (s.flags.weight === 'taken' && !held(s)))).toEqual([]);
  });

  it('never leaves the night it is', () => {
    expect(wrong((s) => s.variant === 'now' && s.flags.chapter === 8)).toEqual([]);
    expect(
      wrong(
        (s) =>
          (s.view === 'room') === (s.flags.years === 0 && s.flags.run === 'runs') || s.view === 'runkitchen',
      ),
    ).toEqual([]);
  });

  it('always has a hint for what is left to do', () => {
    const lost = result.visited.filter(
      (s) => !s.flags.sixteenthWritten && !hintEntries(house, s).some((entry) => !entry.solved),
    );
    expect(lost.map((s) => [s.view, s.flags.years, s.flags.hung])).toEqual([]);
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
    const seen = (room: string) => result.visited.filter((s) => roomOf(s.view) === room);
    expect(missingPictures('run', pictures, { now: {} }, partsOf, seen('run').map(sightOf))).toEqual([]);
    expect(
      missingPictures(
        'study',
        studyPictures,
        studyLayout.pictured,
        study.partsOf,
        seen('study').map(study.sightOf),
      ),
    ).toEqual([]);
  });

  it('has pictures of the size that is written in the list', () => {
    expect(wrongSizes('run', pictures, RUN_LIGHTS)).toEqual([]);
  });
});
