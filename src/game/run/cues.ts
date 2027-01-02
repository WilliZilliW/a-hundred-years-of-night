import { type C, heard, tremble } from '../cues';
import type { Mood } from '../mood';
import type { SoundName } from '../sounds';
import { GONE } from './sight';
import { BREAKS, SLEEPS } from './state';

/** In these years something falls all at once, and the picture must not give it away beforehand. */
const SUDDEN = [GONE, BREAKS, 7];

/** What is heard and seen in the eighth chapter. It has one loud moment, and that is when the chains break. */
export function runCues(mood: Mood): Record<string, C> {
  const whirr =
    (name: SoundName, ms: number): C =>
    async (stage) => {
      stage.sound.play(name, { pan: 0.15 });
      stage.sound.hush(0.35, 2);
      stage.describe('High up, a wheel whirrs faster and faster, until it screams, far away');
      await stage.wait(ms * 0.45);
      tremble(stage, 3, 900);
      await stage.wait(ms * 0.55);
      stage.sound.hush(1, 3);
    };

  return {
    whirr: whirr('let-go', 5200),
    'whirr-again': whirr('let-go-again', 2600),
    /** The first year. It is the only one that comes out of the dark. */
    'it-begins': async (stage) => {
      stage.sound.play('years-go');
      stage.describe('The clock buzzes louder. The candles go out');
      mood.put('a', 0);
      await stage.wait(420);
      mood.put('b', 0);
      await stage.picture.darken(1, 1100);
      await stage.wait(500);
    },
    'year-goes': async (stage) => {
      const years = stage.state.flags.years + 1;
      stage.sound.play('years-go');
      stage.describe('Days and nights go by like railings along a road');
      // Somebody who wants it gentle gets the year without the hurry.
      if (!stage.settings.soft) mood.rush();
      const last = years >= SLEEPS || SUDDEN.includes(years);
      await (last ? stage.wait(900) : stage.repaint({ years }, 1300));
      await stage.wait(500);
    },
    shoulder: async (stage) => {
      stage.sound.play('touch', { gain: 0.8 });
      stage.sound.play('gnat', { pan: 0.5 });
      stage.describe('A touch. A voice, so high and quick that it can not be understood');
      await stage.wait(1100);
    },
    'dog-falls': heard('dog-falls', 'Something falls in, as softly as ash', { wait: 1700, pan: -0.4 }),
    'chains-break': async (stage) => {
      stage.sound.play('chains-break', { pan: -0.35 });
      stage.describe('Iron snaps, twice. Brass strikes wood, and half a wall slides down');
      tremble(stage, 7, 700);
      await stage.wait(1200);
      tremble(stage, 4, 1400);
      await stage.wait(2300);
    },
    'chains-break-far': heard('chains-far', 'In another room, iron snaps, and something heavy slides down', {
      wait: 3000,
      pan: -0.5,
    }),
    'passage-falls': heard('passage-falls', 'Behind the old door, stones fall for a long time', {
      wait: 3000,
      pan: -0.5,
      shake: 4,
    }),
    'shelf-falls': heard('shelf-falls', 'Wood cracks, and a great many books come down', {
      wait: 2200,
      pan: -0.25,
      shake: 4,
    }),
    'room-goes': heard('room-goes', 'One thing after another falls, as softly as snow off a roof', {
      wait: 3300,
    }),
    'mortar-runs': heard('mortar-runs', 'Mortar trickles', { wait: 2200, pan: 0.5 }),
    'falls-asleep': async (stage) => {
      stage.sound.hush(0, 2.2);
      stage.describe('Every sound goes away');
      await stage.picture.darken(1, 2200);
      await stage.wait(1300);
    },
    'wakes-at-eleven': async (stage) => {
      stage.sound.hush(1, 2);
      stage.sound.play('log-settles', { pan: -0.4 });
      stage.describe('A log settles in the fire');
      await stage.wait(1300);
    },
    'down-the-passage': heard('steps-below', 'Steps, along a passage and over stairs', {
      wait: 2200,
      gain: 0.8,
    }),
    'hangs-on': async (stage) => {
      stage.sound.hush(0.25, 1);
      stage.sound.play('hangs-on', { pan: -0.1 });
      stage.describe('The buzzing sinks until it is a ticking. Then a chain jerks, and it buzzes again');
      await stage.wait(3600);
      stage.sound.hush(1, 1);
      await stage.wait(500);
    },
    wipes: heard('wipes', 'A sleeve rubs over glass', { wait: 1500, pan: -0.5 }),
    'ring-off': heard('ring-off', 'A strap, and a small ring of brass', { wait: 1000, pan: -0.3 }),
    'ring-on': heard('ring-on', 'Wire is twisted. A ring spins', { wait: 1500 }),
    'wire-on': heard('wire-on', 'Wire runs over brass teeth', { wait: 1500 }),
    'wire-out': heard('wire-out', 'Wire is drawn out of an old wall, yard after yard', {
      wait: 2300,
      pan: -0.5,
    }),
    snip: heard('snip', 'Scissors shut, twice', { wait: 1200, pan: -0.5 }),
    'bell-in-the-dead-house': async (stage) => {
      stage.sound.hush(0.2, 0.8);
      stage.sound.play('dead-bell', { pan: -0.4 });
      stage.describe('Far down under stones a bell rings. Nobody comes');
      await stage.wait(4600);
      stage.sound.hush(1, 3);
    },
    'weight-slips': heard('weight-slips', 'A wire slides, and brass strikes wood', { wait: 1300, shake: 1 }),
    'take-weight': heard('take-weight', 'Brass on wood, and rust trickles', { wait: 900 }),
    'take-scissors': heard('take-scissors', 'Scissors open, and shut', { wait: 800 }),
    'bell-off': heard('bell-off', 'A chair is carried. A bell is taken down, and set on it', {
      wait: 3000,
      pan: 0.5,
    }),
    /** All the years there are, and one dog's ring. */
    'wheel-holds': async (stage) => {
      stage.sound.hush(0, 4);
      stage.sound.play('wheel-holds');
      stage.describe('The buzzing sinks, and groans, and can be counted. Then there is one tick');
      if (!stage.settings.stillCamera && !stage.settings.soft)
        stage.picture.tween(4600, (t) => {
          const pull = Math.sin(Math.PI * t) * 2.4;
          stage.picture.shake = [Math.sin(t * 210) * pull, Math.cos(t * 170) * pull * 0.6];
        });
      await stage.wait(3400);
      await stage.picture.darken(1, 1900);
      await stage.wait(1500);
    },
    'stands-still': async (stage) => {
      stage.describe('No sound at all');
      await stage.wait(2600);
      stage.sound.hush(1, 6);
    },
  };
}
