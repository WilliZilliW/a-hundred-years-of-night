import { type C, heard, sink } from '../cues';
import type { Mood } from '../mood';

/** What is heard and seen in the seventh chapter. Nothing in it is loud. */
export function shoreCues(mood: Mood): Record<string, C> {
  /** She is never seen speaking. The sea holds back while she does. */
  const she =
    (text: string, name: 'she-speaks' | 'she-laughs' = 'she-speaks'): C =>
    async (stage) => {
      stage.sound.hush(0.35, 0.6);
      stage.sound.play(name);
      stage.describe(text);
      await stage.wait(1500);
      stage.sound.hush(1, 2.5);
    };

  return {
    'sea-heard': async (stage) => {
      stage.sound.play('sea-turns', { pan: 0.4 });
      stage.describe('Behind the wall, water draws back over sand, and comes again');
      await stage.wait(3600);
    },
    /** A thing goes. The state has already told the picture, and the mist takes its time over it. */
    goes: heard('mist-gives', 'A breath of air, and something that is no longer there', { wait: 2600 }),
    'sea-nearer': heard('sea-turns', 'The sea, nearer than before', { wait: 1800, pan: 0.3 }),
    'two-lights': async (stage) => {
      stage.sound.hush(0.2, 0.8);
      stage.sound.play('held-breath');
      stage.describe('Somebody holds his breath');
      await stage.wait(2200);
      stage.sound.hush(1, 3);
    },
    'candles-pale': async (stage) => {
      stage.sound.play('mist-gives');
      stage.describe('The candles get paler, and make no sound about it');
      await sink(stage, mood, 0.5, 1400);
      await stage.wait(1400);
    },
    'two-left': async (stage) => {
      stage.sound.hush(0, 0.5);
      stage.describe('Silence');
      await stage.wait(1700);
    },
    'lights-go': async (stage) => {
      await stage.wait(900);
      stage.sound.hush(1, 2);
    },
    'take-novel': heard('paper', 'Cloth and paper', { wait: 500 }),
    well: heard('well', 'Somebody says one word behind the door', { wait: 1300, pan: 0.5 }),
    tail: heard('tail', 'A dog\u2019s tail strikes the floor, twice', { wait: 1400, pan: 0.4 }),
    'door-goes': async (stage) => {
      stage.sound.play('door-goes', { pan: 0.3 });
      stage.describe('Wood, and iron, and stone, and then wind from the sea');
      await stage.wait(2600);
      await stage.picture.darken(0.25, 900);
      await stage.wait(900);
      await stage.picture.darken(0, 1200);
    },
    'she-speaks': she('A voice, out on the water'),
    'she-laughs': she('Somebody laughs, out on the water, and somebody on the shore', 'she-laughs'),
    'wades-out': heard('wades', 'Nine steps in shallow water', { wait: 1900, gain: 0.5 }),
    'sits-down': heard('paper', 'Somebody sits down, and a book opens', { wait: 500 }),
    'pin-out': async (stage) => {
      stage.sound.play('pin-out');
      stage.sound.hush(0, 1.2);
      stage.describe('The sea stops');
      await stage.wait(2600);
    },
    'leafs-on': heard('page', 'Pages, a great many of them', { wait: 1400 }),
    'she-comes': async (stage) => {
      stage.sound.hush(1, 2);
      stage.sound.play('sea-turns');
      stage.describe('A wave comes in, and does not go back');
      await stage.wait(2200);
    },
    touch: heard('touch', 'Somebody takes hold of a sleeve', { wait: 1500 }),
    'strikes-five': heard('strikes-five', 'A clock strikes five', { wait: 6400, pan: -0.4 }),
    'mist-closes': async (stage) => {
      stage.sound.hush(0.1, 2);
      await stage.picture.darken(1, 1800);
      await stage.wait(900);
    },
    'years-of-rain': async (stage) => {
      await stage.picture.darken(1, 1400);
      stage.sound.play('years-of-rain');
      stage.describe('Rain, for a hundred years');
      await stage.wait(3800);
    },
    'leaf-laid-back': async (stage) => {
      stage.sound.play('page');
      stage.describe('A leaf is laid back where it belongs');
      await stage.picture.darken(1, 1300);
      await stage.wait(700);
    },
    strip: heard('paper-strip', 'A strip of dry paper', { wait: 250 }),
    'leaf-whole': heard('leaf-whole', 'Six strips of paper are pushed together', { wait: 1200 }),
    'writes-in': heard('pen', 'A pen scratches on old paper', { wait: 1500 }),
    'lets-be': heard('pen-down', 'A pen is laid down', { wait: 700 }),
  };
}
