import type { Cue, Stage } from '../engine/play';
import { cellarCues } from './cellar/cues';
import { householdCues } from './household/cues';
import { kitchenCues } from './kitchen/cues';
import { lastCues } from './last/cues';
import type { Mood } from './mood';
import { otherCues } from './other/cues';
import { ravineCues } from './ravine/cues';
import { runCues } from './run/cues';
import { shoreCues } from './shore/cues';
import type { SoundName } from './sounds';
import type { HouseFlags } from './state';
import { stepsCues } from './steps/cues';
import { windCues } from './upstairs/cues';

type S = Stage<HouseFlags>;
export type C = Cue<HouseFlags>;

interface Options {
  /** How long the game waits before going on, in milliseconds. */
  wait?: number;
  pan?: number;
  gain?: number;
  shake?: number;
}

/** A sound, its description, and perhaps a small shake. */
export const heard =
  (name: SoundName, text: string, { wait = 500, pan = 0, gain = 1, shake = 0 }: Options = {}): C =>
  async (stage) => {
    stage.sound.play(name, { pan, gain });
    stage.describe(text);
    if (shake > 0) tremble(stage, shake, 450);
    await stage.wait(wait);
  };

export async function tremble(stage: S, strength: number, ms: number): Promise<void> {
  if (stage.settings.stillCamera || stage.settings.soft) return;
  await stage.picture.tween(ms, (t) => {
    const fade = (1 - t) ** 2 * strength;
    stage.picture.shake = [Math.sin(t * 38) * fade, Math.cos(t * 31) * fade];
  });
}

/** The candles are the only thing that tells the truth, so their light moves first. */
export async function sink(stage: S, mood: Mood, to: number, ms: number): Promise<void> {
  const { candles, fire } = mood;
  await stage.picture.tween(ms, (t) => mood.drop(candles + (to - candles) * t, fire + (0.7 - fire) * t));
}

