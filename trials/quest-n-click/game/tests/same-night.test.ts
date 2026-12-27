/**
 * The trial and our own game have to be the same night. This plays the same random actions in both, and compares
 * what can be clicked, every line that is said, every fact, and what is carried.
 */
import { Engine, FakePresenter, MemoryStore } from '@quest-n-click/engine/testing';
import { describe, expect, it } from 'vitest';
import { hotspotsFor, newGame, perform, possibleActions } from '../../../../src/engine/core/rules';
import type { Action, Effect } from '../../../../src/engine/core/types';
import { study } from '../../../../src/game/study/rules';
import { START, type StudyFlags } from '../../../../src/game/study/state';
import { commands, game, layouts } from '..';

/** Random, but the same every time. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const said = (effects: Effect<StudyFlags>[]) => effects.flatMap((e) => (e.type === 'say' ? [e.line.text] : []));

async function begin() {
  const ui = new FakePresenter();
  ui.picks = [0];
  const engine = new Engine(game, layouts, ui, new MemoryStore(), { commands });
  await engine.newGame();
  let read = 0;
  return {
    engine,
    ui,
    /** Everything said since the last time. */
    lines: () => {
      const fresh = ui.log.slice(read).filter((l) => l.startsWith('writer: '));
      read = ui.log.length;
      return fresh.map((l) => l.slice('writer: '.length));
    },
    facts: () =>
      Object.fromEntries(Object.entries(START).map(([k, none]) => [k, engine.state.flags[k] ?? none])),
    spots: () => {
      const room = engine.room();
      return Object.keys(room.hotspots ?? {}).filter((id) => engine.visible(id, room));
    },
  };
}

/** In the trial a thing in the room and a thing in the hand can not have the same name. */
const itemName = (id: string) => (id === 'planks' ? 'timber' : id);

type Trial = Awaited<ReturnType<typeof begin>>;

async function doSame({ engine, ui }: Trial, action: Action) {
  if (action.type === 'click') await engine.act({ verb: 'use', a: action.hotspot });
  else if (action.type === 'use') await engine.act({ verb: 'use', a: itemName(action.item), b: action.hotspot });
  else if (action.type === 'look') await engine.act({ verb: 'look', a: itemName(action.item) });
  else if (action.type === 'do' && action.name === 'back') await engine.act({ verb: 'use', a: 'back' });
  else if (action.type === 'do') {
    // Writing the page is the first thing that the diary offers when the door holds.
    ui.picks = [0, 0];
    await engine.act({ verb: 'use', a: 'journal' });
  }
}

const seen = { actions: 0, ends: 0, lines: new Set<string>(), spots: new Set<string>() };

async function playBoth(seed: number, steps: number) {
  const next = random(seed);
  const trial = await begin();
  let ours = newGame(study);
  const path: string[] = [];
  const compare = () => {
    const where = `seed ${seed}: ${path.slice(-6).join(' > ')}`;
    const { view, variant, flags, items } = ours.state;
    expect(trial.lines(), where).toEqual(said(ours.effects));
    expect(trial.engine.state.room, where).toBe(`${view}-${variant}`);
    expect(trial.facts(), where).toEqual(flags);
    expect(trial.engine.state.inventory.filter((i) => i !== 'journal').sort(), where).toEqual(items.map(itemName).sort());
    if (flags.written) return;
    const spots = hotspotsFor(study, ours.state).map((h) => h.id);
    expect(trial.spots().filter((id) => id !== 'back').sort(), where).toEqual([...spots].sort());
    expect(trial.spots().includes('back'), where).toBe(view !== 'room');
    for (const line of said(ours.effects)) seen.lines.add(line);
    for (const id of spots) seen.spots.add(`${view}-${variant}.${id}`);
  };
  compare();
  for (let i = 0; i < steps && !ours.state.flags.written; i++) {
    const actions = possibleActions(study, ours.state);
    // Carried things have so many replies that they would drown the rest.
    const kinds = actions.filter((a) => a.type !== 'use' || next() < 0.3);
    const list = kinds.length ? kinds : actions;
    const action = list[Math.floor(next() * list.length)] as Action;
    path.push(JSON.stringify(action));
    ours = perform(study, ours.state, action);
    await doSame(trial, action);
    seen.actions++;
    compare();
  }
  if (ours.state.flags.written) seen.ends++;
}

describe('the trial and our own game', () => {
  it('say and do the same, whatever is done and in whatever order', async () => {
    for (let seed = 1; seed <= 40; seed++) await playBoth(seed, 4000);
    console.log(
      `${seen.actions} actions, ${seen.ends} nights to the end, ${seen.lines.size} lines, ${seen.spots.size} places`,
    );
    expect(seen.ends).toBeGreaterThan(20);
  }, 60_000);
});
