import type { SoundFile } from '../engine/view/sound-desk';
import { leaning } from './cellar/below';
import { sealed } from './cellar/state';
import { below } from './other/state';
import { BREAKS } from './run/state';
import { mistIn } from './shore/moving';
import { inRuin, presence, roomOf, type State } from './state';
import { begun, grown, prepared } from './upstairs/state';

const LOOPS = [
  'clock',
  'clock-far',
  'wind',
  'fire',
  'breath',
  'presence',
  'summer',
  'drip',
  'storm',
  'leaves-far',
  'water-far',
  'rain',
  'hill',
  'river-in',
  'sea',
  'world',
  'buzz',
  'last-wind',
  'stone',
  'plain',
  'morning',
  'spur',
  'needles',
] as const;
const EFFECTS = [
  'latch',
  'bend',
  'clock-stops',
  'clock-runs',
  'clock-forward',
  'clock-back',
  'heart',
  'stone-falls',
  'rust',
  'creak',
  'door-leans',
  'chair',
  'blind',
  'wall-groans',
  'stone-scrape',
  'set-stone',
  'paper',
  'locked',
  'unlock',
  'take-planks',
  'skid',
  'boards',
  'prop',
  'bolts-drawn',
  'blackout',
  'steps',
  'steps-away',
  'inner-door',
  'scare',
  'scare-soft',
  'long-push',
  'leaves',
  'pen',
  'page',
  'steps-below',
  'bolts-below',
  'door-soft',
  'bolts-home',
  'bar-turns',
  'knock',
  'bolt-back',
  'bar-drops',
  'bar-lifts',
  'held-breath',
  'their-breath',
  'growl',
  'asks',
  'strip-lead',
  'take-ladle',
  'take-pencil',
  'melt',
  'pour',
  'pencil',
  'plate',
  'plate-soft',
  'cellar-unlocks',
  'cellar-steps',
  'stub',
  'knock-far',
  'knock-once',
  'knock-four',
  'knock-five',
  'knock-six',
  'knock-unsure',
  'lid-opens',
  'titter',
  'lid-falls',
  'lid-falls-soft',
  'carry-stone',
  'stone-down',
  'knock-lid',
  'knock-back',
  'says-yes',
  'lid-lifts',
  'take-chisel',
  'chisel-tries',
  'chisel',
  'goes-down',
  'heel',
  'log-settles',
  'water-poured',
  'dog-walks',
  'crank',
  'bell-once',
  'bell-far',
  'bell-three',
  'bell-hangs',
  'wire-snaps',
  'take-rose',
  'sack-falls',
  'chalk',
  'stone-grates',
  'pipe-grates',
  'chair-carried',
  'wind-drops',
  'pushes',
  'door-gives',
  'stone-falls-far',
  'glass-breaks',
  'leaves-move',
  'pipe-falls',
  'own-voice',
  'two-heels',
  'one-bolt-more',
  'dog-pulls',
  'rope-tied',
  'climb',
  'hill-breathes',
  'match',
  'pebble',
  'feet-behind',
  'dog-barks',
  'throw-stone',
  'candle-set',
  'thread',
  'wax',
  'key-falls',
  'round-the-pit',
  'goes-round',
  'howl',
  'roar-far',
  'roar',
  'wave',
  'into-water',
  'barks-right',
  'barks-far',
  'hester-calls',
  'sleeve-pulls',
  'wades',
  'falls-in',
  'washed-back',
  'wrong-hand',
  'haul',
  'haul-slips',
  'nose',
  'knocks-below',
  'bed-creaks',
  'blind-up',
  'ewer-lifted',
  'fire-hisses',
  'her-door-locks',
  'three-bolts-below',
  'puff',
  'argus-hoarse',
  'door-past-her',
  'stands-ajar',
  'door-on-bag',
  'bag-drags',
  'leans-on-it',
  'take-pot',
  'bolt-greased',
  'her-steps-down',
  'bare-feet',
  'feels-bolts',
  'carrier',
  'cup-turned',
  'sea-turns',
  'mist-gives',
  'well',
  'tail',
  'door-goes',
  'she-speaks',
  'she-laughs',
  'pin-out',
  'touch',
  'strikes-five',
  'years-of-rain',
  'paper-strip',
  'leaf-whole',
  'pen-down',
  'let-go',
  'let-go-again',
  'years-go',
  'gnat',
  'chains-break',
  'chains-far',
  'passage-falls',
  'shelf-falls',
  'dog-falls',
  'room-goes',
  'mortar-runs',
  'dead-bell',
  'snip',
  'wire-out',
  'ring-off',
  'ring-on',
  'wire-on',
  'weight-slips',
  'take-weight',
  'hangs-on',
  'wipes',
  'take-scissors',
  'bell-off',
  'wheel-holds',
  'knock-stone',
  'chair-creaks',
  'great-door',
  'laughs-below',
  'laughs-1',
  'laughs-2',
  'laughs-3',
  'haze',
  'drifts',
  'she-wakes',
  'her-steps-by',
  'two-bells',
  'her-voice-far',
  'her-steps-up',
  'she-runs',
  'its-steps-up',
  'both-in-the-passage',
  'one-step-more',
  'scream',
  'scream-soft',
  'cup-stirs',
  'pads',
  'pads-round',
  'winds-clock',
  'prop-lifted',
  'boards-out',
  'bolt-slow',
  'bolt-foot',
  'bolt-sticks',
  'all-undone',
  'faints',
  'three-home',
  'string',
  'takes-hammer',
  'takes-line',
  'hammers',
  'ties-loops',
  'ties-clock',
  'cart-goes',
  'line-strains',
  'chair-walks',
  'finger-writes',
  'knot-opens',
  'stone-in-grass',
  'pen-laid',
  'lid-back',
  'leaf-torn',
  'key-half',
  'takes-needle',
  'key-down-stairs',
  'goes-after',
  'needle-falls',
  'cellar-opens',
  'chisel-flame',
  'talk-outside',
  'prop-goes',
  'prop-lies-down',
  'pen-trails',
  'old-door-opens',
  'house-falls',
  'house-falls-soft',
] as const;

