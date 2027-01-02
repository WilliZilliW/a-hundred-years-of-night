import type { State, Time } from '../state';
import type { ViewId } from './layout';
import { forced } from './state';

/**
 * What can be seen, as plain facts. Every kind of art draws from these and never from the rules, so
 * the looks and the consequence table can not drift apart.
 */
export interface Sight {
  view: ViewId;
  time: Time;
  /**
   * `shut0`-`shut4` is how far it has bent, `boards0`-`boards2` the boards and that many props. `bare0`-`bare3`: all of that
   * stands against the wall, and so many of the bolts have been drawn. The last of them only three parts of the way. `taken0`, `taken1`: the boards, and
   * that many props, because the others have gone to another door.
   */
  door:
    | 'opening'
    | 'shut0'
    | 'shut1'
    | 'shut2'
    | 'shut3'
    | 'shut4'
    | 'boards0'
    | 'boards1'
    | 'boards2'
    | 'bare0'
    | 'bare1'
    | 'bare2'
    | 'bare3'
    | 'taken0'
    | 'taken1'
    | 'fallen'
    | 'tilted'
    | 'standing'
    | 'forced';
  floor: 'plain' | 'mortar' | 'stop';
  /** The dressed stone lying about, before it is wanted. */
  looseStone: boolean;
  wall: 'marked' | 'packet' | 'plain' | 'blank' | 'crack' | 'key' | 'stain' | 'hollow';
  cabinet: 'niche' | 'shut' | 'full' | 'empty' | 'fallen' | 'shoes' | 'bare';
  /** The hands show the time until the clock runs away. After that they lie on the mark of the time. */
  dial: 'mark' | 'tenPastTwo';
  blind: 0 | 1 | 2 | 3;
  /** It is left out of the picture wherever it can swing, and drawn by the look. Before, a sheet hangs over it. */
  pendulum: 'hanging' | 'away' | 'awayHeld';
  rug: 'flat' | 'hollow';
  plate: boolean;
  /** Hester's goose fat, on the floor by the garden door. */
  pot?: boolean;
  /** Argus, in the night in which the room goes away. He does not. And then what there is left of him. */
  dog?: 'rug' | 'door' | 'dust';
  /** In the last night one sees him. And her, if she has stayed. And how many props stand at the old door. */
  him?: 'sits';
  her?: 'sits';
  old?: 1 | 2;
  /** What lies on the trestle beside the tea: the lock of the cabinet with its key, or without it. */
  goods?: 'lock' | 'lone';
  /** Her novel, on the third shelf. */
  novel?: boolean;
  /** `dark`, `near` and `face` are only ever shown for a moment, by a cue. */
  sideWindow: 'clean' | 'lights' | 'dark' | 'near' | 'face' | 'broken' | 'dirty' | 'dirtyBroken';
  /** Daylight behind the blind, while the clock runs away. */
  sky: 'night' | 'day';
}

/** What his hands do to the garden door in his sleep, one thing after another. */
const UNDONE = [undefined, 'boards1', 'boards0', 'bare0', 'bare1', 'bare2', 'bare3'] as const;

