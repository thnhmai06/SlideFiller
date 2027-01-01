/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: template.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The example of the home page fills a template as the app does. */
import { expect, test } from "bun:test";
import { parse, render } from "./src/template.js";

const PHONE = "{{#Phone}}Call {{{Phone}}}{{/Phone}}{{^Phone}}No phone number{{/Phone}}";

test.each([
  ["Good at: {{{Phone}}}", "a, b", "Good at: a, b"],
  [PHONE, "0912, 0913", "Call 0912, 0913"],
  [PHONE, "FALSE", "Call FALSE"],
  [PHONE, " ", "No phone number"],
  ["{{#phone}}{{NAME}}{{/PHONE}}{{! note }}", "1", "Laura Bennett"],
  ["{{#Phone}}{{^Phone}}x{{/Phone}}y{{/Phone}}", "1", "y"],
  ["{{#Other}}a{{/Other}}{{^Other}}b{{/Other}}", "1", "{{#Other}}a{{/Other}}{{^Other}}b{{/Other}}"],
  ["{{#Phone}}{{#Other}}{{{.}}}{{/Other}}{{{.}}}{{/Phone}}", "1", "{{#Other}}{{{.}}}{{/Other}}1"],
  ["{{^Phone}}{{#Other}}a{{/Other}}{{/Phone}}", "1", ""],
  ["{{\nPhone}}{{{Pho\nne}}}", "1", "{{\nPhone}}{{{Pho\nne}}}"],
  ["{{Pho\vne}}{{\vPhone}}", "1", "{{Pho\vne}}{{\vPhone}}"],
  ["{{! a\nb }}{{Phone}}", "1", "1"],
  ["{{#Phone}}{{{.}}}{{#Name}}{{.}}{{/Name}}{{/Phone}}[{{.}}]", "1", "1Laura Bennett[]"],
  ["{{! use {x} }}{{{! note }}}{{Phone}}", "1", "1"],
  ["{{Phone}} {{", "1", "1 {{"],
  ["{{{Phone}} {{{{Phone}}}}", "1", "{1 {1}"],
  ["{{#Phone}}{{Phone}}", "1", "{{#Phone}}{{Phone}}"],
  ["{{Phone}}{{/Phone}}", "1", "{{Phone}}{{/Phone}}"],
  ["a {{#}} b", "1", "a {{#}} b"],
  ["a {{^}} b", "1", "a {{^}} b"],
])("%s with %p", (template, cell, slide) => {
  expect(render(template, cell, "Phone", "Name")).toBe(slide);
});

test("a comment with single braces is no mistake", () => {
  expect(parse("{{! use {x} }}{{{! note }}}").wrong).toBe("");
});

test("braces that never close are read at once", () => {
  const started = performance.now();
  expect(parse(`{{${" ".repeat(3000)}`).wrong).not.toBe("");
  expect(performance.now() - started).toBeLessThan(1000);
});
