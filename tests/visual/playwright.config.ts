import { defineConfig, devices } from "@playwright/test";
import path from "node:path";

const repoRoot = path.resolve(__dirname, "../..");
const defaultApiPort = 20_000 + Math.floor(Math.random() * 20_000);
const defaultWebPort = defaultApiPort + 1;

process.env.VALUE_TRAK_API_URL ??= `http://127.0.0.1:${defaultApiPort}`;
process.env.VALUE_TRAK_WEB_URL ??= `http://127.0.0.1:${defaultWebPort}`;

const apiUrl = process.env.VALUE_TRAK_API_URL;
const webUrl = process.env.VALUE_TRAK_WEB_URL;
const skipWebServer = process.env.PLAYWRIGHT_SKIP_WEBSERVER === "1";
const reuseExistingServer = process.env.PLAYWRIGHT_REUSE_SERVER === "1";
const visualRunId =
  process.env.PLAYWRIGHT_VISUAL_RUN_ID ??
  `${new Date().toISOString().replace(/[:.]/g, "-")}-${process.pid}`;
process.env.PLAYWRIGHT_VISUAL_RUN_ID = visualRunId;
const visualServerStateDir =
  process.env.VALUE_TRAK_VISUAL_STATE_DIR ??
  path.resolve(repoRoot, "test-results/visual-server", visualRunId);
process.env.VALUE_TRAK_VISUAL_STATE_DIR = visualServerStateDir;

export default defineConfig({
  testDir: __dirname,
  testMatch: /.*\.visual\.spec\.ts/,
  globalTeardown: path.resolve(__dirname, "visual-global-teardown.ts"),
  timeout: 90_000,
  expect: {
    timeout: 15_000,
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.025,
      threshold: 0.22,
    },
  },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ["list"],
    [
      "html",
      {
        outputFolder: path.resolve(
          __dirname,
          "../../test-results/visual-report",
        ),
        open: "never",
      },
    ],
  ],
  outputDir: path.resolve(__dirname, "../../test-results/visual", visualRunId),
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  use: {
    baseURL: webUrl,
    viewport: { width: 1440, height: 920 },
    colorScheme: "light",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
  },
  webServer: skipWebServer
    ? undefined
    : {
        command: "node scripts/start-visual-webserver.mjs",
        cwd: repoRoot,
        env: {
          ...process.env,
          VALUE_TRAK_API_URL: apiUrl,
          VALUE_TRAK_WEB_URL: webUrl,
        },
        url: webUrl,
        reuseExistingServer,
        timeout: 240_000,
      },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
