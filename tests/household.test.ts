import { beforeAll, describe, expect, it } from 'vitest';
import { explore } from '../src/engine/core/explore';
import { hintEntries } from '../src/engine/core/hints';
import { perform } from '../src/engine/core/rules';
import type { Action, GameState } from '../src/engine/core/types';
import { hardToHit } from '../src/engine/view/targets';
import { createCues } from '../src/game/cues';
import { journal } from '../src/game/household/journal';
import layout from '../src/game/household/layout.json';
import { partsOf, sightOf } from '../src/game/household/sight';
import { HOUSEHOLD } from '../src/game/household/state';
import kitchenLayout from '../src/game/kitchen/layout.json';
import * as kitchen from '../src/game/kitchen/sight';
import { strengths } from '../src/game/lights';
import { Mood } from '../src/game/mood';
import type { Index } from '../src/game/room-art';
import { house } from '../src/game/rules';
import { type HouseFlags, roomOf } from '../src/game/state';
import studyLayout from '../src/game/study/layout.json';
import * as study from '../src/game/study/sight';
import { tonight } from './begin';
import { missingPictures, wrongSizes } from './pictures';

type House = GameState<HouseFlags>;

const { SIXTH } = await import('../tools/browser.mjs' as string);
const pictures = (await import('../public/art/household/index.json' as string)).default as Index;
const kitchenPictures = (await import('../public/art/kitchen/index.json' as string)).default as Index;
const studyPictures = (await import('../public/art/study/index.json' as string)).default as Index;

const click = (hotspot: string): Action => ({ type: 'click', hotspot });
const use = (item: string, hotspot: string): Action => ({ type: 'use', item, hotspot });

const run = (actions: Action[], from: House): House =>
  actions.reduce((state, action) => perform(house, state, action).state, from);
const texts = (state: House, action: Action) =>
  perform(house, state, action)
    .effects.flatMap((e) => (e.type === 'say' ? [e.line.text] : []))
    .join(' ');

/** The last page of the nineteenth, and the other book beside it. */
function evening(changes: Partial<HouseFlags> = {}, items: string[] = []): House {
  const state = tonight();
  const flags = { ...state.flags, ...(SIXTH as HouseFlags), ...changes };
  return run([{ type: 'do', name: 'turn-page' }], { ...state, flags, items });
}

const sendHer = [click('her-blind'), click('ewer'), use('ewer', 'her-fire')];
const first = [...sendHer, click('her-book')];
const shut = [
  click('her-door-out'),
  click('her-bag-ajar'),
  click('back-door'),
  click('up-to-study'),
  click('goose-fat'),
  click('down-to-kitchen'),
  use('fat', 'back-door'),
];
const second = [...shut, click('kitchen-hearth')];
const words = ['left', 'right', 'left', 'left', 'right', 'left', 'glass', 'left', 'left', 'cup'];
const third = [click('her-table'), ...words.map((word) => click(`word-${word}`)), click('her-bed')];
const all = [...first, ...second, ...third];

describe('the way through', () => {
  it('goes from the first of her nights to the last', () => {
    const end = run(all, evening());
    expect(end.flags).toMatchObject({ watch: 'over', sixthWritten: true, sign: true, backDoor: 'home' });
    expect(end.flags).toMatchObject({ keySafe: 'yes', advice: 'tell' });
    expect(end.items).toEqual([]);
    expect(end.view).toBe('hers');
    expect(journal(end).action?.name).toBe('turn-page');
  });

  it('opens saves from before this chapter', () => {
    const now = evening();
    const old = Object.fromEntries(Object.entries(now.flags).filter(([name]) => !(name in HOUSEHOLD)));
    const flags = { ...now.flags, ...HOUSEHOLD };
    expect(house.migrate?.({ ...now, flags: old as HouseFlags }, 6)).toEqual({ ...now, flags });
  });

  it('takes from him whatever he still carried', () => {
    expect(evening({}, ['rope-end']).items).toEqual([]);
  });
});

describe('the first night', () => {
  it('lets him have the ewer only while she is at the window', () => {
    const start = evening();
    expect(run([click('ewer')], start)).toMatchObject({ items: [], flags: { ewer: 'stand' } });
    expect(run([click('her-blind'), click('ewer')], start)).toMatchObject({ items: ['ewer'] });
  });

  it('brings her back to her chair when he has done something else', () => {
    const up = run([click('her-blind')], evening());
    expect(up.flags).toMatchObject({ hester: 'window', yard: true });
    expect(run([click('sampler')], up).flags).toMatchObject({ hester: 'chair', yard: false });
  });

  it('lets her find the door by whatever he does when she is gone', () => {
    const alone = run(sendHer, evening());
    expect(alone.flags.hester).toBe('below');
    expect(strengths(alone).fire).toBe(0);
    for (const spot of ['her-book', 'her-door', 'her-bed', 'her-blind'])
      expect(run([click(spot)], alone).flags.watch, spot).toBe('second');
  });
});

