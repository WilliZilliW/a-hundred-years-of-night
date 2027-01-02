import { beforeAll, describe, expect, it } from 'vitest';
import { explore } from '../src/engine/core/explore';
import { hintEntries } from '../src/engine/core/hints';
import { perform } from '../src/engine/core/rules';
import type { Action, GameState } from '../src/engine/core/types';
import { hardToHit } from '../src/engine/view/targets';
import { createCues } from '../src/game/cues';
import { Mood } from '../src/game/mood';
import { type Index, STEPS_LIGHTS } from '../src/game/room-art';
import { house } from '../src/game/rules';
import { type HouseFlags, presence } from '../src/game/state';
import { journal } from '../src/game/steps/journal';
import { partsOf, type Sight, sightOf } from '../src/game/steps/sight';
import { allReady, STEPS, tied } from '../src/game/steps/state';
import { partsOf as studyParts, sightOf as studySight } from '../src/game/study/sight';
import { tonight } from './begin';
import { missingPictures, wrongSizes } from './pictures';

type House = GameState<HouseFlags>;

const { TENTH } = await import('../tools/browser.mjs' as string);
const pictures = (await import('../public/art/steps/index.json' as string)).default as Index;
const studyPictures = (await import('../public/art/study/index.json' as string)).default as Index;
const studyLayout = (await import('../src/game/study/layout.json' as string)).default;

const click = (hotspot: string): Action => ({ type: 'click', hotspot });
const use = (item: string, hotspot: string): Action => ({ type: 'use', item, hotspot });

const run = (actions: Action[], from: House): House =>
  actions.reduce((state, action) => perform(house, state, action).state, from);
const effects = (state: House, action: Action) => perform(house, state, action).effects;
const spoken = (state: House, action: Action) =>
  effects(state, action)
    .flatMap((e) => (e.type === 'say' ? [e.line.text] : []))
    .join(' ');

/** It is the morning after the other house, he has written it down, and turns the page. */
function evening(changes: Partial<HouseFlags> = {}): House {
  const state = tonight();
  const flags = { ...state.flags, ...(TENTH as HouseFlags), ...changes };
  return run([{ type: 'do', name: 'turn-page' }], { ...state, view: 'dawn', flags });
}

const firstNight = [click('eve-chair'), click('undone-bolts'), click('undone-boards')];
const down = click('grey-door');
const up = click('day-steps');
const sit = click('grey-chair');
const things = [down, click('day-parcel'), click('day-parcel'), click('day-basket'), up];
const hands = [use('clothes-line', 'grey-chair'), use('clothes-line', 'grey-clock')];
const nails = use('hammer', 'grey-chair');
const cart = [down, click('day-cup'), click('wool-left'), click('wool-left'), click('wool-left'), up];
const wax = [
  down,
  click('day-cup'),
  click('wool-left'),
  click('wool-left'),
  click('wool-right'),
  click('wool-left'),
  up,
];

describe('the way through', () => {
  it('goes from the night before the 20th to the morning after it', () => {
    const start = evening();
    expect(start).toMatchObject({
      view: 'room',
      variant: 'now',
      items: [],
      flags: { chapter: 10, steps: 'evening', undone: 0 },
    });
    const day = run(firstNight, start);
    expect(day).toMatchObject({ view: 'grey', flags: { steps: 'day', undone: 0, latchLifted: true } });
    const end = run([...things, ...hands, nails, ...cart, sit], day);
    expect(end).toMatchObject({ view: 'grey', flags: { steps: 'after', letters: true, herWay: 'cart' } });
    const written = run([click('grey-diary')], end);
    expect(written.flags.twentiethWritten).toBe(true);
    expect(journal(written).margin).toEqual(['I pulled the other way.']);
  });

  it('opens saves from before this chapter', () => {
    const now = evening();
    const old = Object.fromEntries(Object.entries(now.flags).filter(([name]) => !(name in STEPS)));
    const flags = { ...now.flags, ...STEPS };
    expect(house.migrate?.({ ...now, flags: old as HouseFlags }, 10)).toEqual({ ...now, flags });
  });
});

