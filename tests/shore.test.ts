import { beforeAll, describe, expect, it } from 'vitest';
import { explore } from '../src/engine/core/explore';
import { hintEntries } from '../src/engine/core/hints';
import { perform } from '../src/engine/core/rules';
import type { Action, GameState } from '../src/engine/core/types';
import { hardToHit } from '../src/engine/view/targets';
import { createCues } from '../src/game/cues';
import { Mood } from '../src/game/mood';
import { type Index, SHORE_LIGHTS } from '../src/game/room-art';
import { house } from '../src/game/rules';
import { journal } from '../src/game/shore/journal';
import layout from '../src/game/shore/layout.json';
import { inHand } from '../src/game/shore/leaves';
import { mistIn } from '../src/game/shore/moving';
import { partsOf, sightOf } from '../src/game/shore/sight';
import { bare, SHORE, WHOLE } from '../src/game/shore/state';
import { NO_MIST, towards } from '../src/game/shore/weather';
import { type HouseFlags, paintedTime, presence, roomOf } from '../src/game/state';
import studyLayout from '../src/game/study/layout.json';
import * as study from '../src/game/study/sight';
import { tonight } from './begin';
import { missingPictures, wrongSizes } from './pictures';

type House = GameState<HouseFlags>;

const { SEVENTH } = await import('../tools/browser.mjs' as string);
const pictures = (await import('../public/art/shore/index.json' as string)).default as Index;
const studyPictures = (await import('../public/art/study/index.json' as string)).default as Index;

const click = (hotspot: string): Action => ({ type: 'click', hotspot });
const use = (item: string, hotspot: string): Action => ({ type: 'use', item, hotspot });
const pick = (option: number): Action => ({ type: 'choose', option });

const run = (actions: Action[], from: House): House =>
  actions.reduce((state, action) => perform(house, state, action).state, from);
const texts = (state: House, action: Action) =>
  perform(house, state, action)
    .effects.flatMap((e) => (e.type === 'say' ? [e.line.text] : []))
    .join(' ');

/** Her book has been shut, and the other one is opened again. */
function evening(changes: Partial<HouseFlags> = {}, items: string[] = []): House {
  const state = tonight();
  const flags = { ...state.flags, ...(SEVENTH as HouseFlags), ...changes };
  return run([{ type: 'do', name: 'turn-page' }], { ...state, view: 'hers', flags, items });
}

const things = ['mirror', 'hearth', 'inner', 'shelf', 'window', 'cabinet', 'chair'].map((name) =>
  click(`mist-${name}`),
);
const lights = [click('mist-side-window'), click('mist-side-window'), click('mist-candles')];
const emptied = [...things, click('her-novel'), ...lights, click('mist-clock')];
const ashore = [...emptied, click('mist-garden-door'), click('mist-argus-door'), click('mist-garden-door')];
const read = [
  click('foam'),
  click('foam'),
  use('novel', 'flat-stone'),
  click('pin'),
  click('pin'),
  click('read-on'),
  click('last-page'),
];
const torn = [...ashore, ...read, use('hairpin', 'foam-near')];

/** Puts the strips in order, each where it belongs, and always with the one that is in the hand. */
function laid(from: House): House {
  let state = from;
  for (let i = 0; i < WHOLE.length; i++) {
    const now = state.flags.strips;
    if (now[i] === WHOLE[i]) continue;
    const other = now.indexOf(WHOLE[i] as string);
    state = run([click(`strip-${i + 1}`), click(`strip-${other + 1}`), click(`strip-${i + 1}`)], state);
  }
  return state;
}

describe('the way through', () => {
  it('goes from the mist to the morning', () => {
    const there = run(ashore, evening());
    expect(there).toMatchObject({ view: 'sea', items: ['novel'], flags: { mist: 'shore' } });
    const night = run([...read, use('hairpin', 'foam-near')], there);
    expect(night).toMatchObject({ view: 'leaves', items: [], flags: { mist: 'home', pin: 'hers' } });
    const whole = laid(night);
    expect(whole).toMatchObject({ items: [], flags: { strips: WHOLE } });
    const end = ['must', 'trust', 'again'].reduce(
      (state, lost) => run([click(`lost-${lost}`), pick(0)], state),
      whole,
    );
    expect(end).toMatchObject({ view: 'room', talk: null });
    expect(end.flags).toMatchObject({ must: 'go', trust: 'hester', again: 'yes', decemberWritten: true });
    expect(journal(end).paragraphs.join(' ')).toContain('I must go from here, before the year is out.');
  });

  it('opens saves from before this chapter', () => {
    const now = evening();
    const old = Object.fromEntries(Object.entries(now.flags).filter(([name]) => !(name in SHORE)));
    const flags = { ...now.flags, ...SHORE };
    expect(house.migrate?.({ ...now, flags: old as HouseFlags }, 7)).toEqual({ ...now, flags });
  });
});

