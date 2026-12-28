import { expect, test } from "vitest";
import { own, partsOf } from "./own-name";

test("partsOf_everySecondPart_isANameOfTheApp", () => {
  expect(partsOf(`Click ${own("Run")}, then ${own("Resume")}.`)).toEqual(["Click ", "Run", ", then ", "Resume", "."]);
  expect(partsOf("Nothing *marked* _here_.")).toEqual(["Nothing *marked* _here_."]);
});
