import { expect, test, vi } from "vitest";
import { openDeck } from "./pptx-deck";

const dispose = vi.fn();

vi.mock("@aiden0z/pptx-renderer", () => ({
  RECOMMENDED_ZIP_LIMITS: {},
  parseZipLazyMedia: async () => ({}),
  buildPresentation: () => ({ width: 960, height: 540, slides: [{}] }),
  renderSlide: () => ({ element: { style: {}, querySelectorAll: () => [] }, dispose }),
}));

test("draw_failsAfterTheSlideIsBuilt_letsEverythingGo", async () => {
  vi.stubGlobal("document", { createElement: () => ({ style: {}, append() {} }) });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {
        throw new Error("no observer");
      }
      disconnect() {}
    },
  );
  const root = { replaceChildren: vi.fn() };
  const deck = await openDeck(new ArrayBuffer(0));
  expect(() => deck.draw(1, { shadowRoot: root } as unknown as HTMLElement)).toThrow("no observer");
  expect(dispose).toHaveBeenCalledOnce();
  expect(root.replaceChildren).toHaveBeenLastCalledWith();
  vi.unstubAllGlobals();
});