describe('the first night', () => {
  it('undoes the door one thing after another, and he can do nothing about it', () => {
    const shown = effects(evening(), click('eve-chair')).flatMap((e) =>
      e.type === 'show' ? [e.state.flags.undone] : [],
    );
    expect([...new Set(shown)]).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('does not let him go away before the door is shut', () => {
    const open = run([click('eve-chair')], evening());
    expect(open).toMatchObject({ view: 'door', flags: { steps: 'standing', undone: 6 } });
    expect(house.actions?.back?.when?.(open)).toBe(false);
    expect(run([click('undone-boards')], open).flags).toMatchObject({ steps: 'standing', undone: 6 });
  });
});

describe('what the second night finds', () => {
  const day = (changes: Partial<HouseFlags> = {}) => run([...firstNight, ...things], evening(changes));

  it('is his hands, when they are free', () => {
    const night = run([sit], day());
    expect(night).toMatchObject({ view: 'grey', flags: { steps: 'day', sawHands: true } });
  });

  it('is another door, when this one is nailed up', () => {
    const night = run([use('hammer', 'grey-garden-door'), sit], day());
    expect(night.flags).toMatchObject({ steps: 'day', sawDown: true, sawHands: false });
  });

  it('is nothing yet, when nobody would undo him in the morning', () => {
    const loops = run([use('clothes-line', 'grey-chair')], day());
    expect(loops.flags.line).toBe('chair');
    expect(run([sit], loops).flags).toEqual(loops.flags);
    expect(spoken(loops, sit)).toContain('who is to undo me');
  });

  it('is the chair, when it only stands there', () => {
    expect(run([...hands, sit], day()).flags).toMatchObject({ steps: 'day', sawChair: true });
  });

  it('is Hester, when she can hear him', () => {
    expect(run([...hands, nails, sit], day()).flags).toMatchObject({ steps: 'day', sawCall: true });
  });

  it('is nothing at all, with either of the two ways to keep her from coming', () => {
    for (const way of [cart, wax])
      expect(run([...hands, nails, ...way, sit], day()).flags.steps).toBe('after');
    expect(run(wax, day()).flags.herWay).toBe('wax');
  });

  it('takes nothing away from him', () => {
    const before = run(hands, day());
    const night = run([sit], before);
    expect(night.items).toEqual(before.items);
    expect({ ...night.flags, sawChair: false }).toEqual(before.flags);
  });
});

describe('the knot', () => {
  it('has to be learned before he ties himself up with it', () => {
    const empty = run([...firstNight, down, click('day-basket'), up], evening());
    expect(run([use('clothes-line', 'grey-chair')], empty).flags.line).toBe('carried');
  });
});

describe('what Hester asks over his head', () => {
  const upstairs = (changes: Partial<HouseFlags> = {}) =>
    run([...firstNight, down, click('day-cup')], evening(changes));

  it('is asked again when the answer can not be true', () => {
    const state = upstairs();
    expect(state).toMatchObject({ view: 'wool', flags: { herCup: 'over', wool: 0 } });
    expect(run([click('wool-right')], state).flags.wool).toBe(0);
    expect(run([click('wool-glass')], state).flags.wool).toBe(0);
  });

  it('remembers what the player has advised her to do', () => {
    const last = (advice: HouseFlags['advice']) =>
      spoken(run([click('wool-left'), click('wool-left')], upstairs({ advice })), click('wool-left'));
    expect(last('tell')).toContain('ought to be told');
    expect(last('keep')).toContain('we do not tell him');
  });
});

describe('every order of actions', () => {
  let result: ReturnType<typeof explore<HouseFlags>>;
  beforeAll(() => {
    result = explore(house, (s) => s.flags.twentiethWritten, {
      limit: 4_000_000,
      from: [evening()],
      until: (s) => s.flags.chapter > 10,
    });
    // The page after the last one belongs to the next chapter.
    result.visited = result.visited.filter((s) => s.flags.chapter === 10);
    console.info(
      `${result.states} states, ${result.actions} actions, shortest way ${result.shortest?.length} actions`,
    );
  }, 240_000);

  const wrong = (rule: (s: House) => boolean) => result.visited.filter((s) => !rule(s));

  it('never gets stuck, and always gets an answer', () => {
    expect(result.deadEnds).toEqual([]);
    expect(result.silent).toEqual([]);
  });

  it('can be done in one day, and not by chance', () => {
    expect(result.shortest?.length).toBeGreaterThan(14);
  });

  it('never says that something does not work', () => {
    for (const line of result.spoken)
      expect(line).not.toMatch(/doesn.t work|does not work|can.t do that|nothing happens/i);
  });

  it('never has one thing in two places', () => {
    expect(
      wrong((s) => s.items.includes('clothes-line') === ['carried', 'chair'].includes(s.flags.line)),
    ).toEqual([]);
    expect(wrong((s) => s.items.includes('hammer') === (s.flags.parcel === 'empty'))).toEqual([]);
  });

  it('is always where the page says that it is', () => {
    expect(wrong((s) => s.variant === 'now' && s.flags.chapter === 10)).toEqual([]);
    const places: Record<string, string[]> = {
      evening: ['room'],
      standing: ['door'],
      day: ['grey', 'daykitchen', 'wool'],
      after: ['grey'],
    };
    expect(wrong((s) => places[s.flags.steps]?.includes(s.view) ?? false)).toEqual([]);
  });

  it('gets through the night only when everything has been thought of', () => {
    expect(wrong((s) => s.flags.steps !== 'after' || allReady(s.flags))).toEqual([]);
    expect(wrong((s) => !tied(s.flags) || s.flags.knot)).toEqual([]);
  });

  it('lets the candles sink only when it stands outside', () => {
    expect(wrong((s) => !presence(s) || (s.flags.steps === 'evening' && s.flags.latchLifted))).toEqual([]);
  });

  it('always has a hint for what is left to do', () => {
    const lost = result.visited.filter(
      (s) => !s.flags.twentiethWritten && !hintEntries(house, s).some((entry) => !entry.solved),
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
    expect(result.events.size).toBeGreaterThan(30);
    expect([...result.events].filter((text) => text.length > 115)).toEqual([]);
  });

  it('has a picture for everything that can be seen', () => {
    // At her table it is the picture of the sixth chapter. And at night he sits in his chair, with and without the writing.
    const day = result.visited.filter((s) => ['grey', 'daykitchen'].includes(s.view)).map(sightOf);
    const bound = ['bound', 'arm'].flatMap((view) =>
      [false, true].map((letters) => {
        const { flags } = evening();
        return sightOf({ ...evening(), view, flags: { ...flags, steps: 'bound', letters } });
      }),
    );
    // Half of it is written while a cue is playing.
    const half = { ...bound[2], arm: 'have' } as Sight;
    expect(missingPictures('steps', pictures, { now: {} }, partsOf, [...day, ...bound, half])).toEqual([]);
    const night = [0, 1, 2, 3, 4, 5, 6].map((undone) => {
      const { flags } = evening();
      return studySight({
        ...evening(),
        view: 'door',
        flags: { ...flags, undone: undone as HouseFlags['undone'] },
      });
    });
    expect(
      missingPictures('study', studyPictures, studyLayout.pictured, studyParts, [
        ...night,
        studySight(evening()),
      ]),
    ).toEqual([]);
  });

  it('has pictures of the size that is written in the list', () => {
    expect(wrongSizes('steps', pictures, STEPS_LIGHTS)).toEqual([]);
  });
});