describe('the mist', () => {
  it('takes nothing that he still holds on to', () => {
    const start = evening();
    for (const spot of ['mist-clock', 'mist-argus', 'mist-garden-door', 'mist-candles', 'mist-diary'])
      expect(run([click(spot)], start).flags, spot).toEqual(start.flags);
  });

  it('leaves the two lights as long as he looks at them', () => {
    const left = run([...lights.slice(0, 2), click('mist-candles')], evening());
    expect(left.flags.pane).toBe('left');
    const stared = run([click('mist-side-window'), click('mist-side-window')], left);
    expect(stared.flags.pane).toBe('bare');
    for (const spot of ['mist-argus', 'mist-clock', 'mist-mirror', 'mist-garden-door'])
      expect(run([click(spot)], stared).flags.pane, spot).toBe('gone');
  });

  it('does not open the garden door before the dog has said so', () => {
    const heard = run([...emptied, click('mist-garden-door')], evening());
    expect(bare(heard.flags)).toBe(true);
    expect(run([click('mist-garden-door'), click('mist-garden-door')], heard).view).toBe('room');
    expect(run([click('mist-argus-door'), click('mist-garden-door')], heard).view).toBe('sea');
  });

  it('gets thicker with everything that goes, and never by a jump', () => {
    let state = evening();
    let before = mistIn(state)?.level ?? 0;
    for (const action of things) {
      state = run([action], state);
      const level = mistIn(state)?.level ?? 0;
      expect(level).toBeGreaterThan(before);
      before = level;
    }
    const target = mistIn(state) ?? NO_MIST;
    expect(towards(NO_MIST, target, 1 / 60).level).toBeLessThan(0.05);
    let now = NO_MIST;
    for (let i = 0; i < 900; i++) now = towards(now, target, 1 / 60);
    expect(now).toEqual(target);
  });

  it('is not one of the things that sink the candles', () => {
    for (let i = 0; i <= ashore.length; i++) expect(presence(run(ashore.slice(0, i), evening()))).toBe(false);
  });
});

describe('the shore', () => {
  it('does not let him get to her, and does not let him past the pin', () => {
    const there = run([...ashore, click('foam'), click('foam')], evening());
    expect(run([click('sleeping-sea')], there).flags.her).toBe('asked');
    const sat = run([click('flat-stone'), click('pages-unread'), click('right-page')], there);
    expect(sat).toMatchObject({ view: 'novel', flags: { novel: 'carried', pin: 'book' } });
    expect(run([click('pin')], sat).flags.pin).toBe('touched');
  });

  it('lets him get up again with the book half read', () => {
    const sat = run([...ashore, ...read.slice(0, 5), { type: 'do', name: 'back' }], evening());
    expect(sat).toMatchObject({ view: 'sea', items: ['novel', 'hairpin'] });
    expect(run([click('flat-stone'), click('read-on'), click('last-page')], sat).flags.novel).toBe(
      'finished',
    );
  });
});

describe('the torn leaf', () => {
  const night = () => run(torn, evening());

  it('has been lying out for a long time', () => expect(paintedTime(night())).toBe('later'));

  it('keeps five strips on the stone and one in the hand', () => {
    const one = run([click('strip-1')], night());
    expect(one.items).toEqual(['leaf']);
    expect(inHand(one.flags)).toBe('d');
    const two = run([use('leaf', 'strip-2')], one);
    expect(inHand(two.flags)).toBe('a');
    expect(run([click('strip-1')], two)).toMatchObject({ items: [], flags: { strips: 'adfceb' } });
  });

  it('is only whole in one order, although others make sense', () => {
    // "whether ... who has never asked me for anything", and "I should see her again" first: both read well, but not in ink.
    for (const order of ['aecdbf', 'abcfed', 'adcbef', 'afcdeb'])
      expect(sightOf({ ...night(), flags: { ...night().flags, strips: order } }).leaf).toBe('none');
    expect(sightOf({ ...night(), flags: { ...night().flags, strips: WHOLE } }).leaf).toBe('whole');
  });

  it('may be left as it is', () => {
    const end = ['must', 'trust', 'again'].reduce(
      (state, lost) => run([click(`lost-${lost}`), pick(2)], state),
      laid(night()),
    );
    expect(end.flags).toMatchObject({ must: 'torn', trust: 'torn', again: 'torn', decemberWritten: true });
    expect(journal(end).paragraphs.join(' ')).toContain('I must \u2026, before');
  });

  it('can be thought about first', () => {
    const asked = run([click('lost-must'), pick(3)], laid(night()));
    expect(asked).toMatchObject({ talk: null, view: 'leaves', flags: { must: 'none' } });
  });

  it('is read aloud strip by strip', () => {
    for (let i = 1; i <= 6; i++) expect(texts(night(), click(`strip-${i}`))).toMatch(/\u201c.+\u201d/);
  });
});

describe('every order of actions', () => {
  let result: ReturnType<typeof explore<HouseFlags>>;
  beforeAll(() => {
    result = explore(house, (s) => s.flags.decemberWritten, {
      limit: 2_000_000,
      from: [evening()],
      until: (s) => s.flags.chapter > 7,
    });
    // The page after the last one belongs to the next chapter.
    result.visited = result.visited.filter((s) => s.flags.chapter === 7);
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
    expect(wrong((s) => s.items.includes('novel') === ['carried', 'open'].includes(s.flags.novel))).toEqual(
      [],
    );
    expect(wrong((s) => s.items.includes('hairpin') === (s.flags.pin === 'hand'))).toEqual([]);
    expect(wrong((s) => s.items.includes('leaf') === s.flags.strips.includes('-'))).toEqual([]);
  });

  it('never leaves the night it is', () => {
    expect(wrong((s) => s.variant === 'now' && s.flags.chapter === 7)).toEqual([]);
    expect(wrong((s) => s.view === 'room' || roomOf(s.view) === 'shore')).toEqual([]);
  });

  it('always has a hint for what is left to do', () => {
    const lost = result.visited.filter(
      (s) => !s.flags.decemberWritten && !hintEntries(house, s).some((entry) => !entry.solved),
    );
    expect(lost.map((s) => [s.view, s.flags.mist, s.flags.her])).toEqual([]);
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
    expect(missingPictures('shore', pictures, layout.pictured, partsOf, seen('shore').map(sightOf))).toEqual(
      [],
    );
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
    expect(wrongSizes('shore', pictures, SHORE_LIGHTS)).toEqual([]);
  });
});
