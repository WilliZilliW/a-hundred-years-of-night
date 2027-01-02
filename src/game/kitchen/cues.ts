import type { Stage } from '../../engine/play';
import { type C, heard, sink } from '../cues';
import type { Mood } from '../mood';
import type { HouseFlags } from '../state';

/** What the next page says at the top, by the chapter that ends. */
const NEXT_PAGE: Record<number, string> = {
  1: 'The ninth of November',
  2: 'The tenth of November',
  3: 'The eleventh of November',
  4: 'The nineteenth of November',
  5: 'Hester\u2019s household book',
  6: 'The eleventh of December',
  7: 'The sixteenth of December',
  8: 'No date',
  9: 'The twentieth of December',
  10: 'The twenty-first of December',
};

/** The top of a page, alone in the dark for a moment. */
export async function chapterCard(stage: Stage<HouseFlags>, title: string): Promise<void> {
  const card = document.createElement('p');
  card.className = 'chapter-card';
  card.textContent = title;
  stage.root.append(card);
  const fade = (from: number, to: number) =>
    card.animate([{ opacity: from }, { opacity: to }], { duration: 900, fill: 'forwards' }).finished;
  await fade(0, 1);
  await stage.wait(1900);
  await fade(1, 0);
  card.remove();
}

/** What is heard and seen in the second chapter. */
export function kitchenCues(mood: Mood): Record<string, C> {
  return {
    /** One page of the diary ends in the dark, and the next one begins there. */
    'page-turns': async (stage) => {
      stage.sound.play('page');
      stage.describe('A page is turned');
      stage.sound.hush(0, 1);
      await stage.picture.darken(1, 900);
      await chapterCard(stage, NEXT_PAGE[stage.state.flags.chapter] ?? '');
    },
    'page-opens': async (stage) => {
      stage.sound.hush(1, 3);
      await stage.picture.darken(0, 1600);
    },
    'steps-down': heard('steps-below', 'Light steps go past the door, and down', { wait: 4200, pan: -0.6 }),
    'bolts-below': heard('bolts-below', 'Below, a bolt is drawn. Then another', { wait: 3000, pan: -0.3 }),
    'buttery-closes': heard('door-soft', 'A door is shut, softly', { wait: 1700, pan: -0.4 }),
    breathing: heard('their-breath', 'Breathing', { wait: 2600, pan: 0.6, gain: 0.4 }),
    'breath-stops': async (stage) => {
      stage.describe('The breathing stops');
      await stage.wait(1200);
    },
    'bar-turns': heard('bar-turns', 'Iron grinds round in stone', { wait: 2600, pan: -0.4 }),
    'bolts-home': heard('bolts-home', 'Two bolts are shot home', { wait: 1500, shake: 2 }),
    knock: heard('knock', 'Knuckles on wood', { wait: 900 }),
    'buttery-opens': async (stage) => {
      stage.sound.play('bolt-back');
      stage.describe('A bolt is drawn back, and a door opens');
      await stage.wait(700);
      await stage.picture.darken(1, 1400);
    },
    'bar-drops': heard('bar-drops', 'An oak bar falls into iron hooks', { wait: 1500, shake: 2 }),
    'bar-lifts': heard('bar-lifts', 'The bar is lifted, and laid down again', { wait: 3400, pan: -0.4 }),
    'hold-breath': async (stage) => {
      stage.sound.hush(0.2, 1);
      stage.sound.play('held-breath');
      stage.describe('Breathing. It stops, and begins again');
      await stage.wait(5000);
      stage.sound.hush(1, 2);
    },
    'breath-goes-on': async (stage) => {
      stage.sound.hush(0.1, 1.5);
      stage.sound.play('their-breath');
      stage.describe('Breathing. It does not stop');
      await stage.wait(2400);
      await sink(stage, mood, 0.3, 2200);
      stage.sound.hush(1, 6);
    },
    'voice-comes': async (stage) => {
      stage.sound.hush(0.2, 1.5);
      await sink(stage, mood, 0.3, 1800);
      stage.sound.play('growl', { pan: 0.1 });
      stage.describe('The dog growls');
      await stage.wait(1800);
    },
    voice: async (stage) => {
      // The softer way keeps the sounds of the room round the words.
      stage.sound.hush(stage.settings.soft ? 0.5 : 0, 0.6);
      await stage.wait(stage.settings.soft ? 500 : 1500);
      stage.sound.play('asks', { gain: stage.settings.soft ? 0.5 : 1 });
      stage.describe('A dry whisper, very close');
      await stage.wait(1500);
    },
    'voice-goes': async (stage) => {
      stage.sound.hush(1, 4);
      await stage.wait(1200);
    },
    'strip-lead': heard('strip-lead', 'Soft metal tears, and a pane drops', { wait: 1500 }),
    'take-ladle': heard('take-ladle', 'Iron rings on stone', { wait: 700 }),
    'take-pencil': heard('take-pencil', 'A small knock of wood', { wait: 400 }),
    melt: heard('melt', 'Metal sinks into a hiss', { wait: 3200 }),
    pour: heard('pour', 'It spits and hisses, and goes quiet', { wait: 3900 }),
    pencil: heard('pencil', 'A pencil on plaster', { wait: 2800 }),
    'plate-falls': async (stage) => {
      const { soft } = stage.settings;
      stage.sound.play(soft ? 'plate-soft' : 'plate', { pan: 0.6 });
      stage.describe(
        soft ? 'A plate slides off, and comes apart on the floor' : 'A plate slides off, and breaks',
      );
      await stage.wait(soft ? 2400 : 1700);
    },
  };
}
