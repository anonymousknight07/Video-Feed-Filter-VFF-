import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node', // adapter/pipeline tests opt in to jsdom with a docblock
    include: ['tests/**/*.test.ts'],
  },
});
