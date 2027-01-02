import { beforeAll, describe, expect, it } from 'vitest';
import cellarPictures from '../public/art/cellar/index.json';
import kitchenPictures from '../public/art/kitchen/index.json';
import studyPictures from '../public/art/study/index.json';
import { explore } from '../src/engine/core/explore';
import { hintEntries } from '../src/engine/core/hints';
import { hotspotsFor, perform } from '../src/engine/core/rules';
import type { Action, GameState } from '../src/engine/core/types';
import { hardToHit } from '../src/engine/view/targets';
import { leaning } from '../src/game/cellar/below';
import { journal } from '../src/game/cellar/journal';
import layout from '../src/game/cellar/layout.json';
import { partsOf, sightOf } from '../src/game/cellar/sight';
import { sealed } from '../src/game/cellar/state';
import { createCues } from '../src/game/cues';
import kitchenLayout from '../src/game/kitchen/layout.json';
import * as kitchen from '../src/game/kitchen/sight';
import { Mood } from '../src/game/mood';
import { CELLAR_LIGHTS, type Index } from '../src/game/room-art';
import { house } from '../src/game/rules';
import { type HouseFlags, paintedTime, presence, roomOf } from '../src/game/state';
import studyLayout from '../src/game/study/layout.json';
import * as study from '../src/game/study/sight';
import { tonight } from './begin';
import { missingPictures, wrongSizes } from './pictures';

type House = GameState<HouseFlags>;

const { THIRD } = await import('../tools/browser.mjs' as string);

const click = (hotspot: string): Action => ({ type: 'click', hotspot });
const use = (item: string, hotspot: string): Action => ({ type: 'use', item, hotspot });
const say = (option: number): Action => ({ type: 'choose', option });
const back: Action = { type: 'do', name: 'back' };
const write: Action = { type: 'do', name: 'write' };

const run = (actions: Action[], from: House): House =>
  actions.reduce((state, action) => perform(house, state, action).state, from);
const texts = (state: House, action: Action) =>
  perform(house, state, action).effects.flatMap((e) => (e.type === 'say' ? [e.line.text] : []));

/** The third evening, after a second one that ended well. */
function evening(changes: Partial<HouseFlags> = {}): House {
  const state = tonight();
  const flags = {
    ...state.flags,
    ...(THIRD as HouseFlags),
    chapter: 2 as const,
    breath: 'theirs' as const,
    blind: 0 as const,
  };
  return run([{ type: 'do', name: 'turn-page' }], { ...state, flags: { ...flags, ...changes } });
}

const down = [click('to-kitchen'), click('to-cellar-now')];
const openIt = [click('cellar-floor'), click('lid-ring')];
const weigh = [back, click('stones'), click('flame-stone'), back];
const first = [...down, ...openIt, ...weigh, click('up-to-clock'), say(0)];
const to = (time: 'before' | 'now' | 'later', from: 'before' | 'now' | 'later') => [
  click(from === 'now' ? 'clock' : `clock-${from}`),
  click(`mark-${time}`),
];
const layInBefore = [
  click('to-cellar-before'),
  click('stones'),
  click('pair-stone'),
  back,
  click('up-to-clock'),
];
const cutInLater = [
  click('to-kitchen-later'),
  click('to-cellar-later'),
  click('trapdoor'),
  use('chisel', 'lid-ring'),
  back,
  click('up-to-clock'),
];
const all = [
  ...first,
  click('steps-up'),
  ...to('before', 'now'),
  click('to-kitchen-before'),
  click('point'),
  ...layInBefore,
  ...to('later', 'before'),
  ...cutInLater,
  ...to('now', 'later'),
  click('to-kitchen'),
];

