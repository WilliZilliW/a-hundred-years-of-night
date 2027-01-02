import { newGame, perform } from '../src/engine/core/rules';
import type { GameState } from '../src/engine/core/types';
import { house } from '../src/game/rules';
import type { HouseFlags } from '../src/game/state';

/** What lies between a new game and the first page: a stone, another stone, and a book. */
export const FINDING = ['stone-above', 'stone-below', 'ruin-find'] as const;

/** The first page has been opened, and it is ten past two in the morning. */
export const tonight = (): GameState<HouseFlags> =>
  FINDING.reduce(
    (state, hotspot) => perform(house, state, { type: 'click', hotspot }).state,
    newGame(house).state,
  );
