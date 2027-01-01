import { type C, heard, sink, tremble } from '../cues';
import type { Mood } from '../mood';

/** What is heard and seen in the fourth chapter. */
export function windCues(mood: Mood): Record<string, C> {
  /** It waits between the blows, and the waiting is the worst of it. */
  const pushes: C = async (stage) => {
    stage.sound.play('pushes', { pan: 0.4, gain: stage.settings.soft ? 0.6 : 1 });
    stage.describe('Something pushes at the garden door. A low sound, and it pushes again');
    for (let i = 0; i < 3 && !stage.skipped; i++) {
      tremble(stage, 3 + i * 2, 500);
      await stage.wait(1500);
    }
  };

  return {
    'dog-walks': heard('dog-walks', 'Claws go over the flags, and down, and come back', { wait: 2600 }),
    crank: heard('crank', 'A crank turns, and a wire runs in the wall', { wait: 700 }),
    'bell-once': heard('bell-once', 'A small bell rings, once', { wait: 1900, pan: 0.5 }),
    'bell-far': heard('bell-far', 'A bell rings, far below', { wait: 1700 }),
    'bell-hangs': heard('bell-hangs', 'A small clear sound of brass', { wait: 1100, pan: 0.5 }),
    'wire-snaps': heard('wire-snaps', 'A wire snaps', { wait: 500, pan: 0.5 }),
    'take-rose': heard('take-rose', 'Wet sacking, and a thorn tears cloth', { wait: 800 }),
    'take-bell': heard('bell-hangs', 'A bell speaks, and is stopped with a hand', { wait: 500, gain: 0.5 }),
    'sack-falls': heard('sack-falls', 'Something soft falls a long way, into earth', { wait: 1500 }),
    chalk: heard('chalk', 'Chalk on stone', { wait: 2400 }),
    'stone-grates': heard('stone-grates', 'Stone moves on lead', { wait: 900, shake: 2 }),
    'pipe-grates': heard('pipe-grates', 'Iron grates in stone, and leaves shake', { wait: 1100 }),
    'chair-carried': async (stage) => {
      await stage.picture.darken(1, 500);
      stage.sound.play('chair-carried', { pan: 0.3 });
      stage.describe('A chair is set down against a door');
      await stage.wait(1900);
      stage.picture.darken(0, 900);
    },
    /** All the evening there has been wind. Now there is none, and the flames stop moving. */
    'wind-drops': async (stage) => {
      stage.sound.play('wind-drops');
      stage.sound.hush(0, 1.6);
      stage.describe('The wind drops. There is no sound at all');
      await stage.wait(1700);
      await sink(stage, mood, 0.3, 2200);
      mood.hold(0.3);
      await stage.wait(1100);
    },
    pushes,
    'door-gives': async (stage) => {
      const { soft } = stage.settings;
      stage.sound.play('door-gives', { pan: 0.4, gain: soft ? 0.5 : 1 });
      stage.describe('Old wood folds, high up');
      if (!soft) tremble(stage, 11, 700);
      await stage.wait(1500);
    },
    'stone-drops': async (stage) => {
      await stage.picture.darken(0.85, 700);
      stage.sound.play('stone-falls-far');
      stage.describe('Stone slides, and then nothing, and then it lands');
      await stage.wait(3000);
    },
    'stone-falls-far': async (stage) => {
      const { soft } = stage.settings;
      stage.sound.play('stone-falls-far', { gain: soft ? 0.6 : 1 });
      stage.describe('Stone slides, and then nothing, and then it lands');
      stage.repaint({ coping: 'gap' }, 300);
      await stage.wait(1700);
      if (!soft) tremble(stage, 8, 600);
      await stage.wait(1600);
    },
    'glass-breaks': async (stage) => {
      const { soft } = stage.settings;
      stage.sound.play('glass-breaks', { gain: soft ? 0.4 : 1 });
      stage.describe('Glass breaks, in the room below');
      await stage.wait(1500);
    },
    'leaves-move': async (stage) => {
      stage.sound.play('leaves-move');
      stage.describe('Leaves move, a little nearer each time');
      await stage.wait(2200);
    },
    'pipe-falls': async (stage) => {
      const { soft } = stage.settings;
      stage.sound.play('pipe-falls', { gain: soft ? 0.5 : 1 });
      stage.describe('Irons shriek out of the wall, branches tear, and it all goes down');
      if (!soft) tremble(stage, 7, 1500);
      await stage.repaint({ window: 'torn' }, soft ? 1400 : 500);
      await stage.wait(3200);
    },
    /** The dialogue box has the words. The voice has only their tune. */
    'own-voice': async (stage) => {
      const { soft } = stage.settings;
      stage.sound.hush(soft ? 0.3 : 0, 0.5);
      await stage.wait(soft ? 700 : 1900);
      stage.sound.play('own-voice', { gain: soft ? 0.5 : 1, pan: -0.2 });
      stage.describe('An old man calls out, in the yard');
      await stage.wait(1900);
    },
    'own-voice-far': heard('own-voice', 'An old man calls out, in the yard', {
      wait: 1500,
      gain: 0.5,
      pan: -0.2,
    }),
    'one-bolt-more': heard('one-bolt-more', 'Below, a bolt is drawn. Then another', { wait: 2600 }),
    'bell-three': async (stage) => {
      stage.sound.hush(0, 0.3);
      stage.sound.play('bell-three');
      stage.describe('Far below a bell rings, three times');
      await stage.wait(5200);
    },
    'two-heels': async (stage) => {
      stage.sound.play('two-heels');
      stage.describe('A heel comes down on stone, twice');
      await stage.wait(1600);
      mood.hold(1);
      stage.sound.hush(1, 5);
      await stage.wait(1200);
    },
  };
}
