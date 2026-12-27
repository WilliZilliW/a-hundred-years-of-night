/** The night can always be finished, and a saved game reads back as it was written. */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Engine, FakePresenter, MemoryStore, parseSave, saveEnvelope, solve } from '@quest-n-click/engine/testing';
import { describe, expect, it } from 'vitest';
import { commands, game, layouts } from '..';

const started = performance.now();

describe('the night', () => {
  it('can be finished', async () => {
    const result = await solve(game, layouts, { mode: 'witness', commands, maxStates: 200_000 });
    expect(result.status).toBe('solved');
  }, 60_000);

  /** Goes through every night that there can be, so it takes minutes: `npm run prove`. */
  it.runIf(process.env.PROVE)(
    'can be finished from everywhere, whatever has been done before',
    async () => {
      const result = await solve(game, layouts, {
        mode: 'prove',
        commands,
        maxStates: 3_000_000,
        workers: 'auto',
        gameModule: fileURLToPath(new URL('../index.ts', import.meta.url)),
      });
      writeFileSync(
        fileURLToPath(new URL('../../.cache/proof.txt', import.meta.url)),
        `${result.status}: ${result.states} states, ${Math.round((performance.now() - started) / 1000)} s\n`,
      );
      expect(result.status).toBe('solved');
    },
    1_800_000,
  );

  it('reads its save back as it was written', async () => {
    const engine = new Engine(game, layouts, new FakePresenter(), new MemoryStore(), { commands });
    await engine.newGame();
    await engine.act({ verb: 'use', a: 'right-wall' });
    expect(parseSave(game, saveEnvelope(game, engine.state))).toEqual(engine.state);
  });
});
