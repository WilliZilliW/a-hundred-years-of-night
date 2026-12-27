// What the engine and the tools load for this game.
import type { CustomCommands, Layout } from '@quest-n-click/engine/content';
import type { Minigame } from '@quest-n-click/engine/minigames';
import type { AssetManifest } from '@quest-n-click/engine/player';
import manifestJson from './assets.gen.json';
import { game } from './game';

export { game };

// One file per room, written by `tools/layout.mjs`. Outside Vite, the tools read the files themselves.
export const layouts: Record<string, Layout> = {};
export const locales: Record<string, Record<string, string>> = {};
if (import.meta.env) {
  const files = import.meta.glob('./layout/*.json', { eager: true, import: 'default' });
  for (const [path, file] of Object.entries(files))
    layouts[path.replace(/^.*\/|\.json$/g, '')] = file as Layout;
  if (typeof document !== 'undefined') void import('./theme.css');
}

export const manifest = manifestJson as unknown as AssetManifest;
export const minigames: Record<string, Minigame> = {};
export const extraImages: string[] = [];

/** Not in the tool's documented interface: the way its own mouse and keyboard hand over what the player does. */
interface Hands {
  intent?(what: { kind: 'act'; verb: string; target: string }): Promise<void>;
}

export const commands: CustomCommands = {
  /**
   * Opens the diary again after a hint. It has to wait until the choice that asked for it has ended. If a new
   * version of the tool takes this way out, the diary stays closed until it is clicked, and nothing else is lost.
   */
  'open-diary': {
    pure: true,
    run: ({ ui }) => {
      const hands = ui as unknown as Hands;
      let tries = 20;
      const open = () => {
        if (document.querySelector('.choicescreen') || !tries--) return;
        void hands.intent?.({ kind: 'act', verb: 'use', target: 'journal' });
        setTimeout(open, 40);
      };
      setTimeout(open, 0);
    },
  },
  /** Pictures follow the facts only when an action ends. This makes them follow at once, in the middle of one. */
  'look-again': {
    pure: true,
    run: ({ ui, state }) => ui.inventory(state.inventory, state.used),
  },
};
