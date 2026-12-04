import { defineConfig, devices } from "@playwright/test";
import { loadEnv } from "vite";

// Make VITE_SUPABASE_* and the E2E_USER_* test accounts from .env available to the tests.
Object.assign(process.env, loadEnv("development", process.cwd(), ["VITE_", "E2E_"]));

const PORT = 5174;

// SMOKE_URL points the read-only smoke tests at a deployed site instead of a
// local dev server (see e2e/smoke.spec.js).
const SMOKE_URL = process.env.SMOKE_URL;

export default defineConfig({
  testDir: "./e2e",
  testMatch: SMOKE_URL ? "smoke.spec.js" : undefined,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: SMOKE_URL ?? `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: SMOKE_URL
    ? undefined
    : {
        command: `npm run dev -- --port ${PORT} --strictPort`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
