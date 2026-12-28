import { basinStands } from '../cellar/above';
import { sealed } from '../cellar/state';
import type { State, Time } from '../state';
import type { ViewId } from './layout';
import { leaded, wished } from './state';

/** What can be seen in the kitchen, as plain facts. A part that is not in the picture of a time is left out. */
export interface Sight {
  view: ViewId;
  time: Time;
  /** The wall by the hearth: what is written there, and whether it can be seen. */
  wall: 'bare' | 'mine' | 'white' | 'framed' | 'lines' | 'answered' | 'twelfth';
  /** The buttery door. While she is in there the dog lies in front of it, and there is light under it. */
  door?: 'shut' | 'seated' | 'closed' | 'barred' | 'burst' | 'standing';
  bolts?: 'drawn' | 'home';
  /** The old window that the builders took out. */
  window?: 'leaded' | 'sagged';
  /** The middle bar of the window in the buttery. */
  bar?: 'wedged' | 'leaded' | 'fallen' | 'held';
  pencil?: boolean;
  ladle?: boolean;
  chair?: 'empty' | 'hester' | 'one' | 'two';
  /** How many cups there are. */
  table?: 'one' | 'two';
  plate?: boolean;
  /** The builders' point and mallet on the boards. */
  point?: boolean;
  /** The basin on the floor. A hundred years on there are rings in the dust in it. */
  basin?: 'none' | 'rings' | 'still' | 'dry';
}

export function sightOf(state: State): Sight {
  const { flags } = state;
  const view = state.view as ViewId;
  const time = state.variant as Time;

  if (time === 'before')
    return {
      view,
      time,
      wall: wished(flags) ? 'mine' : 'bare',
      bar: leaded(flags) ? 'leaded' : 'wedged',
      window: flags.lead === 'window' ? 'leaded' : 'sagged',
      pencil: flags.pencil === 'ledge',
      ladle: flags.ladle === 'slab',
      point: flags.chisel !== 'carried',
    };

  if (time === 'later')
    return {
      view,
      time,
      wall: !wished(flags) ? 'lines' : flags.hesterOut ? 'twelfth' : 'answered',
      door: leaded(flags) ? 'standing' : 'burst',
      bar: leaded(flags) ? 'held' : 'fallen',
      chair: flags.hesterOut ? 'two' : 'one',
      plate: !flags.plateFell,
      basin: basinStands(state) ? 'dry' : 'none',
    };

  return {
    view,
    time,
    wall: wished(flags) ? 'framed' : 'white',
    door: flags.barred ? 'barred' : flags.hesterOut ? 'closed' : leaded(flags) ? 'seated' : 'shut',
    bolts: flags.bolted ? 'home' : 'drawn',
    chair: flags.hesterOut ? 'hester' : 'empty',
    table: flags.hesterOut ? 'two' : 'one',
    basin: !basinStands(state) ? 'none' : sealed(flags) ? 'still' : 'rings',
  };
}

/** Parts from far to near. What stands in front is drawn last. */
const ORDER = [
  'wall',
  'door',
  'bolts',
  'window',
  'bar',
  'pencil',
  'ladle',
  'plate',
  'chair',
  'basin',
  'table',
  'point',
] as const;

export function partsOf(sight: Sight): [part: string, value: string][] {
  return ORDER.filter((part) => sight[part] !== undefined).map((part) => [part, String(sight[part])]);
}
