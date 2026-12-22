import { defineConfig } from 'vitest/config';

// Local config so vitest does not pick up the game client's config one level up.
export default defineConfig({
  test: {
    root: __dirname,
    include: ['test/**/*.test.ts'],
    environment: 'node',
  },
});
