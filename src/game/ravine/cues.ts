import { type C, heard, tremble } from '../cues';
import type { Mood } from '../mood';

/** What is heard and seen in the fifth chapter. */
export function ravineCues(mood: Mood): Record<string, C> {
  /** A way that was wrong. The water takes him, and lets him stand up again where he was. */
  const washed =
    (name: 'washed-back' | 'wrong-hand', text: string): C =>
    async (stage) => {
      stage.sound.play(name, { gain: stage.settings.soft ? 0.6 : 1 });
      stage.describe(text);
      await stage.picture.darken(1, 500);
      await stage.wait(1300);
      await stage.picture.darken(0, 900);
    };

  return {
    'dog-pulls': heard('dog-pulls', 'Cloth is pulled tight. A dog whines through his nose', { wait: 1300 }),
    'dog-lets-go': async (stage) => {
      stage.sound.hush(0.3, 0.6);
      stage.describe('The whining stops');
      await stage.wait(1500);
      stage.sound.hush(1, 4);
    },
    'rope-tied': heard('rope-tied', 'Rope runs over bark, and is pulled tight', { wait: 1300 }),
    'take-rope': heard('rope-tied', 'A wet rope', { wait: 400, gain: 0.5 }),
    'climb-down': async (stage) => {
      stage.sound.play('climb');
      stage.describe('Boots scrape down a rock. Small stones fall into water');
      await stage.picture.darken(1, 900);
      await stage.wait(1500);
    },
    'climb-up': async (stage) => {
      stage.sound.play('climb');
      stage.describe('Boots scrape up a rock');
      await stage.picture.darken(1, 900);
      await stage.wait(1500);
    },
    'hill-breathes': async (stage) => {
      stage.sound.play('hill-breathes', { gain: stage.settings.soft ? 0.6 : 1 });
      stage.describe(
        'Something breathes in, and out. So does something behind it, and something behind that',
      );
      await stage.wait(3600);
    },
    match: heard('match', 'A match is struck', { wait: 900 }),
    'flame-stands': async (stage) => {
      mood.bow();
      stage.describe('It is quiet, except for breathing');
      await stage.wait(2200);
    },
    pebble: heard('pebble', 'A small stone jumps along a passage, further and further in', { wait: 2600 }),
    'feet-behind': async (stage) => {
      stage.sound.hush(0.2, 0.5);
      stage.sound.play('feet-behind', { gain: stage.settings.soft ? 0.6 : 1 });
      stage.describe('Soft feet, running, and nearer');
      await stage.wait(2300);
      await stage.picture.darken(1, 350);
    },
    'dog-leaps': async (stage) => {
      const { soft } = stage.settings;
      stage.sound.play('dog-barks', { gain: soft ? 0.4 : 0.9 });
      stage.describe('A dog barks, and a dozen dogs bark after him');
      await stage.picture.darken(1, soft ? 900 : 260);
      if (!soft) tremble(stage, 7, 500);
      await stage.wait(1500);
      stage.sound.hush(1, 4);
    },
    'throw-stone': heard('throw-stone', 'A stone leaves a hand', { wait: 900 }),
    /** The longest silence in the game. It can be clicked away like everything else. */
    'no-landing': async (stage) => {
      stage.sound.hush(0, 0.8);
      stage.describe('Nothing');
      await stage.wait(3400);
      stage.sound.hush(1, 6);
    },
    'candle-set': heard('candle-set', 'A match, and wax on stone', { wait: 1300 }),
    thread: heard('thread', 'Water, very thin, running over stone', { wait: 1500 }),
    'last-candle': heard('wax', 'Wax on stone', { wait: 900 }),
    'key-falls': heard('key-falls', 'A seam gives. A key strikes stone, once', { wait: 1500 }),
    'round-the-pit': async (stage) => {
      stage.sound.play('round-the-pit');
      stage.describe('Slow steps, and matches. Somewhere above, muffled, a clock strikes four');
      await stage.picture.darken(1, 1100);
      await stage.wait(6200);
    },
    'eyes-open': async (stage) => {
      stage.sound.hush(0.35, 2);
      stage.describe('It is quiet');
      await stage.wait(3000);
    },
    /** Each flame bows as it goes by, and stands up behind it. It is the same every time, and never in a hurry. */
    'goes-round': async (stage) => {
      mood.circle(true);
      stage.sound.play('goes-round', { gain: stage.settings.soft ? 0.6 : 1 });
      stage.describe('Something passes, without feet');
      await stage.wait(6500);
    },
    'goes-round-once': async (stage) => {
      stage.sound.play('goes-round', { gain: 0.5 });
      stage.describe('Something passes, without feet');
      await stage.wait(1800);
    },
    howl: async (stage) => {
      const { soft } = stage.settings;
      stage.sound.play('howl', { gain: soft ? 0.5 : 1 });
      stage.describe('A dog howls. From far below something answers, and it is not quite a howl');
      await stage.wait(4600);
    },
    'roar-far': heard('roar-far', 'A hum, a long way off, that does not stop', { wait: 1900 }),
    roar: async (stage) => {
      stage.sound.play('roar', { gain: stage.settings.soft ? 0.5 : 1 });
      stage.describe('A roar, coming nearer');
      tremble(stage, 4, 1900);
      await stage.wait(1900);
    },
    wave: async (stage) => {
      const { soft } = stage.settings;
      stage.sound.play('wave', { gain: soft ? 0.5 : 1 });
      stage.describe('Water breaks through, and falls, and is not heard to land');
      if (!soft) tremble(stage, 9, 1200);
      await stage.repaint({ water: 'high' }, soft ? 1300 : 500);
      await stage.wait(1500);
    },
    'into-water': async (stage) => {
      stage.sound.play('into-water');
      stage.describe('Somebody wades into fast water');
      await stage.picture.darken(1, 900);
      await stage.wait(1300);
    },
    'barks-right': heard('barks-right', 'One bark, on the right. Then one on the left. Then a great many', {
      wait: 2600,
    }),
    'barks-far': heard('barks-far', 'One bark, far ahead. Then a great many, all round', { wait: 2600 }),
    'hester-calls': heard('hester-calls', 'A woman\u2019s voice, close by, on the left. It has no echo', {
      wait: 1600,
      pan: -0.7,
    }),
    'hester-near': heard('hester-calls', 'A woman\u2019s voice, close by, on the right. It has no echo', {
      wait: 1600,
      pan: 0.7,
    }),
    'sleeve-pulls': heard('sleeve-pulls', 'Cloth is pulled tight', { wait: 1100, pan: -0.4 }),
    wades: heard('wades', 'Somebody wades against fast water', { wait: 1700 }),
    'falls-in': async (stage) => {
      const { soft } = stage.settings;
      stage.sound.play('falls-in', { gain: soft ? 0.6 : 1 });
      stage.describe('A splash, and then everything is heard from under water');
      await stage.picture.darken(1, 250);
      await stage.wait(3200);
      await stage.picture.darken(0, 1500);
    },
    'washed-back': washed('washed-back', 'Water takes hold, and lets go'),
    'wrong-hand': washed('wrong-hand', 'Something wet closes. Then teeth in cloth, and a growl'),
    daylight: async (stage) => {
      stage.sound.play('wades');
      stage.describe('The water gets lighter to hear');
      await stage.picture.darken(1, 900);
      await stage.wait(900);
    },
    haul: heard('haul', 'A rope creaks round a tree. Claws on wet rock', { wait: 1700 }),
    'haul-slips': heard('haul-slips', 'A rope runs, and is stopped', { wait: 1300 }),
    nose: heard('nose', 'A great deal of wet dog', { wait: 1900 }),
  };
}
