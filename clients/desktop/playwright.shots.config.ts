import tests from "./playwright.config";

const film = {
  channel: "chromium",
  // A film shows the pixels of the window, so the window itself is 1280 x 720 at twice the density. The height includes
  // the bar that the browser keeps for itself.
  viewport: null,
  launchOptions: { args: ["--force-device-scale-factor=2", "--window-size=1280,807"] },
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
