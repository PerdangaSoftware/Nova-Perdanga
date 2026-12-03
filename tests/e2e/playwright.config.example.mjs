// Example Playwright config for Nova-Perdanga smoke tests.
// Copy to playwright.config.mjs and install @playwright/test to enable.

/** @type {import('@playwright/test').PlaywrightTestConfig} */
const config = {
  testDir: './',
  timeout: 30_000,
  use: {
    headless: true,
  },
};

export default config;
