import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.spec.ts'],
    setupFiles: ['./test/vitest.setup.ts'],
    // All spec files migrate the same shared test database on beforeAll; running files in
    // parallel races Postgres's internal migration bookkeeping (duplicate-key errors on
    // concurrent schema/namespace creation). Serialize file execution instead.
    fileParallelism: false,
  },
})