export type SoundName = (typeof EFFECTS)[number];

const urls = (name: string) =>
  ['ogg', 'm4a'].map((type) => `${import.meta.env.BASE_URL}sounds/${name}.${type}`);

/** All made by `tools/sounds.py`. */
export const sounds: Record<string, SoundFile> = Object.fromEntries([
  ...LOOPS.map((name) => [name, { urls: urls(`${name}-loop`), bus: 'ambience' }]),
  ...EFFECTS.map((name) => [name, { urls: urls(name) }]),
]);

/** The background follows the state, so it is right after loading a saved game as well. */
export function loops(state: State): Record<string, number> {
  const { flags, variant, view } = state;
  if (inRuin(view)) return { spur: 1 };
  if (roomOf(view) === 'cellar') return cellarLoops(state);
  if (roomOf(view) === 'upstairs') return upstairsLoops(state);
  if (flags.chapter === 6) return herLoops(state);
  if (flags.chapter === 7) return shoreLoops(state);
  if (flags.chapter === 8) return runLoops(state);
  if (flags.chapter === 9) return otherLoops(state);
  if (flags.chapter === 10) return stepsLoops(state);
  if (flags.chapter === 11) return lastLoops(state);
  if (roomOf(view) === 'kitchen') return kitchenLoops(state);
  if (roomOf(view) === 'ravine') return ravineLoops(state);
  const nearClock = view === 'clock' ? 1.5 : 1;
  if (variant === 'before') return { summer: 1, 'clock-far': 0.5 * nearClock };
  if (variant === 'later') return { clock: 0.9 * nearClock };
  const stopped = flags.bent && !flags.ran;
  const nearDoor = view === 'door' ? 1 : 0.35;
  if (flags.chapter === 4)
    return { ...gale(state, 0.6), fire: 0.8, clock: 0.6 * nearClock, presence: presence(state) ? 0.8 : 0 };
  if (flags.chapter > 1) return { wind: 0.6, fire: 0.8, clock: 0.6 * nearClock };
  return {
    wind: 0.8,
    fire: 0.8,
    clock: stopped ? 0 : 0.6 * nearClock,
    breath: flags.pressure >= 3 && flags.pressure < 5 ? nearDoor : 0,
    presence: presence(state) ? 0.5 + 0.5 * nearDoor : 0,
  };
}

