/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: own-name.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { expect, test } from "vitest";
import { own, partsOf } from "./own-name";

test("partsOf_everySecondPart_isANameOfTheApp", () => {
  expect(partsOf(`Click ${own("Run")}, then ${own("Resume")}.`)).toEqual(["Click ", "Run", ", then ", "Resume", "."]);
  expect(partsOf("Nothing *marked* _here_.")).toEqual(["Nothing *marked* _here_."]);
});
