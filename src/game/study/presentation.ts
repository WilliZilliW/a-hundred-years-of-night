import type { Art, Presentation } from '../../engine/play';
import type { Look } from '../../engine/view/picture';
import { AgedArt, StudyArt } from './art';
import { createCues } from './cues';
import { journal } from './journal';
import { ageingLook, bareLook, LightUniforms, oilLook, photographLook } from './looks';
import { Mood } from './mood';
import { type Sight, sightOf } from './sight';
import { loops, sounds } from './sounds';
import { lost, type StudyFlags } from './state';

const icon = (id: string) => `${import.meta.env.BASE_URL}art/study/icons/${id}.webp`;

// All but the paintings are made from the same files.
const [painted, plain] = [new StudyArt('oil'), new StudyArt('plain')];

const mood = new Mood();
const light = new LightUniforms(mood, (view, time) => painted.swing(view, time) ?? plain.swing(view, time));

const art = (look: Look, pictures: Pick<StudyArt, 'load' | 'paint'>): Art<StudyFlags> => ({
  look,
  load: (progress) => pictures.load(progress),
  paint: (state, changes) => pictures.paint({ ...sightOf(state), ...(changes as Partial<Sight>) }),
});

export const presentation: Presentation<StudyFlags> = {
  title: 'A Hundred Years of Night',
  tagline: 'A diary, a house, and one long night. First scene: the study.',
  warnings: [
    'This is a horror game. It has dread, darkness, sudden sounds and one sudden sight. There are no bright flashes.',
    'If you would rather not be startled, turn on \u201cGentler scares\u201d. You lose nothing of the story.',
  ],
  startLabel: 'Open the diary',
  continueLabel: 'Go on reading',
  arts: [
    art(oilLook(light), painted),
    art(ageingLook(light), new AgedArt(painted)),
    art(photographLook(light), plain),
    art(bareLook(light), plain),
  ],
  icons: { key: icon('key'), stop: icon('stop'), planks: icon('planks') },
  sounds,
  loops,
  cues: createCues(mood),
  follow: (state) => light.follow(state),
  // The first sight of the empty house comes slowly out of the dark.
  arrival: (from, to) => (from.variant === 'now' && lost(to) ? 2600 : undefined),
  journal,
  hintsTitle: 'In the margin',
  hintsIntro: 'Somebody has been writing here. The hand is not his. Ask, and there is a little more of it.',
};
