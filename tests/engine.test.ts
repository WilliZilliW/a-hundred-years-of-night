import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/** The engine has tests of its own. This is what only this game can know: that nothing of it has got in there. */
describe('the engine knows nothing about this game', () => {
  const root = resolve(import.meta.dirname, '../src/engine');
  const files = ['core', 'view', 'tests', 'tools', 'play.ts', 'engine.css'].flatMap((part) =>
    part.includes('.')
      ? [part]
      : readdirSync(join(root, part), { recursive: true, encoding: 'utf8' })
          .filter((f) => /\.(ts|css|mjs|html)$/.test(f))
          .map((f) => join(part, f)),
  );

  it('has files to check', () => expect(files.length).toBeGreaterThan(20));

  it.each(files)('%s has no words from this story', (file) => {
    const text = readFileSync(join(root, file), 'utf8').toLowerCase();
    for (const word of [
      ...['candle', 'garden', 'plank', 'pendulum', 'cabinet', 'hundred', 'house'],
      ...['diary', 'hester', 'argus', 'kitchen', 'buttery'],
    ])
      expect(text).not.toContain(word);
  });
});
