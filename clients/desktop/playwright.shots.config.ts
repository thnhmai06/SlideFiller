import tests from "./playwright.config";

const film = {
  channel: "chromium",
  // A film shows the pixels of the window, so the window itself is 1280 x 720 at one and a half times the density. The
  // height includes the bar that the browser keeps for itself. Without the graphics card half of the frames are lost.
  viewport: null,
  launchOptions: {
    args: [
      "--force-device-scale-factor=1.5",
      "--window-size=1280,807",
      "--use-angle=gl-egl",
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