/** No clock can be heard down here, in any time. */
function kitchenLoops({ flags, variant, view }: State): Record<string, number> {
  if (variant === 'before') return { summer: 0.7, fire: view === 'kitchen' ? 0.5 : 0.25 };
  if (variant === 'later') return { wind: 0.25 };
  const breathing = !flags.hesterOut && ['heard', 'again', 'theirs'].includes(flags.breath);
  if (flags.chapter === 4) return { ...gale({ flags, variant, view } as State, 0.35), fire: 1.1 };
  return {
    wind: view === 'backdoor' ? 0.7 : 0.35,
    fire: view === 'kitchen' || view === 'butterydoor' ? 1.3 : 0.9,
    breath: breathing ? (view === 'backdoor' ? 1 : 0.3) : 0,
    presence: flags.breath === 'theirs' || flags.voice === 'asked' ? 0.7 : 0,
  };
}

/** The wind of the fourth evening. It gets up with every thing that is put right, and drops when it is here. */
function gale({ flags }: State, near: number): Record<string, number> {
  if (begun(flags)) return { wind: 0, storm: 0 };
  return { wind: near, storm: near * (0.5 + 0.3 * prepared(flags)) };
}

function upstairsLoops(state: State): Record<string, number> {
  const { flags, variant, view } = state;
  const outside = view === 'bedroom' ? 0.5 : 1;
  if (variant === 'before') return { summer: outside };
  if (variant === 'later') return { wind: 0.12 };
  return {
    ...gale(state, outside),
    'leaves-far': grown(flags) && !begun(flags) && view !== 'roof' ? 0.8 : 0,
    presence: presence(state) ? 0.8 : 0,
  };
}

/** The nights that Hester wrote down. No clock is heard in them but the one in the study. */
function herLoops(state: State): Record<string, number> {
  const { flags, view } = state;
  const room = roomOf(view);
  if (room === 'study') return { wind: 0.5, fire: 0.8, clock: 0.6 };
  if (room === 'kitchen')
    return {
      wind: flags.backDoor === 'ajar' ? 1.1 : 0.35,
      fire: 0.9,
      breath: presence(state) ? 0.6 : 0,
      presence: presence(state) ? 0.7 : 0,
    };
  return { wind: 0.4, fire: flags.hester === 'below' ? 0 : 0.6 };
}

/** The room gets quieter as it goes, and the sea gets nearer. The clock goes on. */
function shoreLoops({ flags, view }: State): Record<string, number> {
  if (view === 'leaves') return { wind: 0.12 };
  if (roomOf(view) === 'shore') {
    const held = flags.pin === 'hand' && flags.novel !== 'finished';
    return { sea: held ? 0 : view === 'sea' ? 1 : 0.6, clock: view === 'sea' ? 0.35 : 0.12 };
  }
  if (flags.mist !== 'rising') return { wind: 0.4, rain: 0.25, fire: 0.8, clock: 0.6 };
  const level = mistIn({ flags } as State)?.level ?? 0;
  return {
    wind: 0.6 * (1 - level),
    fire: flags.hearthGone ? 0 : 0.8,
    clock: 0.6,
    sea: 0.12 + 0.6 * level ** 2,
  };
}

/** A clock with a note, and behind it everything that has ever made a noise, all at once. Then hardly any air to carry a sound. */
function runLoops({ flags, view }: State): Record<string, number> {
  if (flags.run === 'held') return { 'last-wind': 0.9 };
  if (flags.years === 0) return { wind: 0.4, fire: 0.8, clock: 0.3, buzz: 0.25 };
  const near = view === 'runclock' ? 1 : view === 'run' ? 0.42 : 0.06;
  return {
    world: Math.min(0.3 + 0.07 * flags.years, 0.9) * (view === 'runkitchen' ? 0.8 : 1),
    buzz: near * (flags.years >= BREAKS ? 1.35 : 1),
  };
}

