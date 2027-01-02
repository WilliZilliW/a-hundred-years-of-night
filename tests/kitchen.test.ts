import { beforeAll, describe, expect, it } from 'vitest';
import pictures from '../public/art/kitchen/index.json';
import studyPictures from '../public/art/study/index.json';
import { explore } from '../src/engine/core/explore';
import { perform } from '../src/engine/core/rules';
import type { Action, GameState } from '../src/engine/core/types';
import { hardToHit } from '../src/engine/view/targets';
import { createCues } from '../src/game/cues';
import layout from '../src/game/kitchen/layout.json';
import { partsOf, sightOf } from '../src/game/kitchen/sight';
import { Mood } from '../src/game/mood';
import type { Index } from '../src/game/room-art';
import { house } from '../src/game/rules';
import { type HouseFlags, presence, roomOf } from '../src/game/state';
import studyLayout from '../src/game/study/layout.json';
import * as study from '../src/game/study/sight';
import { tonight } from './begin';
import { missingPictures, wrongSizes } from './pictures';

type House = GameState<HouseFlags>;

const click = (hotspot: string): Action => ({ type: 'click', hotspot });
const use = (item: string, hotspot: string): Action => ({ type: 'use', item, hotspot });
const say = (option: number): Action => ({ type: 'choose', option });
const back: Action = { type: 'do', name: 'back' };

const run = (actions: Action[], from: House): House =>
  actions.reduce((state, action) => perform(house, state, action).state, from);

/** The evening after a first night that ended well. */
function evening(alarm: HouseFlags['alarm'] = 'opened'): House {
  const state = tonight();
  const flags: Partial<HouseFlags> = {
    bent: true,
    ran: true,
    understood: true,
    sawBefore: true,
    returned: true,
    pressure: 5,
    keyStone: 'empty',
    stop: 'set',
    cabinetOpen: true,
    planks: 'up',
    braced: 3,
    alarm,
    written: true,
  };
  return run([{ type: 'do', name: 'turn-page' }], { ...state, flags: { ...state.flags, ...flags } });
}

const down = [click('to-kitchen'), click('back-door'), click('house-bolts'), back];
const toLater = [click('steps-up'), click('clock'), click('mark-later'), click('to-kitchen-later')];
const readWall = [click('white-wall-later'), click('lines'), back];
const seeBar = [click('buttery-later'), click('fallen-bar'), back];
const laterToBefore = [
  click('steps-later'),
  click('clock-later'),
  click('mark-before'),
  click('to-kitchen-before'),
];
const wish = [click('white-wall-before'), click('flat-pencil'), use('pencil', 'bare-wall'), back];
const mend = [
  click('back-door-before'),
  click('old-window'),
  back,
  click('buttery-before'),
  click('ladle'),
  back,
  use('lead', 'brazier'),
  use('hot', 'buttery-before'),
  back,
];
const beforeToNow = [click('steps-before'), click('clock-before'), click('mark-now'), click('to-kitchen')];
const out = [click('buttery-door'), click('knock')];
const end = [click('hester'), say(3), click('buttery-door'), click('bar-door'), back, click('steps-up')];
const write: Action = { type: 'do', name: 'write' };

const all = [
  ...down,
  ...toLater,
  ...readWall,
  ...seeBar,
  ...laterToBefore,
  ...wish,
  ...mend,
  ...beforeToNow,
  ...out,
];

describe('the way through', () => {
  it('goes from the bolts to the page', () => {
    const asked = run([...all, ...end], evening());
    expect(asked.flags).toMatchObject({ hesterOut: true, tea: true, barred: true, voice: 'asked' });
    const done = run([say(0), click('steps-up'), write], asked);
    expect(done.flags).toMatchObject({ ninthWritten: true, voice: 'silent' });
    expect(done.items).toEqual([]);
  });

  it('remembers what he answered', () => {
    const done = run([say(1), click('steps-up'), write], run([...all, ...end], evening()));
    expect(done.flags.voice).toBe('answered');
  });

  it('works with a visit for each of the two, and a talk in between', () => {
    const talk = [click('buttery-door'), click('knock'), say(0), say(1), say(0)];
    const state = run([...down, ...talk], evening());
    expect(state.flags).toMatchObject({ barMet: true, dayMet: true, dayKnown: false });
  });
});

const texts = (state: House, action: Action) =>
  perform(house, state, action).effects.flatMap((e) => (e.type === 'say' ? [e.line] : []));

