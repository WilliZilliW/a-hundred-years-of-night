import type { Stage } from '../../engine/play';
import { type C, heard, sink, tremble } from '../cues';
import type { Point2 } from '../layout';
import type { Mood } from '../mood';
import type { HouseFlags } from '../state';
import { Hand, skipsAll } from './hand';
import { inStudy, onStudyWall, studyArea } from './layout';

type S = Stage<HouseFlags>;

/** A hurried click moves the text on, and does not move the hand. Only somebody who skips the whole scene is rid of it. */
const pause = (stage: S, ms: number) =>
  new Promise<void>((done) => {
    const end = performance.now() + ms;
    const look = () => {
      if (performance.now() >= end || skipsAll(stage.root)) done();
      else window.setTimeout(look, 40);
    };
    look();
  });

/** A place on the wall with the garden door, as it is seen from close by: along the wall, above the floor, and away from it. */
const at = (u: number, z: number, d: number): Point2 => inStudy('door', onStudyWall('right', u, z, d));
const middle = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }): Point2 => [
  x + w / 2,
  y + h / 2,
];

const PROP: Point2 = at(0.93, 0.95, 0.38);
const OTHER_PROP: Point2 = at(0.65, 0.95, 0.38);
const AGAINST_THE_WALL: Point2 = middle(studyArea('door', 'spareProps', 0));
const BOARDS: Point2 = at(0.85, 1.05, 0.12);
const TOP: Point2 = at(1.1, 1.63, 0.06);
const LOWER: Point2 = at(1.1, 0.63, 0.06);
const MIDDLE: Point2 = at(1.1, 1.16, 0.06);
/** Where his right hand is tied, and how far the loop lets it. */
const TIED: Point2 = inStudy('bound', [1.82, 1.92, 0.71]);
const LOOP = 120;