/** The stone hums. Her fire can be heard, and no clock. What laughs is not in it, and comes only when he has done something. */
function otherLoops({ flags, view }: State): Record<string, number> {
  if (view === 'dawn') return { morning: 1, clock: 0.6 };
  if (view === 'gfront') return { plain: 1, stone: 0.35 };
  const presence = 0.12 * flags.nearer;
  if (view === 'ghers') return { stone: 0.7, fire: below(flags) ? 0 : 0.7, presence };
  if (view === 'gguest') return { stone: 0.7, plain: 0.5, presence };
  if (view === 'gkitchen') return { stone: 0.8, fire: below(flags) ? 0.35 : 0, presence: 1.6 * presence };
  return { stone: 1, presence };
}

/** A frost, and no wind at all. So the clock can be heard, and by day the fire in the kitchen. */
function stepsLoops(state: State): Record<string, number> {
  const { flags, view } = state;
  if (view === 'daykitchen') return { fire: 1.1, wind: 0.15 };
  if (view === 'wool') return { fire: 0.6, wind: 0.15 };
  if (view === 'grey') return { clock: 0.6, wind: 0.2 };
  if (view === 'backdoor') return { wind: 0.3, presence: 0.8 };
  const near = presence(state) ? 0.6 : 0;
  return { fire: 0.7, wind: 0.2, clock: flags.steps === 'bound' ? 0.9 : 0.6, presence: near };
}

/** The quietest night of all. Her needles are in it if she has stayed, and on the last page whatever stands at the old door. */
function lastLoops(state: State): Record<string, number> {
  const { flags, variant, view } = state;
  // The reader sits out there with the book, and has done so all the time.
  if (flags.last === 'end') return { spur: 0.6 };
  if (roomOf(view) === 'kitchen')
    return variant === 'before' ? { summer: 0.7, fire: 0.5 } : { fire: 0.7, wind: 0.15 };
  if (variant === 'before') return { summer: 1, 'clock-far': 0.5 * (view === 'clock' ? 1.5 : 1) };
  if (variant === 'later') return { clock: 0.9 * (view === 'clock' ? 1.5 : 1) };
  const away = view === 'lock';
  return {
    fire: away ? 0.15 : 0.7,
    wind: 0.12,
    clock: away ? 0.2 : view === 'page' ? 0.4 : 0.6,
    needles: flags.herPlace === 'fire' && !away && flags.lastPage < 4 ? 1 : 0,
    presence: presence(state) ? 0.9 : 0,
  };
}

/** Out of doors there is water, and later rain. Inside there is hardly anything, until all of it comes at once. */
function ravineLoops(state: State): Record<string, number> {
  const { flags, view } = state;
  const river = flags.river === 'in';
  if (view === 'edge' || view === 'mouth')
    return river
      ? { rain: 1, 'water-far': 0, 'river-in': view === 'mouth' ? 0.9 : 0.35 }
      : { rain: 0, 'water-far': view === 'mouth' ? 0.6 : 1, wind: 0.3, hill: view === 'mouth' ? 0.3 : 0 };
  if (river) return { hill: 0.3, 'river-in': 1 };
  return {
    hill: flags.feet === 'near' ? 0.3 : view === 'passage' ? 0.7 : 1,
    drip: flags.lights >= 1 ? 0.35 : 0,
    presence: presence(state) ? 0.8 : 0,
    'river-in': flags.river === 'comes' ? 0.12 : 0,
  };
}

/** One drip, always on the same count, and nothing else. A hundred years on somebody breathes until the ring is cut. */
function cellarLoops(state: State): Record<string, number> {
  const near = state.view === 'trap' ? 1 : 0.45;
  return {
    drip: state.view === 'cellar' ? 1 : 0.7,
    breath: leaning(state) ? near * (sealed(state.flags) ? 0 : 0.8) : 0,
    presence: presence(state) ? 0.9 : 0,
  };
}