describe('the way through', () => {
  it('goes from the basin to the page', () => {
    const quiet = run(all, evening());
    expect(quiet.flags).toMatchObject({
      lid: 'held',
      pair: 'held',
      ring: true,
      quiet: true,
      confessed: 'told',
    });
    const done = run([click('steps-up'), write], quiet);
    expect(done.flags.tenthWritten).toBe(true);
    expect(done.items).toEqual([]);
    expect(journal(done).margin?.join()).toMatch(/three stones/);
  });

  it('works with the ring first and the stone last', () => {
    const state = run(
      [
        ...first,
        click('steps-up'),
        ...to('before', 'now'),
        click('to-kitchen-before'),
        click('point'),
        click('steps-before'),
        ...to('later', 'before'),
        ...cutInLater,
        ...to('before', 'later'),
        click('to-kitchen-before'),
        ...layInBefore,
        ...to('now', 'before'),
        click('to-kitchen'),
      ],
      evening(),
    );
    expect(state.flags.quiet).toBe(true);
  });

  it('remembers what he told his sister', () => {
    expect(run([...first.slice(0, -1), say(1)], evening()).flags.confessed).toBe('hid');
  });

  it('opens saves from before this chapter', () => {
    const now = evening();
    const old = Object.fromEntries(
      Object.entries(now.flags).filter(
        ([name]) => !['lid', 'pair', 'ring', 'confessed', 'basinMet'].includes(name),
      ),
    );
    expect(house.migrate?.({ ...now, flags: old }, 3)).toEqual(now);
  });
});

describe('the great cellar', () => {
  const settled = () => run([...first, click('steps-up')], evening());

  it('begins in one of few houses, whichever way the second night went', () => {
    const ways = (['none', 'mine', 'theirs', 'gone'] as const).map((breath) =>
      JSON.stringify(evening({ breath }).flags),
    );
    expect(new Set(ways).size).toBe(1);
  });

  it('keeps him from the clock until the lid is weighed down', () => {
    const start = evening();
    for (const mark of ['mark-before', 'mark-later'])
      expect(run([click('clock'), click(mark)], start).variant).toBe('now');
    const loose = run([...down, ...openIt, back], start);
    for (const steps of ['up-to-clock', 'up-to-kitchen'])
      expect(run([click(steps)], loose).view).toBe('cellar');
  });

  it('puts the second stone back as soon as he leaves, in every time but its own', () => {
    for (const time of ['now', 'later'] as const) {
      const there = time === 'now' ? settled() : run(to('later', 'now'), settled());
      const kitchenDoor = time === 'now' ? 'to-kitchen' : 'to-kitchen-later';
      const laid = run(
        [click(kitchenDoor), click(`to-cellar-${time}`), click('stones'), click('pair-stone')],
        there,
      );
      expect(laid.flags.pair).toBe('laid');
      expect(run([back, click('up-to-kitchen')], laid).flags.pair).toBe('wall');
    }
  });

  it('has only one difference between the times, and it is gone when the ring is cut', () => {
    const states = (['before', 'now', 'later'] as const).map((variant) => ({
      ...settled(),
      view: 'cellar',
      variant,
    }));
    expect(states.map((s) => paintedTime(s))).toEqual(['now', 'now', 'now']);
    expect(new Set(states.map((s) => JSON.stringify(sightOf(s)))).size).toBe(1);
    expect(states.map(leaning)).toEqual([false, false, true]);
    expect(
      states.map((s) =>
        hotspotsFor(house, s)
          .map((h) => h.id)
          .join(),
      ),
    ).toEqual(
      Array(3).fill(
        hotspotsFor(house, states[0] as House)
          .map((h) => h.id)
          .join(),
      ),
    );
    // Only the way up says which time it is.
    const ways = states.map((s) => {
      const label = hotspotsFor(house, s).find((h) => h.id === 'up-to-kitchen')?.label;
      return typeof label === 'function' ? label(s) : label;
    });
    expect(new Set(ways).size).toBe(3);
    expect(states.map((s) => leaning({ ...s, flags: { ...s.flags, ring: true } }))).toEqual([
      false,
      false,
      false,
    ]);
  });

  it('closes the cut in the wrong time, and tells him why', () => {
    const tools = [
      ...to('before', 'now'),
      click('to-kitchen-before'),
      click('point'),
      click('to-cellar-before'),
    ];
    const before = run([...tools, click('trapdoor')], settled());
    for (const spot of ['lid-ring', 'flame-on-lid']) {
      expect(texts(before, use('chisel', spot)).join(' ')).toMatch(/closes behind the point/);
      expect(run([use('chisel', spot)], before).flags.ring).toBe(false);
    }
    expect(texts(run([use('chisel', 'lid-ring')], before), use('chisel', 'lid-ring')).join(' ')).toMatch(
      /hour is wrong/,
    );
  });

  it('gives him his hands back beyond the arch, and only there', () => {
    const later = run(
      [
        ...to('before', 'now'),
        click('to-kitchen-before'),
        click('point'),
        click('steps-before'),
        ...to('later', 'before'),
        click('to-kitchen-later'),
      ],
      settled(),
    );
    expect(texts(later, use('chisel', 'table-later-kitchen')).join(' ')).toMatch(/hands are empty|only look/);
    const below = run([click('to-cellar-later'), click('trapdoor')], later);
    const egg = texts(below, use('chisel', 'flame-on-lid')).join(' ');
    expect(egg).toMatch(/egg/);
    expect(egg).toMatch(/something round/);
    expect(run([use('chisel', 'lid-ring')], below).flags).toMatchObject({ ring: true, chisel: 'returned' });
  });

  it('sinks the candle only while something is there', () => {
    const loose = run([...down, ...openIt], evening());
    expect(presence(loose)).toBe(true);
    expect(presence(run(weigh, loose))).toBe(false);
  });

  it('answers with his own voice only if it was given it', () => {
    const knock = (voice: 'silent' | 'answered') => {
      const state = run([click('to-kitchen'), click('to-cellar-now'), click('trapdoor')], {
        ...settled(),
        flags: { ...settled().flags, voice },
      });
      return texts(state, click('lid')).join(' ');
    };
    expect(knock('answered')).toMatch(/Yes/);
    expect(knock('silent')).not.toMatch(/Yes/);
  });
});

