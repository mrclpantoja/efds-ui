import { preset } from '@efds-ui/vitest-config';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [vue()],
  test: { ...preset.test, setupFiles: [...preset.test.setupFiles, './src/test-utils/setup.ts'] },
});
