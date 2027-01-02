import type { Stage } from '../../engine/play';
import { type C, heard, sink, tremble } from '../cues';
import { chapterCard } from '../kitchen/cues';
import type { Mood } from '../mood';
import type { HouseFlags } from '../state';

type S = Stage<HouseFlags>;

/** Somebody who wants it gentle sees the same, and slower. */
const slow = (stage: S, ms: number) => (stage.settings.soft ? ms * 1.5 : ms);

/** Something is written, and stands there while it is being written. */
const writes =
  (changes: Record<string, string>, ms = 1900): C =>
  async (stage) => {
    stage.sound.play('pen');
    stage.describe('A pen scratches on paper');
    await stage.repaint(changes, slow(stage, ms));
    await stage.wait(500);
  };

/** What never stood there is gone again while one still looks at it. */
const fades =
  (changes: Record<string, string>): C =>
  async (stage) => {
    await writes(changes, 1200)(stage);
    await stage.wait(1700);
    await stage.repaint({}, slow(stage, 1700));
  };

/** The last chapter, and the two pictures that stand outside of all of them. */
export function lastCues(mood: Mood): Record<string, C> {
  const margin = (['clock', 'door', 'cabinet'] as const).flatMap((gap) => [
    [`margin-${gap}-right`, writes({ [gap]: 'right' }, 1200)] as const,
    [`margin-${gap}-warning`, fades({ [gap]: 'warning' })] as const,
    [`margin-${gap}-wrong`, fades({ [gap]: 'wrong' })] as const,
  ]);
  const like = (['polite', 'mended', 'afraid'] as const).map(
    (what) => [`writes-like-${what}`, writes({ like: what })] as const,
  );
  /** The pen goes on over the edge of the page. */
  const last = (['open', 'afraid', 'hester', 'hand'] as const).map(
    (word) =>
      [
        `writes-last-${word}`,
        async (stage: S) => {
          stage.sound.hush(0.15, 1.5);
          stage.sound.play('pen-trails');
          stage.describe('A pen scratches on paper. It slips, and runs on, and there is nothing under it');
          await stage.repaint({ last: word }, slow(stage, 1500));
          await stage.wait(1300);
        },
      ] as const,
  );

  return {
    ...Object.fromEntries([...margin, ...like, ...last]),

    // The ruin, before anything else
    'lifts-stone': heard('stone-in-grass', 'Stone scrapes on stone, and falls into grass', { wait: 1300 }),
    'book-opens': heard('page', 'Old leather creaks. Pages stick to each other, and let go', { wait: 900 }),
    'first-page': async (stage) => {
      stage.sound.hush(0, 2.5);
      await stage.picture.darken(1, 1800);
      await chapterCard(stage, 'Tonight');
      stage.sound.hush(1, 3);
    },

    // The evening
    'pen-laid-down': heard('pen-laid', 'A pen rolls over paper', { wait: 900 }),
    'lid-laid-back': async (stage) => {
      stage.sound.hush(0.2, 1);
      await stage.wait(900);
      stage.sound.play('lid-back', { gain: 0.9 });
      stage.describe('A long way down, oak is laid on stone');
      await sink(stage, mood, 0.55, 2600);
      await stage.wait(1500);
      stage.sound.hush(1, 5);
    },
    'pages-turn': heard('page', 'Pages are turned, a good many at a time', { wait: 700 }),
    'leaf-comes-out': heard('leaf-torn', 'Paper is torn along a fold', { wait: 1500 }),
    'key-turns': heard('key-half', 'A key turns half round in a lock, and turns back', {
      wait: 2600,
      pan: -0.5,
    }),
    'key-turns-near': async (stage) => {
      stage.sound.play('key-half');
      stage.describe('A key turns half round, and turns back');
      await stage.wait(260);
      await stage.repaint({ key: 'turned' }, 320);
      await stage.wait(700);
      await stage.repaint({}, 320);
      await stage.wait(700);
    },
    'takes-needle': heard('takes-needle', 'Steel slides out of wool', { wait: 900, pan: 0.2 }),
    'key-pushed': heard(
      'key-down-stairs',
      'A key falls on stone, and on stone, and on stone, further and further down',
      { wait: 5600 },
    ),
    'goes-after-it': heard('goes-after', 'Something feels its way down a great many steps, without haste', {
      wait: 5200,
      gain: 0.9,
    }),
    'prop-comes-away': heard('prop-lifted', 'Iron leaves stone', { wait: 1300, pan: 0.5 }),
    'prop-finds-stone': heard('prop', 'Iron finds a hollow in stone, and stays there', {
      wait: 1300,
      pan: -0.4,
      shake: 2,
    }),
    'needle-falls': async (stage) => {
      stage.sound.hush(0.25, 0.8);
      await stage.wait(1000);
      stage.sound.play('needle-falls', { pan: -0.4 });
      stage.describe('Something thin falls on stone, a long way off, and rings, and rolls');
      await stage.wait(2400);
      stage.sound.hush(1, 4);
    },
    'comes-to-old-door': async (stage) => {
      stage.sound.hush(0.2, 1.5);
      stage.sound.play('cellar-opens', { pan: -0.5 });
      stage.describe('A great lock turns, all the way round. Hinges');
      await stage.wait(4200);
      stage.sound.play('steps', { pan: -0.6 });
      stage.describe('Steps come along the passage, and stop. A handle turns');
      await sink(stage, mood, 0.3, 4200);
      await stage.wait(1000);
    },
    'handle-let-go': async (stage) => {
      await stage.wait(1600);
      stage.sound.play('latch', { pan: -0.6, gain: 0.45 });
      stage.describe('A handle comes up again, quite slowly');
      await stage.wait(1400);
      stage.sound.hush(1, 5);
    },
    'looks-out': async (stage) => {
      stage.sound.play('bolts-drawn', { pan: 0.4 });
      stage.describe('Three bolts are drawn, one after another');
      await stage.wait(2300);
      stage.sound.play('inner-door', { pan: 0.4 });
      stage.describe('A door opens. Outside there is no sound at all');
      stage.sound.hush(0, 1.5);
      await stage.picture.darken(1, 1600);
    },
    'bolts-and-boards': async (stage) => {
      stage.sound.play('three-home', { pan: 0.4 });
      stage.describe('Three bolts are shot home, and boards are pushed behind them');
      await stage.wait(2600);
    },
    'house-listens': async (stage) => {
      stage.sound.hush(0, 1.2);
      stage.describe('Nobody answers');
      await stage.wait(2600);
    },
    'she-comes-down': async (stage) => {
      stage.sound.play('unlock', { pan: -0.3, gain: 0.45 });
      stage.describe('Upstairs a lock turns. Steps come down, one after another');
      await stage.wait(1500);
      stage.sound.play('goes-down', { pan: -0.4 });
      await stage.wait(1800);
      stage.sound.hush(1, 3);
    },

    // The builders' noon, without him
    'wraps-key': heard('paper', 'Paper is folded, and string is wound round it', { wait: 1000 }),
    'packet-in': heard('paper', 'Paper rustles against stone', { wait: 800, pan: 0.4 }),
    'stone-home': heard('stone-scrape', 'Stone slides over stone, and stops', { wait: 1000, pan: 0.4 }),
    'cuts-flame': async (stage) => {
      stage.sound.play('chisel-flame', { pan: 0.3 });
      stage.describe('Steel on stone. Three blows, and then a smaller one');
      await stage.wait(2100);
      // Out of doors everything holds its breath, and the rooks as well.
      stage.sound.hush(0, 0.3);
      await stage.wait(1500);
    },
    'nobody-comes-in': async (stage) => {
      await stage.wait(2200);
      stage.sound.play('talk-outside', { pan: 0.6 });
      stage.describe('A man says something in a low voice. Then another one laughs, too loudly');
      await stage.wait(3000);
      stage.sound.hush(1, 4);
    },

    // The last page
    'leans-on-old': async (stage) => {
      stage.sound.hush(0.3, 1.5);
      stage.sound.play('long-push', { pan: -0.5, gain: 0.8 });
      stage.describe('Oak groans, and two props take the weight of it');
      await sink(stage, mood, 0.3, 2400);
      tremble(stage, 2, 900);
      await stage.wait(2400);
    },
    'writes-start': writes({ start: 'true' }),
    'writes-holds': writes({ holds: 'true' }),
    'first-prop-goes': async (stage) => {
      stage.sound.hush(0.2, 0.5);
      await stage.wait(700);
      if (stage.settings.soft) {
        stage.sound.play('prop-lies-down', { pan: -0.3 });
        stage.describe('Iron slides over stone, and wood lies down');
        await stage.repaint({ props: 'slipped' }, 1600);
      } else {
        stage.sound.play('prop-goes', { pan: -0.3 });
        stage.describe('Iron shrieks on stone. Wood falls');
        await stage.wait(420);
        tremble(stage, 9, 600);
        await stage.repaint({ props: 'slipped' }, 260);
      }
      await stage.wait(1400);
    },
    'second-prop-stirs': async (stage) => {
      stage.sound.play('long-push', { pan: -0.5, gain: 0.7 });
      stage.describe('Wood creaks, and goes on creaking');
      await sink(stage, mood, 0.2, 2200);
      await stage.wait(1500);
    },
    'second-prop-goes': async (stage) => {
      stage.sound.hush(0, 1.5);
      stage.sound.play('prop-lies-down', { pan: -0.3, gain: 0.8 });
      stage.describe('Iron slides over stone, slowly, and wood lies down');
      await stage.repaint({ props: 'fallen' }, slow(stage, 1300));
      await stage.wait(900);
      await stage.repaint({ props: 'fallen', door: 'ajar' }, slow(stage, 1400));
      await stage.wait(900);
    },
    'old-door-opens': async (stage) => {
      stage.sound.hush(0, 0.8);
      await stage.wait(900);
      stage.sound.play('old-door-opens', { pan: -0.3 });
      stage.describe('An old door opens, all the way, and nobody touches it');
      mood.hold(0.16);
      sink(stage, mood, 0.14, 3200);
      await stage.repaint({ door: 'open' }, slow(stage, 3000));
      await stage.wait(1200);
    },
    'house-falls': async (stage) => {
      const { soft, stillCamera } = stage.settings;
      stage.sound.play(soft ? 'house-falls-soft' : 'house-falls');
      stage.describe(
        soft ? 'A long low sound, and it comes and goes' : 'Stone, and timber, and stone, for a long time',
      );
      if (!soft && !stillCamera)
        stage.picture.tween(3400, (t) => {
          const much = Math.sin(Math.PI * Math.min(t * 1.4, 1)) * 11;
          stage.picture.shake = [Math.sin(t * 90) * much, Math.cos(t * 73) * much * 0.7];
        });
      await stage.picture.darken(1, soft ? 3200 : 2200);
      await stage.wait(soft ? 4200 : 5200);
      stage.picture.shake = [0, 0];
    },
    'water-again': async (stage) => {
      stage.sound.hush(1, 5);
      stage.describe('Water, falling');
      await stage.wait(1600);
    },
    /** There is no way out of a book but to shut it. The save stays where it is. */
    'close-book': async (stage) => {
      stage.sound.play('page');
      stage.sound.hush(0, 1.2);
      await stage.picture.darken(1, 1600);
      await stage.wait(500);
      window.location.reload();
    },
  };
}