describe('the evening', () => {
  it('begins in one of two houses, whichever way the first night went', () => {
    const ends = (['none', 'due', 'here', 'still', 'gone', 'opened'] as const).map((alarm) =>
      JSON.stringify(evening(alarm).flags),
    );
    expect(new Set(ends).size).toBe(2);
  });

  it('keeps him downstairs until the back door is bolted', () => {
    const met = run([click('to-kitchen')], evening());
    for (const spot of ['steps-up', 'buttery-door']) expect(run([click(spot)], met).view).toBe('kitchen');
  });

  it('does not write what he does not know', () => {
    const first = [
      ...down,
      click('steps-up'),
      click('clock'),
      click('mark-before'),
      click('to-kitchen-before'),
    ];
    const state = run([...first, click('white-wall-before'), click('flat-pencil')], evening());
    expect(texts(state, use('pencil', 'bare-wall'))[0]?.text).toMatch(/nothing to say/);
    expect(run([use('pencil', 'bare-wall')], state).items).toEqual(['pencil']);
  });

  it('shows the first trace of each change in the same house, a hundred years on', () => {
    const mended = run([...down, ...toLater, ...readWall, ...laterToBefore, ...wish, ...mend], evening());
    const later = run(
      [click('steps-before'), click('clock-before'), click('mark-later'), click('to-kitchen-later')],
      mended,
    );
    expect(texts(run([click('white-wall-later')], later), click('lines'))[0]?.text).toMatch(
      /first line is mine/,
    );
    expect(texts(run([click('buttery-later')], later), click('bars-later'))[0]?.text).toMatch(/Three bars/);
  });

  it('sinks the candles for what is there, and not for his own breath', () => {
    const away = [click('steps-up'), click('clock'), click('mark-before'), click('to-kitchen-before')];
    const own = run([...down, ...away, ...beforeToNow, click('back-door'), click('keyhole')], evening());
    expect([own.flags.breath, presence(own)]).toEqual(['mine', false]);
    const mended = run([back, ...away, ...mend, ...beforeToNow, click('back-door'), click('keyhole')], own);
    expect([mended.flags.breath, presence(mended)]).toEqual(['theirs', true]);
    expect(presence(run([back], mended))).toBe(false);
  });
});

describe('every order of actions', () => {
  let result: ReturnType<typeof explore<HouseFlags>>;
  beforeAll(() => {
    result = explore(house, (s) => s.flags.ninthWritten, {
      limit: 2_000_000,
      from: [evening('opened'), evening('gone')],
      // The next page is explored by itself, in cellar.test.ts.
      until: (s) => s.flags.chapter > 2,
    });
    console.info(
      `${result.states} states, ${result.actions} actions, shortest way ${result.shortest?.length} actions`,
    );
  }, 60_000);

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
    const { visited } = result;
    expect(visited.length).toBeGreaterThan(1000);
    for (const item of ['lead', 'pencil'] as const)
      expect(wrong((s) => s.items.includes(item) === (s.flags[item] === 'carried'))).toEqual([]);
    expect(wrong((s) => s.items.includes('ladle') === (s.flags.ladle === 'carried'))).toEqual([]);
    expect(wrong((s) => s.items.includes('hot') === (s.flags.ladle === 'hot'))).toEqual([]);
  });

  it('never takes melted lead up the stairs or out of its time', () => {
    expect(wrong((s) => !s.items.includes('hot') || (s.variant === 'before' && s.view !== 'room'))).toEqual(
      [],
    );
  });

  it('lets her out only when the bar holds and she knows him', () => {
    expect(
      wrong((s) => !s.flags.hesterOut || (s.flags.ladle === 'spent' && s.flags.pencil === 'used')),
    ).toEqual([]);
  });

  it('does not ask before she is safe and the door is barred', () => {
    expect(
      wrong((s) => s.flags.voice === 'none' || (s.flags.hesterOut && s.flags.tea && s.flags.barred)),
    ).toEqual([]);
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
    const index = pictures as unknown as Index;
    expect(
      missingPictures('kitchen', index, layout.pictured, partsOf, inRoom('kitchen').map(sightOf)),
    ).toEqual([]);
    const above = studyPictures as unknown as Index;
    const seen = inRoom('study').map(study.sightOf);
    expect(missingPictures('study', above, studyLayout.pictured, study.partsOf, seen)).toEqual([]);
    expect(wrongSizes('kitchen', index)).toEqual([]);
  });

  it('has no event too long for two rows', () => {
    expect(result.events.size).toBeGreaterThan(5);
    expect([...result.events].filter((text) => text.length > 115)).toEqual([]);
  });
});
