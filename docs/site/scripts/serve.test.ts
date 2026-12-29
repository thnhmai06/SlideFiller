import { expect, test } from "bun:test";
import { join } from "node:path";
import { answer } from "./serve";

const root = import.meta.dir;

test("serves only what is under the root", () => {
  expect(answer(root, "/SlideFiller/serve.ts")).toEqual({ file: join(root, "serve.ts") });
  expect(answer(root, "/")).toEqual({ to: "/SlideFiller/" });
  for (const path of ["/SlideFiller/%2e%2e/package.json", "/SlideFiller/..%2fpackage.json", "/SlideFiller/%", "/serve.ts"]) {
    expect(answer(root, path)).toBeUndefined();
  }
});
