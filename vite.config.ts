import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths, so the build works in any folder (itch.io, GitHub Pages).
  base: './',
  build: {
    target: 'es2022',
    // Phaser alone is larger than the default warning limit.
    chunkSizeWarningLimit: 1800,
  },
});
