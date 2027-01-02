import type { State } from '../state';
import { ageOf } from './state';

/** What can be seen while the years run, as plain facts. The name of the view says which age of the room it is. */
export type Sight = {
  view: string;
  time: 'now';
  /** Only what is different from the whole picture of that age. */
  cones?: 'one';
  line?: 'wire' | 'ring';
  wire?: 'gone';
  mirror?: 'wiped';
  dog?: 'dust';
  bell?: 'free';
  scissors?: 'gone';
};

/** In this year the dog has been dead for a long time. */
export const GONE = 4;

export function sightOf({ view, flags }: State): Sight {
  if (flags.run === 'held') return { view: `${view}end`, time: 'now' };
  if (view === 'runkitchen')
    return {
      view: `runkitchen${flags.years <= 3 ? 1 : 2}`,
      time: 'now',
      ...(flags.wireEnd === 'free' && { bell: 'free' }),
      ...(flags.scissors === 'taken' && { scissors: 'gone' }),
    };
  const age = ageOf(flags);
  const broken = age >= 3;
  return {
    view: `${view}${age}`,
    time: 'now',
    ...(broken && {
      ...(flags.weight === 'taken' && { cones: 'one' }),
      ...((flags.hung === 'wire' || flags.hung === 'ring') && { line: flags.hung }),
    }),
    ...(view === 'run' && {
      ...(broken && flags.bellWire === 'taken' && { wire: 'gone' }),
      ...(age >= 2 && age <= 4 && flags.glass === 'wiped' && { mirror: 'wiped' }),
      ...(age === 2 && flags.years >= GONE && { dog: 'dust' }),
    }),
  };
}

/** Parts from far to near. What stands in front is drawn last. */
const ORDER = [
  'cones',
  'line',
  'wire',
  'mirror',
  'dog',
  'bell',
  'scissors',
] as const satisfies (keyof Sight)[];

export const partsOf = (sight: Sight): [part: string, value: string][] =>
  ORDER.flatMap((part) => {
    const value = sight[part];
    return value ? [[part, value] as [string, string]] : [];
  });
