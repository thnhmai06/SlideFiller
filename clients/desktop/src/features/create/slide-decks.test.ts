import { describe, expect, test, vi } from "vitest";
import { createSlideDecks, type Deck, type OpenDeck } from "./slide-decks";

const deck: Deck = { path: "/t.pptx", modified: 1 };
const into = {} as HTMLElement;
const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

function setup() {
  const log: string[] = [];
  const open = vi.fn(async (path: string): Promise<OpenDeck> => {
    if (path === "/broken.pptx") throw new Error("not a presentation");
    return {
      ratio: 16 / 9,
      draw(slide) {
        if (slide === 99) throw new Error("no such slide");
        log.push(`draw ${slide}`);
        return () => log.push(`clear ${slide}`);
      },
    };
  });
  const decks = createSlideDecks(open, () => new Promise((resolve) => setTimeout(resolve)));
  const done = vi.fn();
  const show = (slide: number, first = false, of = deck) => decks.show(of, slide, into, first, done);
  return { open, log, show, done, hold: () => decks.hold(deck) };
}

describe("slide decks", () => {
  test("show_slidesOfOneFile_readsItOnce", async () => {
    const { open, log, show } = setup();
    show(1);
    show(2);
    await settle();
    expect(open).toHaveBeenCalledTimes(1);
    expect(log).toEqual(["draw 1", "draw 2"]);
  });

  test("show_lastUseReleased_readsTheFileAgain", async () => {
    const { open, show } = setup();
    const one = show(1);
    const two = show(2);
    one();
    one();
    show(3)();
    await settle();
    expect(open).toHaveBeenCalledTimes(1);
    two();
    show(1);
    expect(open).toHaveBeenCalledTimes(2);
  });

  test("show_readFailedOnce_theNextDrawReadsAgain", async () => {
    const { open, log, show, done } = setup();
    open.mockRejectedValueOnce(new Error("the file is being saved"));
    show(1);
    await settle();
    expect(done).toHaveBeenLastCalledWith(false);
    expect(open).toHaveBeenCalledTimes(1);
    show(2);
    await settle();
    expect(open).toHaveBeenCalledTimes(2);
    expect(log).toEqual(["draw 2"]);
  });

  test("hold_betweenTwoSlides_keepsTheFileWithoutReadingItAlone", () => {
    const { open, show, hold } = setup();
    const release = hold();
    expect(open).not.toHaveBeenCalled();
    show(1)();
    show(2)();
    expect(open).toHaveBeenCalledTimes(1);
    release();
    show(1);
    expect(open).toHaveBeenCalledTimes(2);
  });

  test("show_changedFile_isAnotherFile", () => {
    const { open, show } = setup();
    show(1);
    show(1, false, { ...deck, modified: 2 });
    expect(open).toHaveBeenCalledTimes(2);
  });

  test("show_slideLookedAt_comesBeforeThoseThatWait", async () => {
    const { log, show } = setup();
    show(1);
    show(2);
    show(7, true);
    show(8, true);
    await settle();
    expect(log).toEqual(["draw 7", "draw 8", "draw 1", "draw 2"]);
  });

  test("release_outOfView_takesTheDrawingAwayOrNeverDraws", async () => {
    const { log, show } = setup();
    const shown = show(1);
    await settle();
    shown();
    show(2)();
    await settle();
    expect(log).toEqual(["draw 1", "clear 1"]);
  });

  test("show_whatCannotBeDrawn_saysSoAndGoesOn", async () => {
    const { log, show, done } = setup();
    show(1, false, { path: "/broken.pptx", modified: 1 });
    show(99);
    show(2);
    await settle();
    expect(done.mock.calls).toEqual([[false], [false], [true]]);
    expect(log).toEqual(["draw 2"]);
  });
});
