import tests from "./playwright.config";

const film = {
  channel: "chromium",
  headless: false,
  // `camera.ts` makes the window fill the screen of the film, 1920 x 1080, at one and a half times the density.
  viewport: null,
  launchOptions: {
    args: [
      "--ozone-platform=x11",
      "--hide-scrollbars",
      "--force-device-scale-factor=1.5",
      "--ignore-gpu-blocklist",
      "--enable-gpu-rasterization",
    ],
  },
};

/** Takes the pictures of the website, which are not tests: `bun run shots` and `bun run shots:home`. CI runs neither. */
export default {
  ...tests,
  testDir: "../../web/shots",
  use: { ...tests.use, actionTimeout: 8_000 },
  projects: [
    { name: "guide", testMatch: "guide.shots.ts" },
    { name: "films", testMatch: "films.shots.ts", use: film },
    { name: "home", testMatch: "home/*.shots.ts", use: film },
  ],
};
