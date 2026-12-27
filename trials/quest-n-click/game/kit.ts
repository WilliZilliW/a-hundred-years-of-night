import type { Cmd, Cond, HotspotDef, Id, PropDef, RoomDef, Rule, Value } from '@quest-n-click/engine/content';

/** Small words for writing the rooms. Everything here only builds plain data for the engine. */

export type Time = 'now' | 'before' | 'later';
export type View = 'room' | 'door' | 'cabinet' | 'clock';

export const TIMES: Time[] = ['now', 'before', 'later'];
export const VIEWS: View[] = ['room', 'door', 'cabinet', 'clock'];

// Conditions

export const is = (flag: Id, eq: Value): Cond => ({ flag, eq });
export const under = (flag: Id, lt: number): Cond => ({ flag, lt });
export const atLeast = (flag: Id, gte: number): Cond => ({ flag, gte });
export const not = (cond: Cond): Cond => ({ not: cond });
export const all = (...conds: Cond[]): Cond => ({ all: conds });
export const any = (...conds: Cond[]): Cond => ({ any: conds });

/** The clock stands still between the first push at the door and the player's push at the pendulum. */
export const stopped = all('bent', '!ran');
export const inHand = all(not(is('planks', 'inside')), under('braced', 3));
/** Something is really there. The candles sink, and only then. */
export const presence = any(stopped, inHand);

// Commands

export const when = (cond: Cond, then: Cmd[], otherwise?: Cmd[]): Cmd =>
  otherwise ? { if: cond, then, else: otherwise } : { if: cond, then };

/** Says the next line each time, and stays on the last one. */
export const vary = (id: Id, ...lines: string[]): Cmd => ({ id: `vary.${id}`, nth: lines.map((line) => [line]) });

/** Changes facts, and lets the picture follow at once. The engine alone would wait until the end of the action. */
export const change = (facts: Record<Id, Value>): Cmd[] => [
  ...Object.entries(facts).map(([id, value]): Cmd => ({ set: [id, value] })),
  { custom: 'look-again' },
];

interface Sound {
  /** How long the game waits before going on, in milliseconds. */
  wait?: number;
  shake?: number;
}

/** A sound, its description for those who can not hear it, and a wait. */
export const heard = (sfx: Id, caption: string, { wait = 500, shake = 0 }: Sound = {}): Cmd[] => [
  { sfx, caption },
  ...(shake ? [when('!soft', [{ shake }])] : []),
  { wait },
];

/** The same time passes when "reduce motion" turns the fade into a cut. */
export const fadeIn = (prop: Id, ms: number): Cmd => ({ parallel: [[{ show: prop, fade: ms }], [{ wait: ms }]] });
export const fadeOut = (prop: Id, ms: number): Cmd => ({ parallel: [[{ hide: prop, fade: ms }], [{ wait: ms }]] });

/** Goes to another room in the dark. The last command still belongs to the room that was left. */
export const throughTheDark = (room: Id, ms: number, wait: number): Cmd[] => [
  fadeIn('cue-black', ms),
  { wait },
  { goto: room },
  { hide: 'cue-black' },
];

// Places

export interface Spot {
  id: Id;
  /** May hold text switches: `{flag?value=text|*=text}`. */
  name: string;
  if?: Cond;
  /** A click. */
  use: Cmd[];
  /** The Look verb. Leave out if looking is all that a click does. */
  look?: Cmd[];
  items?: Partial<Record<Id, Cmd[]>>;
  /** What the house does after a click here, as an event of `night.ts`. Nothing with `null`. */
  after?: Id | null;
}

export interface Place {
  time: Time;
  view: View;
  name: string;
  description: string;
  spots: Spot[];
  onEnter?: Cmd[];
}

type Shown = [part: Id, cond: Cond];