describe('the second night', () => {
  const night = run(first, evening());

  it('shuts the door in the only order that it can be shut in', () => {
    const below = run([click('her-door-out')], night);
    expect(run([click('back-door')], below).flags.backDoor).toBe('ajar');
    const dry = run([click('her-bag-ajar'), click('back-door'), click('back-door')], below);
    expect(dry.flags.backDoor).toBe('outer');
    expect(run(shut, night).flags).toMatchObject({ backDoor: 'home', hester: 'stairs', fat: 'used' });
  });

  it('is over when he stands aside, and by nothing else', () => {
    const watched = run(shut, night);
    for (const spot of ['back-door', 'her-bag-in', 'argus-back-door', 'me-stairs'])
      expect(run([click(spot)], watched).flags, spot).toEqual(watched.flags);
    for (const spot of [
      'kitchen-hearth',
      'kitchen-wall',
      'kitchen-table',
      'kitchen-dresser',
      'kitchen-cellar',
    ])
      expect(run([click(spot)], watched).flags.watch, spot).toBe('third');
  });
});

describe('the third night', () => {
  const asked = (count: number) =>
    run(
      [click('her-table'), ...words.slice(0, count).map((word) => click(`word-${word}`))],
      run([...first, ...second], evening()),
    );

  it('asks again when the answer is not true', () => {
    const wrong = ['right', 'left', 'right', 'right', 'left', 'right', 'waistcoat'];
    for (const [i, word] of wrong.entries())
      expect(run([click(`word-${word}`)], asked(i)).flags.asked, `question ${i + 1}`).toBe(i);
  });

  it('takes either answer to what nobody can know', () => {
    expect(run([click('word-right')], asked(7)).flags).toMatchObject({ asked: 8, keySafe: 'no' });
    expect(run([click('word-right')], asked(8)).flags).toMatchObject({ asked: 9, advice: 'keep' });
  });

  it('wants something that the wind would never do', () => {
    for (const word of ['left', 'right', 'glass', 'waistcoat'])
      expect(run([click(`word-${word}`)], asked(9)).flags.sign, word).toBe(false);
    expect(run([click('word-cup')], asked(9)).flags.sign).toBe(true);
  });

  it('tells her what she last asked when he looks into her book', () => {
    for (let i = 0; i < 10; i++) expect(texts(asked(i), click('question'))).toMatch(/[.?]$/);
  });
});

describe('every order of actions', () => {
  let result: ReturnType<typeof explore<HouseFlags>>;
  beforeAll(() => {
    result = explore(house, (s) => s.flags.sixthWritten, {
      limit: 2_000_000,
      from: [evening()],
      until: (s) => s.flags.chapter > 6,
    });
    // The page after the last one belongs to the next chapter.
    result.visited = result.visited.filter((s) => s.flags.chapter === 6);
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
    expect(wrong((s) => s.items.includes('ewer') === (s.flags.ewer === 'carried'))).toEqual([]);
    expect(wrong((s) => s.items.includes('fat') === (s.flags.fat === 'carried'))).toEqual([]);
  });

  it('never leaves the present, and goes down only in the second night', () => {
    expect(wrong((s) => s.variant === 'now' && s.flags.chapter === 6)).toEqual([]);
    expect(wrong((s) => roomOf(s.view) === 'household' || s.flags.watch === 'second')).toEqual([]);
  });

  it('always has a hint for what is left to do', () => {
    const lost = result.visited.filter(
      (s) => !s.flags.sixthWritten && !hintEntries(house, s).some((entry) => !entry.solved),
    );
    expect(lost.map((s) => [s.view, s.flags.watch, s.flags.hester])).toEqual([]);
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
    expect(
      missingPictures('household', pictures, layout.pictured, partsOf, seen('household').map(sightOf)),
    ).toEqual([]);
    expect(
      missingPictures(
        'kitchen',
        kitchenPictures,
        kitchenLayout.pictured,
        kitchen.partsOf,
        seen('kitchen').map(kitchen.sightOf),
      ),
    ).toEqual([]);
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
    expect(wrongSizes('household', pictures)).toEqual([]);
  });
});
