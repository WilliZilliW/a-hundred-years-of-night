import { newGame, perform, possibleActions } from './rules';
import type { Action, Effect, Flags, GameDef, GameState } from './types';

export interface Exploration<F extends Flags> {
  states: number;
  actions: number;
  /** States from which the goal can no longer be reached. Must be empty. */
  deadEnds: GameState<F>[];
  /** Actions that gave the player no answer at all. Must be empty. */
  silent: { state: GameState<F>; action: Action }[];
  /** The shortest way to the goal. */
  shortest: Action[] | undefined;
  /** Every line of text that was spoken. */
  spoken: Set<string>;
  /** Every cue that was played. */
  cues: Set<string>;
  visited: GameState<F>[];
}

interface Visit<F extends Flags> {
  state: GameState<F>;
  from?: { key: string; action: Action };
  next: Set<string>;
}

/**
 * Tries every action in every order. Varied replies and hints do not count as different states,
 * so rules must never depend on them.
 */
export function explore<F extends Flags>(
  def: GameDef<F>,
  goal: (state: Readonly<GameState<F>>) => boolean,
  limit = 200_000,
): Exploration<F> {
  const first = newGame(def);
  const visits = new Map<string, Visit<F>>();
  const queue: string[] = [];
  const spoken = new Set<string>();
  const cues = new Set<string>();
  const silent: Exploration<F>['silent'] = [];
  let actions = 0;

  const note = (effects: Effect<F>[]) => {
    for (const e of effects) {
      if (e.type === 'say') spoken.add(e.line.text);
      if (e.type === 'cue') cues.add(e.name);
    }
  };
  const add = (state: GameState<F>, from?: Visit<F>['from']) => {
    const key = keyOf(state);
    if (!visits.has(key)) {
      if (visits.size >= limit) throw new Error(`More than ${limit} states`);
      visits.set(key, { state, from, next: new Set() });
      queue.push(key);
    }
    return key;
  };

  note(first.effects);
  add(first.state);
  for (let i = 0; i < queue.length; i++) {
    const key = queue[i] as string;
    const visit = visits.get(key) as Visit<F>;
    for (const action of possibleActions(def, visit.state)) {
      actions++;
      const result = perform(def, visit.state, action);
      if (result.effects.length === 0) silent.push({ state: visit.state, action });
      note(result.effects);
      visit.next.add(add(result.state, { key, action }));
    }
  }

  const good = new Set<string>();
  const before = new Map<string, string[]>();
  for (const [key, visit] of visits) {
    for (const next of visit.next) {
      const known = before.get(next);
      if (known) known.push(key);
      else before.set(next, [key]);
    }
    if (goal(visit.state)) good.add(key);
  }
  const spread = [...good];
  while (spread.length > 0) {
    for (const key of before.get(spread.pop() as string) ?? []) {
      if (!good.has(key)) {
        good.add(key);
        spread.push(key);
      }
    }
  }

  const goalKey = queue.find((key) => goal((visits.get(key) as Visit<F>).state));
  return {
    states: visits.size,
    actions,
    deadEnds: [...visits].filter(([key]) => !good.has(key)).map(([, v]) => v.state),
    silent,
    shortest: goalKey === undefined ? undefined : pathTo(visits, goalKey),
    spoken,
    cues,
    visited: [...visits.values()].map((v) => v.state),
  };
}

function pathTo<F extends Flags>(visits: Map<string, Visit<F>>, key: string): Action[] {
  const path: Action[] = [];
  for (let visit = visits.get(key); visit?.from; visit = visits.get(visit.from.key)) {
    path.unshift(visit.from.action);
  }
  return path;
}

function keyOf<F extends Flags>(state: GameState<F>): string {
  const { view, variant, items, talk, flags } = state;
  // Turns copy the flags in one piece, so they are always in the same order.
  const parts: unknown[] = [view, variant, items.length > 1 ? [...items].sort() : items[0]];
  parts.push(talk?.id, talk?.node);
  for (const name in flags) parts.push(flags[name]);
  return parts.join('|');
}