/** The table of consequences: which pieces are laid on each picture, and when. */
const SHOWN: Record<Time, Shown[]> = {
  now: [
    ['dial-tenPastTwo', '!ran'],
    ...[1, 2, 3].map((n): Shown => [`blind-${n}`, is('blind', n)]),
    ['cabinet-full', all('cabinetOpen', is('planks', 'inside'))],
    ['cabinet-empty', not(is('planks', 'inside'))],
    ['wall-crack', all(is('keyStone', 'empty'), is('braced', 0))],
    ['sideWindow-broken', is('braced', 3)],
    ...[1, 2, 3].map((n): Shown => [`door-shut${n}`, all(is('braced', 0), is('pressure', n))]),
    ['door-shut4', all(is('braced', 0), atLeast('pressure', 4))],
    ...[1, 2, 3].map((n): Shown => [`door-boards${n - 1}`, is('braced', n)]),
    ['floor-stop', all(is('stop', 'set'), is('braced', 0))],
    ['rug-hollow', 'returned'],
    ['plate-true', is('alarm', 'opened')],
  ],
  before: [
    ['looseStone-false', not(is('stop', 'loose'))],
    ['wall-packet', is('keyStone', 'out')],
    ['wall-plain', is('keyStone', 'empty')],
    ['floor-stop', is('stop', 'set')],
  ],
  later: [
    ['door-tilted', all(is('stop', 'set'), under('braced', 3))],
    ['door-standing', is('braced', 3)],
    ['cabinet-shoes', all('cabinetOpen', is('planks', 'inside'))],
    ['cabinet-bare', all(not(is('planks', 'inside')), under('braced', 3))],
    ['wall-stain', all('rust', not(is('keyStone', 'empty')))],
    ['wall-hollow', all(is('keyStone', 'empty'), under('braced', 3))],
  ],
};

/** Which pieces exist in which view. The others can not be seen from there. */
const SEEN: Record<View, RegExp> = {
  room: /./,
  door: /^(cabinet|wall|sideWindow|door|floor|looseStone)-/,
  cabinet: /^(blind|cabinet|door|looseStone)-/,
  clock: /^(dial|blind)-/,
};

/** Never true: these pictures are shown and hidden by commands only. */
const CUE: Cond = 'cue';
const LIGHT_FPS = 12;
const LIGHT_FRAMES = 24;
const SWING = { room: { frames: 13, fps: 12 }, clock: { frames: 25, fps: 24 } };

const frames = (room: Id, name: string, count: number) =>
  Array.from({ length: count }, (_, i) => `${room}/${name}-${i}`);

function moving(room: Id, time: Time, view: View): Record<Id, PropDef & { cond?: Cond }> {
  const out: Record<Id, PropDef> = {};
  if (time === 'now') {
    const light = frames(room, 'light', LIGHT_FRAMES);
    out.light = { img: light[0], anims: { burn: { frames: light, fps: LIGHT_FPS, loop: true } } };
    out.first = { img: `${room}/first`, visible: stopped };
    out.second = { img: `${room}/second`, visible: inHand };
    out['cue-first'] = { img: `${room}/first`, visible: CUE };
    out['cue-second'] = { img: `${room}/second`, visible: CUE };
    if (view === 'room')
      for (const n of [0, 1]) {
        const tall = frames(room, `tall${n}`, LIGHT_FRAMES);
        const low = frames(room, `low${n}`, LIGHT_FRAMES);
        out[`tall${n}`] = {
          img: tall[0],
          visible: not(presence),
          anims: { burn: { frames: tall, fps: LIGHT_FPS, loop: true } },
        };
        out[`low${n}`] = {
          img: low[0],
          visible: presence,
          anims: { burn: { frames: low, fps: LIGHT_FPS, loop: true } },
        };
      }
  }
  if (time !== 'before' && (view === 'room' || view === 'clock')) {
    const swing = frames(room, 'swing', SWING[view].frames);
    const there = [...swing, ...swing.slice(1, -1).reverse()];
    // It hangs still, straight down, while the clock has stopped.
    const middle = swing[(swing.length - 1) / 2];
    out.swinging = {
      img: middle,
      states: { going: middle ?? '', still: middle ?? '' },
      initial: 'going',
      anims: { swing: { frames: there, fps: SWING[view].fps, loop: true } },
    };
  }
  return out;
}

