import { type C, heard, tremble } from '../cues';
import type { Mood } from '../mood';

/** What is heard and seen in the sixth chapter. */
export function householdCues(mood: Mood): Record<string, C> {
  /** A candle is put out, and she lights it again. */
  const out =
    (flame: 'a' | 'b', pan: number, text: string): C =>
    async (stage) => {
      stage.sound.play('puff', { pan });
      stage.describe(text);
      mood.put(flame, 0);
      await stage.wait(1500);
      stage.sound.play('match', { pan, gain: 0.7 });
      mood.put(flame, 1);
      await stage.wait(800);
    };

  return {
    'knocks-below': heard('knocks-below', 'Far below, wood knocks on wood. Then again', {
      wait: 2300,
      pan: 0.3,
    }),
    'bed-creaks': heard('bed-creaks', 'A bed creaks. Bare feet on boards', { wait: 1700 }),
    'blind-up': heard('blind-up', 'A blind runs up to the top, and the cord swings', { wait: 1100 }),
    'take-ewer': heard('ewer-lifted', 'China is lifted off marble. Water moves in it', {
      wait: 700,
      pan: 0.2,
    }),
    'fire-hisses': async (stage) => {
      stage.sound.play('fire-hisses', { pan: -0.6 });
      stage.describe('Water on hot coal. It hisses for a long time');
      mood.put('fire', 0);
      await stage.wait(3000);
    },
    'her-door-locks': heard('her-door-locks', 'A key is turned. Quick heels go down some stairs', {
      wait: 2600,
      pan: 0.5,
    }),
    'three-bolts-below': heard('three-bolts-below', 'Far below a door is shut, and three bolts are shot', {
      wait: 3400,
      pan: 0.3,
    }),
    'candle-near': async (stage) => {
      stage.sound.hush(0.4, 1.5);
      stage.describe('A match');
      stage.sound.play('match', { gain: 0.7 });
      await stage.wait(1500);
    },
    /** Nothing happens. It is only that nothing at all is heard, for as long as one can look somebody in the eye. */
    'it-looks': async (stage) => {
      stage.sound.hush(0, 0.8);
      stage.describe('Silence. Two people breathing, and not in time with each other');
      await stage.picture.darken(0.72, 2200);
      await stage.wait(1200);
    },
    /** From one of her nights to the next. */
    'her-page': async (stage) => {
      stage.sound.hush(0, 1);
      await stage.picture.darken(1, 1100);
      stage.sound.play('page');
      stage.describe('A page is turned, in a smaller book');
      await stage.wait(1700);
    },
    'argus-hoarse': heard('argus-hoarse', 'Downstairs a dog barks, and nothing comes of it but breath', {
      wait: 2400,
      pan: 0.3,
    }),
    'door-past-her': async (stage) => {
      stage.sound.play('door-past-her');
      stage.describe('A door is opened, slowly. Somebody goes on sleeping');
      await stage.picture.darken(1, 1100);
      await stage.wait(1300);
    },
    'stands-ajar': heard('stands-ajar', 'A door moves a finger\u2019s breadth on its hinges, and back', {
      wait: 2200,
      pan: 0.5,
    }),
    'door-on-bag': heard('door-on-bag', 'A heavy door strikes against leather', {
      wait: 1000,
      pan: 0.5,
      shake: 3,
    }),
    'bag-drags': heard('bag-drags', 'Something heavy is dragged over stone. A door falls to', {
      wait: 2300,
      pan: 0.5,
    }),
    'two-bolts': heard('bolts-home', 'Two bolts are shot home', { wait: 1700, pan: 0.5 }),
    'leans-on-it': async (stage) => {
      const { soft } = stage.settings;
      stage.sound.play('leans-on-it', { pan: 0.5, gain: soft ? 0.5 : 1 });
      stage.describe('Oak groans from top to bottom, slowly, as if something lay down against it');
      tremble(stage, 3, 3000);
      await stage.wait(3600);
    },
    'take-pot': heard('take-pot', 'Stoneware on stone', { wait: 500, pan: 0.4 }),
    'pen-far': heard('pen', 'A pen scratches on paper', { wait: 1700 }),
    'bolt-greased': heard('bolt-greased', 'A bolt slides home, without a sound, until it strikes', {
      wait: 1700,
      pan: 0.5,
      shake: 3,
    }),
    'her-steps-down': heard('her-steps-down', 'A chair falls over, upstairs. Heels come down', {
      wait: 3000,
      pan: -0.5,
    }),
    'bare-feet': heard('bare-feet', 'Bare feet go over a stone floor, and stop', { wait: 2200 }),
    'feels-bolts': heard('feels-bolts', 'A hand on iron, and then on iron, and then on iron', {
      wait: 2000,
      pan: 0.5,
    }),
    carrier: heard('carrier', 'A cart goes by, far off, and does not stop', { wait: 4200, pan: 0.4 }),
    'candle-out-left': out('a', -0.4, 'The left candle goes out. A match is struck'),
    'candle-out-right': out('b', 0.4, 'The right candle goes out. A match is struck'),
    'cup-turned': heard('cup-turned', 'China is turned over on china', { wait: 1400, pan: -0.3 }),
  };
}
