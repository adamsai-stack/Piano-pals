import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.js'],
    coverage: {
      provider: 'v8',
      include: ['src/engine/**', 'src/audio/detect/**', 'src/audio/notes.js'],
      reporter: ['text-summary'],
    },
  },
});