export function createCues(mood: Mood): Record<string, C> {
  /** A change of time after the first one. About a second, and a click shortens it. */
  const change =
    (name: SoundName, text: string): C =>
    async (stage) => {
      stage.sound.play(name);
      stage.describe(text);
      await stage.picture.darken(0.9, 500);
      await stage.wait(550);
    };

  return {
    ...kitchenCues(mood),
    ...cellarCues(mood),
    ...windCues(mood),
    ...ravineCues(mood),
    ...householdCues(mood),
    ...shoreCues(mood),
    ...runCues(mood),
    ...otherCues(mood),
    ...stepsCues(mood),
    ...lastCues(mood),
    latch: heard('latch', 'The latch of the garden door lifts, and drops', { wait: 1100, pan: 0.5 }),
    bend: async (stage) => {
      stage.sound.hush(0.25, 1.5);
      stage.sound.play('bend');
      stage.describe('Every sound in the room sinks');
      await Promise.all([sink(stage, mood, 0.3, 1600), stage.repaint({ door: 'shut1' }, 1600)]);
      await stage.wait(700);
    },
    'clock-stops': async (stage) => {
      stage.sound.play('clock-stops', { pan: -0.4 });
      stage.describe('The ticking stops');
      await stage.wait(1500);
      stage.sound.hush(1, 2);
    },
    'clock-runs': async (stage) => {
      stage.sound.play('clock-runs', { pan: -0.2 });
      stage.sound.hush(0, 3);
      stage.describe('The clock ticks faster and faster, until it is one long sound');
      // Day and night go by in slow waves, far below three changes in a second.
      const waves = stage.settings.soft ? 1 : 4;
      const half = stage.settings.soft ? 1800 : 520;
      for (let i = 0; i < waves && !stage.skipped; i++) {
        await stage.repaint({ sky: 'day' }, half);
        mood.drop(0.8 - i * 0.25, 0.7 - i * 0.2);
        await stage.repaint({ sky: 'night' }, half);
      }
      await stage.picture.darken(1, stage.skipped ? 200 : 900);
      await stage.wait(900);
    },
    /** The first sight of the empty house. Silence, then his own heart, and he nearly faints. */
    reel: async (stage) => {
      stage.sound.play('heart');
      stage.describe('A heart beats, hard and fast. There is no other sound');
      if (!stage.settings.stillCamera)
        stage.picture.tween(6000, (t) => {
          const sway = Math.sin(Math.PI * t);
          stage.picture.shake = [Math.sin(t * 10) * 9 * sway, Math.cos(t * 7) * 5 * sway];
        });
      await stage.wait(900);
      await stage.picture.darken(stage.skipped ? 0 : 0.55, 1000);
      await stage.picture.darken(0, 1500);
      stage.sound.hush(1, 7);
    },
    /** The moment he understands. The room goes quiet and dark round him, slowly. */
    'sinks-in': async (stage) => {
      stage.sound.hush(0, 1);
      stage.describe('Every sound goes far away');
      await stage.picture.darken(0.6, 1400);
      await stage.wait(900);
      await stage.picture.darken(0, 1800);
      stage.sound.hush(1, 8);
    },
    'no-answer': async (stage) => {
      stage.sound.hush(0, 0.4);
      stage.describe('No answer');
      await stage.wait(2400);
      stage.sound.hush(1, 3);
    },
    'stone-falls': heard('stone-falls', 'A stone drops on the floor', { wait: 1300, pan: 0.6, shake: 8 }),
    rust: heard('rust', 'Rust, trickling', { wait: 700 }),
    'clock-to-before': change('clock-back', 'The clock whirrs backwards'),
    'clock-to-now': change('clock-forward', 'The clock whirrs'),
    'clock-to-later': change('clock-forward', 'The clock whirrs forwards'),
    creak: heard('creak', 'Wood creaks, and gives', { wait: 1500, pan: 0.5, shake: 3 }),
    'door-leans': heard('door-leans', 'Wood creaks', { wait: 500, gain: 0.7 }),
    'chair-slides': heard('chair', 'Chair legs scrape over stone, there and back', { wait: 1500, pan: 0.4 }),
    blind: heard('blind', 'The blind runs down', { wait: 700 }),
    'wall-groans': heard('wall-groans', 'The wall groans. Dust falls', { wait: 1500, shake: 3 }),
    'lift-stone': heard('stone-scrape', 'Stone scrapes on stone', { gain: 0.7 }),
    'set-stone': heard('set-stone', 'Stone settles into wet mortar', { wait: 1100 }),
    'pull-stone': heard('stone-scrape', 'Stone scrapes on stone', { wait: 800 }),
    'take-key': heard('paper', 'Paper rustles', { wait: 700 }),
    locked: heard('locked', 'A lock that does not turn', { wait: 400 }),
    unlock: heard('unlock', 'A lock turns, and a door swings open', { wait: 1300 }),
    'take-planks': async (stage) => {
      stage.sound.play('take-planks');
      stage.describe('Wood knocks on wood');
      await sink(stage, mood, 0.3, 1300);
    },
    'props-skid': heard('skid', 'Iron skids over stone, and wood falls', { wait: 1100 }),
    boards: heard('boards', 'Three boards knock into place', { wait: 2000 }),
    prop: heard('prop', 'Iron bites on stone', { wait: 1000, shake: 2 }),
    'bolts-drawn': heard('bolts-drawn', 'Three bolts are drawn, one after another', { wait: 2300 }),
    blackout: async (stage) => {
      stage.sound.play('blackout');
      stage.sound.hush(0, 0.1);
      stage.describe('Silence');
      await stage.picture.darken(1, stage.settings.soft ? 900 : 60);
      await stage.wait(1800);
    },
    wake: async (stage) => {
      stage.sound.hush(1, 3);
      await stage.picture.darken(0, 1800);
    },
    steps: heard('steps', 'Steps come along the passage, and stop. A handle turns', {
      wait: 5000,
      pan: -0.6,
    }),
    'steps-away': heard('steps-away', 'Steps go away up the stairs', { wait: 1500, pan: -0.6 }),
    'inner-door-opens': heard('inner-door', 'The old door opens', { wait: 1500, pan: -0.5 }),
    scare: async (stage) => (stage.settings.soft ? scareSoftly(stage, mood) : scare(stage, mood)),
    'long-push': async (stage) => {
      stage.sound.play('long-push', { pan: 0.1 });
      stage.describe('The door groans, for a long time');
      if (!stage.settings.stillCamera)
        stage.picture.tween(5000, (t) => {
          const push = Math.sin(Math.PI * t) * 2.2;
          stage.picture.shake = [Math.sin(t * 190) * push, Math.cos(t * 157) * push * 0.6];
        });
      await stage.wait(5200);
    },
    leaves: async (stage) => {
      stage.sound.play('leaves', { pan: 0.3 });
      stage.describe('Heavy steps go away over the grass');
      stage.sound.hush(1, 4);
      await stage.wait(3600);
    },
    write: async (stage) => {
      stage.sound.play('pen');
      stage.describe('A pen scratches on paper');
      await stage.wait(2300);
    },
  };
}

/** The two lights in the window go out, twice. Then one blow, and it is over in a third of a second. */
async function scare(stage: S, mood: Mood): Promise<void> {
  stage.sound.hush(0.15, 0.6);
  await stage.wait(900);
  await stage.repaint({ sideWindow: 'dark' }, 60);
  await stage.wait(130);
  await stage.repaint({ sideWindow: 'lights' }, 60);
  await stage.wait(1100);
  await stage.repaint({ sideWindow: 'dark' }, 60);
  await stage.wait(700);
  stage.sound.play('scare', { pan: 0.35 });
  stage.describe('A hand strikes the bars. Glass breaks');
  mood.drop(0.22, 0.4);
  stage.repaint({ sideWindow: 'face' }, 0);
  tremble(stage, 16, 520);
  await pause(330);
  await stage.repaint({ sideWindow: 'broken' }, 90);
  await stage.wait(1500);
}

/** The same thing without the blow: the lights come closer, and there is a face round them. */
async function scareSoftly(stage: S, mood: Mood): Promise<void> {
  stage.sound.hush(0.3, 2);
  stage.sound.play('scare-soft', { pan: 0.35 });
  stage.describe('A low sound. Something comes close to the window');
  await stage.repaint({ sideWindow: 'near' }, 1500);
  mood.drop(0.25, 0.5);
  await stage.repaint({ sideWindow: 'face' }, 1700);
  await stage.wait(600);
  stage.describe('A pane cracks, and falls');
  await stage.repaint({ sideWindow: 'broken' }, 1200);
  await stage.wait(500);
}

/** A wait that can not be skipped, so that a hurried click does not eat the moment. */
const pause = (ms: number) => new Promise((done) => window.setTimeout(done, ms));
