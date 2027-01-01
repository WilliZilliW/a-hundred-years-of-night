import type { State, Time } from '../state';
import type { ViewId } from './layout';
import { crept, fallen, grown, hung } from './state';

/** What can be seen upstairs, as plain facts. A part that is not in the picture of a time is left out. */
export interface Sight {
  view: ViewId;
  time: Time;
  /** `eyes`: two lights in the leaves. `torn`: the pipe has gone, and has taken the leaves with it. */
  window?: 'glass' | 'leaves' | 'eyes' | 'torn' | 'broken' | 'stems';
  /** The rose in its sack. `bare`: it has gone, and the box beside it too. */
  sack?: boolean | 'bare';
  /** The bell-hanger's box, with the bell in it. */
  box?: boolean;
  /** Her candle ends on the window-sill. */
  ends?: boolean;
  trench?: 'open' | 'rose';
  pipe?: 'firm' | 'loose' | 'gone' | 'irons' | 'thicket';
  word?: 'corner' | 'door';
  lump?: boolean;
  /** Which stone has crept out. A hundred years on it has gone. */
  coping?: 'corner' | 'door' | 'gap';
}

export function sightOf(state: State): Sight {
  const { flags } = state;
  const view = state.view as ViewId;
  const time = state.variant as Time;
  if (time === 'before')
    return {
      view,
      time,
      sack: flags.rose !== 'sack' && flags.bell !== 'box' ? 'bare' : flags.rose === 'sack',
      box: flags.bell === 'box',
      trench: grown(flags) ? 'rose' : 'open',
      word: flags.word,
      lump: flags.lump !== 'carried',
    };
  if (time === 'later')
    return {
      view,
      time,
      window: grown(flags) ? 'stems' : 'broken',
      pipe: grown(flags) ? 'thicket' : 'irons',
      coping: crept(flags) ? 'door' : 'corner',
    };
  const down = fallen(flags);
  return {
    view,
    time,
    window: !grown(flags) ? 'glass' : down ? 'torn' : flags.night === 'climb' ? 'eyes' : 'leaves',
    sack: flags.rose === 'sack',
    ends: hung(flags),
    pipe: !grown(flags) ? 'firm' : down ? 'gone' : 'loose',
    coping: !crept(flags) ? 'corner' : flags.night === 'none' || flags.night === 'push' ? 'door' : 'gap',
  };
}

/** Parts from far to near. What stands in front is drawn last. */
const ORDER = ['window', 'ends', 'sack', 'box', 'trench', 'pipe', 'coping', 'word', 'lump'] as const;

export function partsOf(sight: Sight): [part: string, value: string][] {
  return ORDER.filter((part) => sight[part] !== undefined).map((part) => [part, String(sight[part])]);
}
