import { defineConfig, devices } from "@playwright/test";

// Configurable so local runs never collide with other dev servers (default 4173).
const port = Number(process.env.E2E_PORT || 4173);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [
    // Keep a current Android profile available for local mobile regression runs.
    // CI intentionally runs the deterministic desktop project (see workflow).
    { name: "mobile-chromium", use: { ...devices["Pixel 10"], hasTouch: false } },
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    // CI serves the already-built artifact so Vite dependency optimization or
    // HMR cannot reload the page while a modal interaction is in progress.
    command: process.env.CI
      ? `npx vite preview --host 127.0.0.1 --port ${port}`
      : `npx vite --host 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
