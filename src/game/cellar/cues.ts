import { type C, heard, sink, tremble } from '../cues';
import type { Mood } from '../mood';
import type { SoundName } from '../sounds';

/** What is heard and seen in the third chapter. */
export function cellarCues(mood: Mood): Record<string, C> {
  /** It knocks under the floor, and he counts. */
  const below =
    (sound: SoundName, times: string, wait: number): C =>
    async (stage) => {
      stage.sound.play(sound);
      stage.describe(`Something knocks, far below. ${times}`);
      tremble(stage, 1.5, 700);
      await stage.wait(wait);
    };

  return {
    'knock-far': heard('knock-far', 'Three knocks, a long way down', { wait: 3600 }),
    'knock-below': below('knock-once', 'Once', 1700),
    'knock-four': below('knock-four', 'Four times', 3000),
    'knock-five': below('knock-five', 'Five times', 3600),
    'knock-six': below('knock-six', 'Six times', 4200),
    'knock-unsure': below('knock-unsure', 'Three times, and not evenly', 3400),
    'cellar-unlocks': async (stage) => {
      stage.sound.play('cellar-unlocks', { pan: -0.4 });
      stage.describe('An old lock turns, and a heavy door opens');
      await stage.wait(1600);
      await stage.picture.darken(1, 900);
      stage.sound.play('cellar-steps');
      stage.describe('Steps go down over stone');
      await stage.wait(2400);
    },
    'cellar-steps': async (stage) => {
      stage.sound.play('cellar-steps', { gain: 0.8 });
      stage.describe('Steps go down over stone');
      await stage.picture.darken(1, 500);
      await stage.wait(700);
    },
    hush: async (stage) => {
      stage.sound.hush(0.25, 0.8);
      await stage.wait(1300);
      stage.sound.hush(1, 5);
    },
    stub: heard('stub', 'Iron rings, and somebody falls', { wait: 900, shake: 9 }),
    'lid-opens': async (stage) => {
      stage.sound.hush(0, 1.2);
      stage.sound.play('lid-opens');
      stage.describe('Heavy wood comes up without a creak');
      await Promise.all([stage.repaint({ lid: 'open' }, 1500), sink(stage, mood, 0.5, 1500)]);
      mood.hold(0.5);
      await stage.wait(900);
    },
    /** The flame goes first, and then there is something to hear. It stays down until the lid has fallen. */
    titter: async (stage) => {
      const { soft } = stage.settings;
      await sink(stage, mood, 0.24, 1700);
      mood.hold(0.24);
      await stage.wait(1100);
      stage.sound.play('titter', { gain: soft ? 0.4 : 1 });
      stage.describe(
        soft
          ? 'Far down, something titters, and then chuckles'
          : 'Something titters. It turns into a chuckle',
      );
      await stage.wait(4600);
    },
    'lid-falls': async (stage) => {
      const { soft } = stage.settings;
      stage.sound.play(soft ? 'lid-falls-soft' : 'lid-falls');
      stage.describe(soft ? 'The lid comes down, with a long low sound' : 'The lid falls shut');
      if (!soft) tremble(stage, 14, 700);
      await stage.repaint({ lid: 'bare' }, soft ? 900 : 60);
      stage.sound.hush(1, 6);
      await stage.wait(soft ? 1800 : 2600);
    },
    'carry-stones': async (stage) => {
      stage.sound.play('carry-stone');
      stage.describe('Stone grates over stone, and slow steps');
      await stage.wait(1900);
      stage.sound.play('carry-stone', { gain: 0.85, pan: -0.2 });
      await stage.wait(1500);
    },
    'carry-stone': heard('carry-stone', 'Stone grates over stone, and slow steps', { wait: 1700 }),
    'stone-down': heard('stone-down', 'Stone is set down on wood', { wait: 1100, shake: 2 }),
    'knock-lid': heard('knock-lid', 'Two knocks on thick wood', { wait: 1300 }),
    'knock-back': async (stage) => {
      stage.sound.hush(0, 0.4);
      await stage.wait(700);
      stage.sound.play('knock-back');
      stage.describe('Two knocks, from the other side');
      await stage.wait(1800);
    },
    'knock-third': async (stage) => {
      const { soft } = stage.settings;
      await sink(stage, mood, 0.35, 1500);
      mood.hold(0.35);
      await stage.wait(1500);
      stage.sound.play('knock-once', { gain: soft ? 0.5 : 1.2 });
      stage.describe('One more knock');
      if (!soft) tremble(stage, 6, 500);
      await stage.wait(1500);
      mood.hold(1);
      stage.sound.hush(1, 6);
    },
    'says-yes': async (stage) => {
      stage.sound.play('says-yes', { gain: stage.settings.soft ? 0.5 : 1 });
      stage.describe('A dry whisper, under the wood');
      await stage.wait(1500);
    },
    'lid-lifts': async (stage) => {
      stage.sound.play('lid-lifts');
      stage.describe('Wood and stone lift, and settle');
      mood.drop(0.7);
      tremble(stage, 3, 1200);
      await stage.wait(1900);
    },
    'take-chisel': heard('take-chisel', 'Steel knocks against wood', { wait: 700 }),
    'chisel-tries': heard('chisel-tries', 'A few strokes of a chisel', { wait: 1700 }),
    'mallet-lifts': async (stage) => {
      stage.sound.hush(0, 0.8);
      await stage.wait(1300);
      stage.sound.play('knock-back', { gain: stage.settings.soft ? 0.5 : 1 });
      stage.describe('Two knocks, from below');
      await stage.wait(1500);
    },
    'it-waits': async (stage) => {
      stage.describe('Silence');
      await stage.wait(2600);
    },
    chisel: async (stage) => {
      stage.sound.play('chisel');
      stage.describe('Steel on stone, over and over');
      await stage.wait(4200);
      stage.sound.hush(1, 4);
    },
    'goes-down': heard('goes-down', 'Something heavy goes away below, for a long time', {
      wait: 4600,
      shake: 2,
    }),
    heel: heard('heel', 'A heel strikes the floor, twice', { wait: 1300 }),
    /** Everything is ready for an answer. That is all there is to it. */
    'nothing-answers': async (stage) => {
      stage.sound.hush(0.08, 0.8);
      stage.describe('Silence');
      await stage.wait(3400);
      stage.sound.play('log-settles', { pan: 0.05 });
      stage.describe('A log settles in the fire');
      await stage.wait(1500);
      stage.sound.hush(1, 5);
    },
    'basin-emptied': async (stage) => {
      await stage.picture.darken(1, 900);
      stage.sound.play('water-poured');
      stage.describe('Water is poured into a kettle');
      await stage.wait(2600);
      stage.picture.darken(0, 1400);
    },
  };
}