/** Copies for the cues, so that a cue never disturbs the pictures that follow the state. */
const CUES: Record<Id, Record<Id, string>> = {
  'door-now': {
    'cue-bend': 'door-shut1',
    'cue-dark': 'sideWindow-dark',
    'cue-near': 'sideWindow-near',
    'cue-face': 'sideWindow-face',
    'cue-broken': 'sideWindow-broken',
    'cue-held': 'door-boards2',
  },
  'room-now': { 'cue-day': 'day' },
};

export const AFTER = 'acted';

export function place({ time, view, name, description, spots, onEnter = [] }: Place): RoomDef {
  const id = `${view}-${time}`;
  const after = (event: Id | null): Cmd[] => (time === 'now' && event ? [{ emit: event }] : []);

  const props: Record<Id, PropDef> = {};
  for (const [part, cond] of SHOWN[time])
    if (SEEN[view].test(part) && !(view === 'cabinet' && time === 'later' && part.startsWith('wall')))
      props[part] = { img: `${id}/${part}`, visible: cond };
  Object.assign(props, moving(id, time, view));
  for (const [cue, picture] of Object.entries(CUES[id] ?? {})) props[cue] = { img: `${id}/${picture}`, visible: CUE };
  props['cue-black'] = { img: 'screen/black', visible: CUE };

  const hotspots: Record<Id, HotspotDef> = {};
  const on: Rule[] = [];
  const everywhere: Spot[] =
    view === 'room'
      ? []
      : [
          {
            id: 'back',
            name: 'Step back',
            use: [{ goto: `room-${time}` }],
            look: ['Back there is the middle of the room.'],
            after: 'glanced',
          },
        ];
  if (view !== 'room') props['back-mark'] = { img: 'ui/back' };

  for (const spot of [...spots, ...everywhere]) {
    hotspots[spot.id] = {
      name: spot.name,
      defaultVerb: spot.look ? 'use' : 'look',
      onTap: 'go',
      ...(spot.if ? { visible: spot.if } : {}),
    };
    const event = spot.after === undefined ? AFTER : spot.after;
    const rule = (what: string, rest: Omit<Rule, 'id'>) => on.push({ id: `${id}.${spot.id}.${what}`, ...rest });
    if (spot.look) {
      rule('use', { verb: 'use', a: spot.id, do: [...spot.use, ...after(event)] });
      rule('look', { verb: 'look', a: spot.id, do: [...spot.look, ...after(event === 'glanced' ? event : AFTER)] });
    } else rule('look', { verb: ['look', 'use'], a: spot.id, do: [...spot.use, ...after(event)] });
    for (const [item, commands] of Object.entries(spot.items ?? {}))
      if (commands) rule(item, { verb: 'use', a: item, b: spot.id, do: [...commands, ...after('used')] });
  }

  const loops: Cmd[] = [];
  for (const [prop, def] of Object.entries(props))
    for (const anim of Object.keys(def.anims ?? {}))
      loops.push(
        prop === 'swinging' && time === 'now'
          ? when(stopped, [{ stopAnim: prop }], [{ play: [prop, anim] }])
          : { play: [prop, anim] },
      );

  return {
    id,
    name,
    description,
    decor: `decor/${id}`,
    hero: false,
    renderer: 'canvas',
    music: time === 'now' ? 'tonight' : time === 'before' ? 'noon' : 'grey',
    props,
    hotspots,
    on,
    onEnter: [...loops, ...onEnter],
    // A loop is not saved and would stand still after loading a game. All of them last two seconds, so this
    // starts them again at the end of a turn.
    ...(loops.length
      ? {
          scripts: [
            {
              id: `${id}.alive`,
              loop: true,
              do: [...loops, { wait: 4000 }],
              stepIds: [...loops.map((_, i) => `${id}.alive.${i}`), `${id}.alive.wait`],
            },
          ],
        }
      : {}),
    stage: { transition: { kind: 'fade', ms: 300 } },
  };
}
