import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { type Index, RoomArt } from '../src/game/room-art';

type Sight = { view: string; time: 'now'; door?: string };
const index: Index = { 'room-now': { parts: { door: { open: [10, 20, 30, 40] } } } };

/** Files that come only when they are let through. */
let arrive = () => {};
beforeEach(() => {
  const line = new Promise<void>((done) => {
    arrive = done;
  });
  vi.stubGlobal('fetch', async () => {
    await line;
    return { json: async () => index };
  });
  vi.stubGlobal(
    'Image',
    class {
      src = '';
      decode = () => line;
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const room = () => new RoomArt<Sight>('study', ({ door }) => (door ? [['door', door]] : []), ['still']);

it('has the whole picture even if it was asked for before its files were here', async () => {
  const art = room();
  const loaded = art.load();
  const early = art.paint({ view: 'room', time: 'now', door: 'open' });
  arrive();
  await loaded;
  const late = art.paint({ view: 'room', time: 'now', door: 'open' });
  expect(early.passes.still).toHaveLength(2);
  expect(early.key).toBe(late.key);
  expect(early.key).toContain('door-open');
});
