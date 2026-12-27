import type { SoundFile } from '../../engine/view/sound-desk';
import { presence, type State } from './state';

const LOOPS = ['clock', 'clock-far', 'wind', 'fire', 'breath', 'presence', 'summer'] as const;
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
  const nearClock = view === 'clock' ? 1.5 : 1;
  if (variant === 'before') return { summer: 1, 'clock-far': 0.5 * nearClock };
  if (variant === 'later') return { clock: 0.9 * nearClock };
  const stopped = flags.bent && !flags.ran;
  const nearDoor = view === 'door' ? 1 : 0.35;
  return {
    wind: 0.8,
    fire: 0.8,
    clock: stopped ? 0 : 0.6 * nearClock,
    breath: flags.pressure >= 3 && flags.pressure < 5 ? nearDoor : 0,
    presence: presence(state) ? 0.5 + 0.5 * nearDoor : 0,
  };
}