describe('every order of actions', () => {
  let result: ReturnType<typeof explore<HouseFlags>>;
  beforeAll(() => {
    result = explore(house, (s) => s.flags.tenthWritten, {
      limit: 2_000_000,
      from: [evening(), evening({ voice: 'answered', alarm: 'gone', plateFell: true })],
      until: (s) => s.flags.chapter > 3,
    });
    console.info(
      `${result.states} states, ${result.actions} actions, shortest way ${result.shortest?.length} actions`,
    );
  }, 120_000);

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
    expect(wrong((s) => s.items.includes('chisel') === (s.flags.chisel === 'carried'))).toEqual([]);
    expect(wrong((s) => s.flags.ring === (s.flags.chisel === 'returned'))).toEqual([]);
  });

  it('never leaves the second stone lying when he is not there, except in its own time', () => {
    expect(wrong((s) => s.flags.pair !== 'laid' || roomOf(s.view) === 'cellar')).toEqual([]);
  });

  it('is quiet only when all three times are shut', () => {
    expect(wrong((s) => !s.flags.quiet || sealed(s.flags))).toEqual([]);
  });

  it('always has a hint for what is left to do', () => {
    const lost = result.visited.filter(
      (s) => !sealed(s.flags) && !hintEntries(house, s).some((entry) => !entry.solved),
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

  it('has a picture for everything that can be seen', () => {
    const inRoom = (room: string) => result.visited.filter((s) => roomOf(s.view) === room);
    const index = cellarPictures as unknown as Index;
    expect(missingPictures('cellar', index, layout.pictured, partsOf, inRoom('cellar').map(sightOf))).toEqual(
      [],
    );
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
    expect(wrongSizes('cellar', cellarPictures as unknown as Index, CELLAR_LIGHTS)).toEqual([]);
  });

  it('has no event too long for two rows', () => {
    expect(result.events.size).toBeGreaterThan(5);
    expect([...result.events].filter((text) => text.length > 115)).toEqual([]);
  });
});
