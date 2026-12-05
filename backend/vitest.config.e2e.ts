import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Tests wipe their database, so it is always the separate test one.
    env: { DB_NAME: 'esoft_test', SMTP_HOST: '', JWT_SECRET: 'e2e-test-secret' },
    hookTimeout: 30_000,
    testTimeout: 30_000,
  },
});
