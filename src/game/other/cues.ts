import type { Stage } from '../../engine/play';
import { type C, heard, tremble } from '../cues';
import type { Mood } from '../mood';
import type { HouseFlags } from '../state';

/** What his hands have done in the other house, as it was told page by page. Only pictures that have been seen before. */
export const VISIONS = ['ewer', 'bolts', 'cup', 'bars', 'door'] as const;
export type Vision = (typeof VISIONS)[number];

/** What is heard and seen in the ninth chapter. It has one loud moment, when something else comes up the stairs behind her. */
export function otherCues(mood: Mood): Record<string, C> {
  return {
    'knocks-there': heard('knock-stone', 'Three knocks on stone. They ring a little, like glass', {
      wait: 2300,
      pan: 0.2,
    }),
    'he-looks-up': heard('chair-creaks', 'Behind the wall a chair creaks', { wait: 1500, pan: 0.1 }),
    'great-door': async (stage) => {
      stage.sound.hush(0.2, 1.5);
      stage.sound.play('great-door');
      stage.describe('No hinge, and no bolt. Only air that gives way');
      await stage.wait(900);
      await stage.repaint({ entrance: 'open' }, 2200);
      await stage.wait(900);
    },
    'into-the-dark': async (stage) => {
      stage.sound.hush(0, 1.2);
      await stage.picture.darken(1, 1600);
      stage.sound.play('laughs-below');
      stage.describe('A long way down somebody laughs');
      await stage.wait(3600);
    },
    'white-haze': async (stage) => {
      stage.sound.play('haze');
      stage.sound.hush(1, 4);
      stage.describe('Something opens, without a sound');
      await stage.wait(1500);
    },
    /** From one room into another. He has no feet, and has only to want it. */
    drifts: async (stage) => {
      stage.sound.play('drifts');
      stage.describe('A breath of air');
      await stage.wait(320);
    },
    ...Object.fromEntries(
      (
        [
          ['laughs-1', 'Deep under the house somebody laughs', 0],
          ['laughs-2', 'Under the floor somebody laughs', 1.5],
          ['laughs-3', 'Behind a door of oak somebody laughs, quite quietly', 2.5],
        ] as const
      ).map(([name, text, shake]): [string, C] => [
        name,
        async (stage) => {
          stage.sound.hush(0.25, 0.8);
          stage.sound.play(name, { pan: -0.1 });
          stage.describe(text);
          await stage.wait(700);
          if (shake) tremble(stage, shake, 1600);
          await stage.wait(1900);
          stage.sound.hush(1, 3);
        },
      ]),
    ),
    'her-blind-there': async (stage) => {
      stage.sound.play('blind-up', { pan: 0.2 });
      stage.describe('A blind runs up');
      await stage.repaint({ blind: 'up' }, 500);
      await stage.wait(900);
    },
    'she-turns-over': async (stage) => {
      stage.sound.play('bed-creaks', { pan: 0.3, gain: 0.7 });
      stage.describe('A bed creaks. Bare feet. Then a blind runs down, and the bed creaks again');
      await stage.wait(1500);
      stage.sound.play('blind', { pan: 0.2 });
      await stage.repaint({ blind: 'down' }, 500);
      await stage.wait(900);
    },
    'takes-ewer': heard('ewer-lifted', 'China is lifted off marble. Water moves in it', { wait: 700 }),
    'her-fire-hisses': async (stage) => {
      stage.sound.play('fire-hisses', { pan: -0.6 });
      stage.describe('Water on hot coal. It hisses for a long time');
      await stage.wait(250);
      mood.put('b', 0);
      await stage.wait(2700);
    },
    'she-wakes': heard('she-wakes', 'A bed creaks. Somebody says one short word. Bare feet, and a door', {
      wait: 3600,
      pan: 0.3,
    }),
    'shuts-it-gently': heard('door-soft', 'A door is shut, very gently', {
      wait: 1700,
      pan: -0.5,
      gain: 0.8,
    }),
    'she-stands-still': async (stage) => {
      stage.sound.hush(0.1, 1);
      stage.describe('Steps that stop. Then nothing, for a long time');
      await stage.wait(2400);
    },
    'she-writes': async (stage) => {
      stage.sound.play('pencil', { pan: 0.3, gain: 0.8 });
      stage.describe('A pencil on whitewash');
      await stage.wait(2200);
      stage.sound.hush(1, 2);
    },
    'she-comes-by': async (stage) => {
      stage.sound.play('her-steps-by', { pan: -0.7 });
      stage.describe('Light steps come along the passage, and stop');
      await stage.wait(600);
      mood.put('b', 0.85);
      await stage.wait(2000);
      mood.put('b', 0);
    },
    'rings-there': async (stage) => {
      stage.sound.play('two-bells');
      stage.describe('A bell rings below, and under it another, much further away');
      await stage.wait(3300);
    },
    'her-voice-far': heard('her-voice-far', 'A voice, as through a wall', { wait: 1200, pan: -0.2 }),
    'her-steps-up': async (stage) => {
      stage.sound.play('her-steps-up', { pan: 0.4 });
      stage.describe('Steps come up the stairs, one floor and then another');
      await stage.wait(1900);
      mood.put('b', 1);
      await stage.wait(900);
    },
    'light-goes-down': async (stage) => {
      await stage.wait(500);
      mood.put('b', 0);
      stage.sound.play('her-steps-down', { pan: 0.4, gain: 0.7 });
      stage.describe('Steps go down the stairs, and stop');
      await stage.wait(2600);
    },
    'she-runs': async (stage) => {
      stage.sound.play('she-runs', { pan: 0.4 });
      stage.describe('Somebody runs up some stairs, in light shoes');
      await stage.wait(2200);
    },
    'its-steps-up': async (stage) => {
      stage.sound.hush(0.1, 1);
      stage.sound.play('its-steps-up', { pan: 0.3 });
      stage.describe('Behind her come other steps, heavy and soft, and too many of them');
      await stage.wait(3200);
    },
    'both-in-the-passage': async (stage) => {
      stage.sound.hush(0.1, 0.5);
      stage.sound.play('both-in-the-passage', { pan: -0.6 });
      stage.describe('Light steps in the passage. Behind them, soft heavy ones');
      mood.put('b', 0.4);
      await stage.wait(1700);
      mood.put('b', 0.7);
      await stage.wait(1500);
    },
    'over-the-threshold': async (stage) => {
      stage.sound.play('one-step-more', { pan: -0.4 });
      stage.describe('Two steps, over a threshold');
      mood.put('b', 1);
      await stage.wait(1300);
    },
    'everything-at-once': (stage) => everythingAtOnce(stage, mood),
    'blind-runs-up': async (stage) => {
      stage.sound.play('blind-up', { pan: 0.1 });
      stage.describe('A blind runs up to the top, and the cord swings');
      stage.sound.hush(1, 6);
      await stage.wait(1600);
    },
    'door-shuts-at-home': async (stage) => {
      await stage.wait(300);
      stage.sound.play('door-soft', { pan: -0.5 });
      stage.describe('A door is shut, very gently');
      await stage.wait(900);
    },
    silence: async (stage) => {
      stage.sound.hush(0, 0.8);
      stage.describe('No sound at all');
      await stage.wait(2600);
      stage.sound.hush(1, 9);
    },
    'outside-the-door': heard('cup-stirs', 'Behind the door a cup stirs on its saucer', {
      wait: 1500,
      pan: -0.5,
    }),
    'opens-for-her': async (stage) => {
      stage.sound.play('inner-door', { pan: -0.5 });
      stage.describe('The old door opens');
      await stage.wait(1500);
    },
  };
}

/**
 * The scream, and behind it what he has done here. Less than two pictures in a second, and the room gets darker under them,
 * never brighter. Somebody who wants it gentle only sees the light go.
 */
async function everythingAtOnce(stage: Stage<HouseFlags>, mood: Mood): Promise<void> {
  const { soft } = stage.settings;
  stage.sound.hush(0, 0.2);
  stage.sound.play(soft ? 'scream-soft' : 'scream');
  stage.describe(
    soft ? 'A scream, a long way off. Then nothing' : 'A scream, and every sound of the house at once',
  );
  tremble(stage, 11, 1800);
  if (!soft) {
    stage.picture.darken(0.3, 200);
    for (const vision of VISIONS) {
      if (stage.skipped) break;
      await stage.repaint({ vision }, 170);
      await stage.wait(430);
    }
  }
  mood.put('b', 0);
  await stage.picture.darken(1, soft ? 1800 : 500);
  await stage.wait(1500);
}
