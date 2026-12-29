import { expect, test } from "bun:test";
import { PACKAGES, toRelease } from "./release";

const assets = PACKAGES.map((name) => ({ name: `SlideFiller-${name}`, size: 98_476_106 }));

test("a release becomes the version and the sizes in MB", () => {
  const release = toRelease({ tag_name: "v2.0.0-beta.2", assets });
  expect(release.version).toBe("2.0.0-beta.2");
  expect(Object.keys(release.sizes)).toEqual(PACKAGES);
  expect(release.sizes["win-x64-Portable.zip"]).toBe(98);
});

test("a missing package stops the build", () => {
  expect(() => toRelease({ tag_name: "v1", assets: assets.slice(1) })).toThrow("SlideFiller-win-x64-Portable.zip");
});
