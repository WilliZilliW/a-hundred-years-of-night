import type { SoundFile } from '../engine/view/sound-desk';
import { leaning } from './cellar/below';
import { sealed } from './cellar/state';
import { presence, roomOf, type State } from './state';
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
  if (roomOf(view) === 'cellar') return cellarLoops(state);
  if (roomOf(view) === 'upstairs') return upstairsLoops(state);
  if (roomOf(view) === 'kitchen') return kitchenLoops(state);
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

/** One drip, always on the same count, and nothing else. A hundred years on somebody breathes until the ring is cut. */
function cellarLoops(state: State): Record<string, number> {
  const near = state.view === 'trap' ? 1 : 0.45;
  return {
    drip: state.view === 'cellar' ? 1 : 0.7,
    breath: leaning(state) ? near * (sealed(state.flags) ? 0 : 0.8) : 0,
    presence: presence(state) ? 0.9 : 0,
  };
}