/** What is heard and seen in the tenth chapter. Twice the cursor does something by itself, and only once at full length. */
export function stepsCues(mood: Mood): Record<string, C> {
  let hand: Hand | undefined;
  const take = (stage: S, from: Point2): Hand => {
    hand ??= new Hand(stage.root, from);
    return hand;
  };
  const letGo = () => {
    hand?.release();
    hand = undefined;
  };
  /** Somebody who wants it gentle sees the same, and slower. */
  const slow = (stage: S, ms: number) => (stage.settings.soft ? ms * 1.5 : ms);

  /** It goes somewhere, takes hold of something there, and does what it has in mind with it. */
  const does =
    (label: string, where: Point2, ms: number, what: (stage: S, hand: Hand) => Promise<void>): C =>
    async (stage) => {
      const mine = take(stage, where);
      mine.rest(false);
      mine.names('');
      await mine.to(where, slow(stage, ms));
      mine.names(label);
      await pause(stage, 650);
      await what(stage, mine);
      mine.strains(0);
      mine.names('');
      mine.rest(true);
    };

  return {
    pads: heard('pads', 'Something soft and heavy walks on the path. Three steps, and it stops', {
      wait: 3000,
      pan: 0.5,
    }),
    'winds-clock': heard('winds-clock', 'A key turns in the clock, and a chain runs over a wheel', {
      wait: 2400,
      pan: -0.4,
    }),
    'eyes-shut': async (stage) => {
      stage.sound.hush(0.1, 2);
      stage.describe('Every sound goes far away');
      await stage.picture.darken(1, 2000);
      await stage.wait(1400);
      stage.sound.hush(1, 5);
    },

    // The first night
    'hand-wakes': async (stage) => {
      const mine = take(stage, [900, 620]);
      stage.describe('The hand moves by itself');
      await pause(stage, 700);
      await mine.to([1010, 560], slow(stage, 1500), 0.3);
      await pause(stage, 500);
      await mine.to([960, 590], slow(stage, 1100), -0.3);
      mine.rest(true);
    },
    'hand-prop': does('A prop', PROP, 1700, async (stage, mine) => {
      stage.sound.play('prop-lifted', { pan: 0.2 });
      stage.describe('Iron leaves stone. Wood is set against a wall, softly');
      await Promise.all([
        mine.to(AGAINST_THE_WALL, slow(stage, 2100)),
        stage.repaint({ door: 'boards1' }, 1300),
      ]);
      await pause(stage, 400);
    }),
    'hand-other-prop': does('The other prop', OTHER_PROP, 1500, async (stage, mine) => {
      stage.sound.play('prop-lifted', { pan: 0.1 });
      stage.describe('Iron leaves stone. Wood is set against wood');
      await Promise.all([
        mine.to(AGAINST_THE_WALL, slow(stage, 2100)),
        stage.repaint({ door: 'boards0' }, 1300),
      ]);
      await pause(stage, 400);
    }),
    'hand-boards': does('Three boards', BOARDS, 1500, async (stage, mine) => {
      stage.sound.play('boards-out', { pan: 0.1 });
      stage.describe('A board comes out from behind a bolt. Then two more');
      mine.strains(0.4);
      await Promise.all([
        mine.to(AGAINST_THE_WALL, slow(stage, 2600)),
        stage.repaint({ door: 'bare0' }, 1900),
      ]);
      await pause(stage, 400);
    }),
    'hand-top': does('The top bolt', TOP, 1700, async (stage, mine) => {
      stage.sound.play('bolt-slow', { pan: 0.2 });
      stage.describe('A bolt slides back, quite slowly');
      await Promise.all([
        mine.to([TOP[0] - 96, TOP[1]], slow(stage, 1500), 0),
        stage.repaint({ door: 'bare1' }, 1500),
      ]);
    }),
    'hand-foot': does('The lower bolt', LOWER, 1500, async (stage, mine) => {
      stage.sound.play('bolt-foot', { pan: 0.2 });
      stage.describe('A foot pushes at iron. Another bolt slides back');
      await Promise.all([
        mine.to([LOWER[0] - 96, LOWER[1]], slow(stage, 1500), 0),
        stage.repaint({ door: 'bare2' }, 1500),
      ]);
    }),
    'hand-middle': does('The middle bolt', MIDDLE, 1600, async (stage, mine) => {
      stage.sound.hush(0.2, 2);
      stage.sound.play('bolt-sticks', { pan: 0.2 });
      stage.describe('The last bolt moves, and sticks, and moves again');
      mine.strains(1);
      stage.repaint({ door: 'bare3' }, slow(stage, 5200));
      await mine.to([MIDDLE[0] - 26, MIDDLE[1]], slow(stage, 1500), 0);
      await mine.to([MIDDLE[0] - 14, MIDDLE[1]], slow(stage, 900), 0);
      await mine.to([MIDDLE[0] - 62, MIDDLE[1]], slow(stage, 2400), 0);
      await pause(stage, 300);
    }),
    'hand-held': async (stage) => {
      hand?.rest(false);
      hand?.names('The middle bolt');
      hand?.strains(1.6);
      stage.sound.play('held-breath', { pan: 0.3 });
      stage.describe('Behind the wood somebody breathes in, and does not breathe out');
      await sink(stage, mood, 0.16, 1800);
      await pause(stage, 1100);
      hand?.rest(true);
    },
    faints: async (stage) => {
      hand?.rest(false);
      stage.sound.hush(0, 0.4);
      stage.sound.play('faints');
      stage.describe('Somebody falls. Then nothing');
      await stage.picture.darken(1, slow(stage, 900));
      letGo();
      await stage.wait(2600);
    },
    'bolts-home-again': heard('three-home', 'A bolt goes home, and another, and another', {
      wait: 2600,
      pan: 0.2,
      shake: 2,
    }),
    'grows-light': async (stage) => {
      stage.sound.hush(0, 1.5);
      await stage.picture.darken(1, 1800);
      await stage.wait(1200);
    },
    'day-comes': async (stage) => {
      stage.sound.hush(1, 3);
      await stage.picture.darken(0, 1600);
    },

    // The 20th
    'down-stairs': heard('goes-down', 'Steps go down some stairs', { wait: 900, pan: -0.3 }),
    'up-stairs': heard('goes-down', 'Steps go up some stairs', { wait: 900, pan: -0.3 }),
    'up-to-hers': async (stage) => {
      stage.sound.play('her-steps-up', { pan: -0.2, gain: 0.7 });
      stage.describe('Two people go up some stairs, one behind the other');
      await stage.picture.darken(1, 900);
      await stage.wait(1500);
    },
    string: heard('string', 'String creaks, and creaks. Then it falls off paper', { wait: 2600 }),
    'takes-hammer': heard('takes-hammer', 'Nails are poured together in a bag', { wait: 900 }),
    'takes-line': heard('takes-line', 'Rope is lifted out of wicker', { wait: 900, pan: -0.5 }),
    hammers: heard('hammers', 'A hammer on a nail. And on another, and on another', { wait: 4600, shake: 2 }),
    'ties-loops': heard('ties-loops', 'Rope is drawn round wood, and tightened', { wait: 2400, pan: 0.3 }),
    'ties-clock': heard('ties-clock', 'Rope runs over wood. In the case a weight stirs on its chain', {
      wait: 2400,
      pan: -0.4,
    }),
    'cart-goes': heard(
      'cart-goes',
      'A cart stops. A door is shut, and locked from outside. The cart goes on',
      {
        wait: 6200,
        pan: 0.3,
      },
    ),
    'her-door': heard('her-door-locks', 'A door is shut upstairs, and a key is turned', {
      wait: 2200,
      pan: -0.3,
    }),

    // The second night
    'hand-again': async (stage) => {
      const mine = take(stage, [900, 620]);
      stage.sound.hush(0.3, 1);
      stage.sound.play('all-undone', { pan: 0.1 });
      stage.describe('Props, boards, bolts, one after another, and no pause between them');
      for (const [where, door] of [
        [PROP, 'boards1'],
        [OTHER_PROP, 'boards0'],
        [BOARDS, 'bare0'],
        [TOP, 'bare1'],
        [LOWER, 'bare2'],
        [MIDDLE, 'bare3'],
      ] as const) {
        await mine.to(where, slow(stage, 420));
        await stage.repaint({ door }, 380);
      }
      mine.strains(1);
      await mine.to([MIDDLE[0] - 110, MIDDLE[1]], slow(stage, 900), 0);
      mine.rest(true);
      await sink(stage, mood, 0.1, 900);
    },
    'hand-back-door': async (stage) => {
      const mine = take(stage, [900, 640]);
      stage.sound.hush(0.3, 1);
      stage.sound.play('bolts-drawn', { pan: 0.2 });
      stage.describe('Three bolts are drawn, one after another');
      await mine.to([1130, 250], slow(stage, 800));
      await stage.repaint({ bolts: 'drawn' }, 700);
      await mine.to([1130, 470], slow(stage, 900));
      mine.rest(true);
      await sink(stage, mood, 0.1, 900);
    },
    'hand-starts': async (stage) => {
      const mine = take(stage, TIED);
      mine.rest(false);
      mine.ties(undefined);
      await mine.to(TIED, slow(stage, 700));
      mine.ties(TIED, LOOP);
      await pause(stage, 400);
      mine.names('The garden door');
      stage.sound.play('line-strains', { pan: 0.2 });
      stage.describe('A rope draws tight');
      await mine.to([TIED[0] + 330, TIED[1] - 420], slow(stage, 1700));
      mine.strains(1);
      await pause(stage, 1100);
      mine.strains(0);
      mine.names('');
      await mine.to(TIED, slow(stage, 900));
      mine.rest(true);
    },
    'hand-pulls': async (stage) => {
      const mine = take(stage, TIED);
      mine.rest(false);
      mine.ties(TIED, LOOP);
      stage.sound.play('line-strains', { pan: 0.2 });
      stage.describe('A rope draws tighter. Oak creaks, and does not move');
      for (const [x, y] of [
        [300, -200],
        [-260, -260],
        [340, -40],
      ] as const) {
        mine.strains(1.4);
        await mine.to([TIED[0] + x, TIED[1] + y], slow(stage, 620));
        tremble(stage, 2, 400);
        await pause(stage, 260);
      }
      mine.strains(0);
      await mine.to(TIED, slow(stage, 900));
      mine.rest(true);
    },
    'chair-walks': async (stage) => {
      const mine = take(stage, TIED);
      mine.rest(false);
      mine.ties(TIED, LOOP);
      stage.sound.hush(0.3, 1);
      stage.sound.play('chair-walks');
      stage.describe('Chair legs scrape over stone, one after another');
      const still = stage.settings.stillCamera;
      for (let step = 0; step < 4; step++) {
        mine.strains(1.2);
        mine.to([TIED[0] + 260, TIED[1] - 200], slow(stage, 500));
        // The whole room goes from one side to the other, as it does for somebody who is being carried.
        await stage.picture.tween(slow(stage, 820), (t) => {
          const way = Math.sin(Math.PI * t) * (step % 2 ? -1 : 1);
          if (!still) stage.picture.shake = [way * 16, -Math.abs(way) * 7];
        });
        mine.to(TIED, 300);
        await pause(stage, 160);
      }
      stage.picture.shake = [0, 0];
      mine.strains(0);
      mine.rest(true);
    },
    'knot-slips': async (stage) => {
      const mine = take(stage, TIED);
      mine.rest(false);
      stage.sound.play('knot-opens', { pan: 0.1 });
      stage.describe('A knot falls open');
      await pause(stage, 900);
      mine.ties(undefined);
      mine.names('The garden door');
      await mine.to([1390, 560], slow(stage, 1500));
      await sink(stage, mood, 0.1, 900);
      mine.rest(true);
    },
    'calls-her': async (stage) => {
      hand?.rest(false);
      stage.sound.hush(0.2, 1);
      stage.sound.play('own-voice', { gain: 0.8 });
      stage.describe('A voice calls a name, twice. It is his own');
      await stage.wait(3000);
      hand?.rest(true);
    },
    'she-hears': async (stage) => {
      hand?.rest(false);
      stage.sound.play('her-steps-down', { pan: -0.5 });
      stage.describe('Heels come down the stairs, quickly. A door opens');
      await stage.wait(2800);
      stage.sound.play('knot-opens', { pan: 0.1 });
      await stage.wait(900);
      hand?.ties(undefined);
      await sink(stage, mood, 0.1, 900);
      hand?.rest(true);
    },
    'nobody-comes': async (stage) => {
      hand?.rest(false);
      stage.sound.hush(0, 1.2);
      stage.describe('Nobody answers');
      await stage.wait(3200);
      stage.sound.hush(1, 6);
      hand?.rest(true);
    },
    'hours-pass': async (stage) => {
      letGo();
      stage.sound.hush(0.15, 2);
      await stage.picture.darken(1, 1600);
      await stage.wait(1500);
    },
    /** It is his own hand that does it, as it lies there. Nobody has hold of the cursor now, and there is nothing to be done with it. */
    'finger-writes': async (stage) => {
      await stage.wait(700);
      stage.sound.play('finger-writes', { pan: 0.1 });
      stage.describe('A finger rubs over leather, a stroke, and then another');
      await stage.wait(1500);
      stage.repaint({ arm: 'have' }, slow(stage, 1500));
      await stage.wait(3200);
      stage.repaint({ arm: 'letters' }, slow(stage, 1500));
      await stage.wait(2300);
    },
    'pads-away': async (stage) => {
      stage.sound.play('latch', { pan: 0.5, gain: 0.8 });
      await stage.wait(1300);
      stage.sound.play('pads-round', { pan: 0.4 });
      stage.describe('The latch drops. Soft heavy steps go along the wall, and round the corner, and away');
      await stage.wait(5200);
      stage.sound.hush(1, 4);
    },
    'knot-opens': heard('knot-opens', 'A knot falls open. A rope slides down from a chair', {
      wait: 1700,
      pan: 0.1,
    }),
  };
}
