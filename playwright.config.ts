import { defineConfig, devices } from '@playwright/test'

// Runs against an already running UI + API (no webServer: the evaluator starts both).
const reporters: ['list'] | ['list'] | [string, object?][] = [['list']]
if (process.env.PLAYWRIGHT_JSON_OUTPUT_FILE) reporters.push(['json', { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT_FILE }])

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1, // tests share one warehouse
  retries: 0,
  reporter: reporters,
  timeout: 90_000,
  // Hosted free tiers hash passwords on a fraction of a CPU (~2 s per login). The 5 s live-update
  // requirement keeps its own explicit timeout in access.spec.ts.
  expect: { timeout: 15_000 },
  use: {
    baseURL: process.env.UI_BASE_URL || process.env.BASE_URL || 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
