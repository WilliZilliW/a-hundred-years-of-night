import type { Cue, Stage } from '../../engine/play';
import type { StudyFlags } from './state';

type S = Stage<StudyFlags>;

const sound =
  (text: string, ms = 500): Cue<StudyFlags> =>
  async (stage) => {
    stage.describe(text);
    await stage.wait(ms);
  };

async function shake(stage: S, strength: number, ms: number): Promise<void> {
  if (stage.settings.stillCamera || stage.settings.soft) return;
  await stage.picture.tween(ms, (t) => {
    const fade = (1 - t) * strength;
    stage.root.style.transform = `translate(${Math.sin(t * 40) * fade}px, ${Math.cos(t * 33) * fade}px)`;
    if (t === 1) stage.root.style.transform = '';
  });
}

/** A change of time after the first one. About a second, and a click shortens it. */
const change =
  (text: string): Cue<StudyFlags> =>
  async (stage) => {
    stage.describe(text);
    await stage.picture.darken(0.85, 350);
    await stage.wait(450);
  };

export const cues: Record<string, Cue<StudyFlags>> = {
  latch: sound('The latch of the garden door lifts, and drops', 900),
  bend: sound('No sound at all', 1200),
  'clock-stops': sound('The ticking stops', 900),
  'clock-runs': async (stage) => {
    stage.describe('The clock ticks faster and faster, until it is one long sound');
    for (let day = 0; day < 4 && !stage.skipped; day++) {
      await stage.picture.darken(0.75, 450);
      await stage.picture.darken(0.15, 450);
    }
    await stage.picture.darken(1, 500);
    await stage.wait(700);
  },
  'stone-falls': sound('A stone drops on the floor', 700),
  rust: sound('Rust, trickling', 500),
  'clock-to-before': change('The clock whirrs backwards'),
  'clock-to-now': change('The clock whirrs'),
  'clock-to-later': change('The clock whirrs forwards'),
  creak: sound('Wood creaks', 700),
  'door-leans': sound('Wood creaks', 300),
  'chair-slides': sound('Chair legs scrape over stone', 600),
  blind: sound('The blind runs down', 400),
  'wall-groans': sound('The wall groans. Dust falls', 600),
  'lift-stone': sound('Stone scrapes on stone', 400),
  'set-stone': sound('Stone settles into wet mortar', 600),
  'pull-stone': sound('Stone scrapes on stone', 500),
  'take-key': sound('Paper rustles', 400),
  locked: sound('A lock that does not turn', 300),
  unlock: sound('A lock turns', 700),
  'take-planks': sound('Wood knocks on wood', 500),
  'props-skid': sound('Iron skids over stone', 700),
  boards: sound('Boards knock into place', 700),
  prop: sound('Iron bites on stone', 600),
  'bolts-drawn': sound('Three bolts are drawn', 900),
  blackout: async (stage) => {
    await stage.picture.darken(1, 60);
    await stage.wait(1500);
  },
  wake: async (stage) => {
    await stage.picture.darken(0, 1600);
  },
  steps: async (stage) => {
    stage.describe('Steps come along the passage, and stop');
    await stage.wait(1800);
  },
  'steps-away': sound('Steps go away up the stairs', 900),
  'inner-door-opens': sound('The old door opens', 700),
  scare: async (stage) => {
    stage.describe('Glass breaks');
    await shake(stage, 14, 500);
    await stage.wait(900);
  },
  'long-push': async (stage) => {
    stage.describe('The door groans, for a long time');
    await stage.wait(1800);
  },
  leaves: sound('Heavy steps go away over grass', 1500),
  write: sound('A pen scratches on paper', 900),
};
