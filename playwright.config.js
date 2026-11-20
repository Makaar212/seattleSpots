import { defineConfig, devices } from "@playwright/test";
import { loadEnv } from "vite";

// Make VITE_SUPABASE_* and the E2E_USER_* test accounts from .env available to the tests.
Object.assign(process.env, loadEnv("development", process.cwd(), ["VITE_", "E2E_"]));

const PORT = 5174;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