export function sightOf(state: State): Sight {
  const { flags } = state;
  const time = state.variant as Time;
  const held = flags.braced === 3;
  const stop = flags.stop === 'set';
  const base = {
    view: state.view as ViewId,
    time,
    dial: 'mark',
    blind: 0,
    rug: 'flat',
    plate: false,
    looseStone: false,
    sky: 'night',
  } as const;

  // The same noon, and he has not been there yet.
  if (time === 'before' && flags.chapter === 11)
    return {
      ...base,
      pendulum: 'hanging',
      door: 'opening',
      floor: 'mortar',
      looseStone: true,
      wall:
        flags.blankStone === 'out'
          ? flags.leaf === 'wall'
            ? 'packet'
            : 'plain'
          : flags.flameCut
            ? 'marked'
            : 'blank',
      cabinet: 'niche',
      sideWindow: 'clean',
      goods: flags.leaf === 'book' || flags.leaf === 'carried' ? 'lock' : 'lone',
    };

  if (time === 'before')
    return {
      ...base,
      pendulum: 'hanging',
      door: 'opening',
      floor: stop ? 'stop' : 'mortar',
      looseStone: flags.stop === 'loose',
      wall: flags.keyStone === 'in' ? 'marked' : flags.keyStone === 'out' ? 'packet' : 'plain',
      cabinet: 'niche',
      sideWindow: 'clean',
    };

  if (time === 'later')
    return {
      ...base,
      pendulum: held ? 'awayHeld' : 'away',
      door: forced(flags) ? 'forced' : held ? 'standing' : stop ? 'tilted' : 'fallen',
      floor: stop ? 'stop' : 'plain',
      wall: flags.keyStone === 'empty' ? 'hollow' : flags.rust ? 'stain' : 'key',
      cabinet: flags.planks !== 'inside' ? 'bare' : flags.cabinetOpen ? 'shoes' : 'fallen',
      sideWindow: held ? 'dirtyBroken' : 'dirty',
    };

  return {
    ...base,
    pendulum: 'away',
    door:
      UNDONE[flags.undone] ??
      (flags.taken > 0 ? (`taken${2 - flags.taken}` as Sight['door']) : undefined) ??
      (flags.braced > 0
        ? (`boards${flags.braced - 1}` as Sight['door'])
        : (`shut${Math.min(flags.pressure, 4)}` as Sight['door'])),
    floor: stop ? 'stop' : 'plain',
    wall: flags.keyStone === 'empty' ? 'crack' : 'plain',
    cabinet: !flags.cabinetOpen ? 'shut' : flags.planks === 'inside' ? 'full' : 'empty',
    dial: flags.ran ? 'mark' : 'tenPastTwo',
    // Hester has been down, and has looked at the weather.
    blind: flags.chapter === 7 && flags.mist === 'home' ? 1 : flags.blind,
    // The next evening the dog has gone downstairs, and so has the plate.
    rug: flags.returned && flags.chapter === 1 ? 'hollow' : 'flat',
    plate: flags.alarm === 'opened' && flags.chapter === 1,
    ...(flags.chapter === 6 && flags.fat === 'study' && { pot: true }),
    ...(flags.chapter === 7 && {
      dog: flags.mist === 'rising' && flags.well !== 'none' ? 'door' : 'rug',
      ...(flags.mist === 'rising' && { novel: true }),
    }),
    ...(flags.chapter === 8 && { dog: 'rug' }),
    ...(flags.chapter >= 9 && { dog: 'dust' }),
    ...(flags.chapter === 11 && {
      him: 'sits',
      ...(flags.herPlace === 'fire' && { her: 'sits' }),
      ...(flags.oldDoor > 0 && { old: flags.oldDoor as 1 | 2 }),
    }),
    // She had a new pane put in while he was ill. And in the end whoever it is has come down from there.
    sideWindow: flags.chapter >= 9 ? 'dark' : held && flags.chapter < 7 ? 'broken' : 'lights',
  };
}

/** Parts from far to near. What stands in front is drawn last. */
const ORDER = [
  'dial',
  'blind',
  'looseStone',
  'cabinet',
  'wall',
  'sideWindow',
  'door',
  'floor',
  'rug',
  'plate',
  'pot',
  'novel',
  'goods',
  'old',
  'dog',
  'her',
  'him',
  'pendulum',
] as const satisfies (keyof Sight)[];
const ORDER_LATER = ['door', 'cabinet', 'wall', 'pendulum'] as const satisfies (keyof Sight)[];

/** Which parts have to be drawn over the whole picture. */
export function partsOf(sight: Sight): [part: string, value: string][] {
  const { door, time } = sight;
  if (time === 'later' && (door === 'standing' || door === 'forced'))
    return [
      ['door', door],
      ['pendulum', sight.pendulum],
    ];
  const braced = ['boards', 'bare', 'taken'].some((kind) => door.startsWith(kind));
  return (time === 'later' ? ORDER_LATER : ORDER)
    .filter((part) => sight[part] !== undefined && !(braced && (part === 'floor' || part === 'wall')))
    .map((part) => [part, String(sight[part])]);
}
