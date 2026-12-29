import type { OpenDeck } from "./slide-decks";

/**
 * A template is a file of anyone, so what it may unpack is bounded. The library's recommended limits refuse a single
 * file over 32 MiB, which a video in a slide easily is.
 */
const LIMITS = {
  maxEntryUncompressedBytes: 128 * 1024 * 1024,
  maxTotalUncompressedBytes: 512 * 1024 * 1024,
  maxMediaBytes: 384 * 1024 * 1024,
};

/** Reads a presentation. The library is loaded with the first one, so that the app does not start slower. */
export async function openDeck(bytes: ArrayBuffer): Promise<OpenDeck> {
  const library = await import("@aiden0z/pptx-renderer");
  const files = await library.parseZipLazyMedia(bytes, { ...library.RECOMMENDED_ZIP_LIMITS, ...LIMITS });
  const presentation = library.buildPresentation(files, { lazySlides: true });
  const { width, height } = presentation;
  return {
    ratio: width / height,
    draw(slide, into) {
      const data = presentation.slides[slide - 1];
      if (!data) throw new Error(`no slide ${slide}`);
      // Without `onNavigate` a shape does nothing when clicked, and nothing is fetched from outside the file.
      const handle = library.renderSlide(presentation, data, { externalMedia: "block" });
      let size: ResizeObserver | undefined;
      // Also when the rest of the drawing fails, or the blob addresses of the pictures stay.
      const clear = () => {
        size?.disconnect();
        handle.dispose();
        into.shadowRoot?.replaceChildren();
      };
      try {
        const { element } = handle;
        // Links in texts are real ones: they must not lead anywhere.
        for (const link of element.querySelectorAll("a")) link.removeAttribute("href");
        element.style.transformOrigin = "0 0";
        // A tree of its own keeps the styles of the app and of the slide apart, and `all` stops what is inherited.
        const root = into.shadowRoot ?? into.attachShadow({ mode: "open" });
        const sheet = document.createElement("div");
        sheet.style.cssText = "all: initial; display: block";
        sheet.append(element);
        root.replaceChildren(sheet);
        size = new ResizeObserver(() => {
          element.style.transform = `scale(${into.clientWidth / width})`;
        });
        size.observe(into);
        element.style.transform = `scale(${into.clientWidth / width})`;
      } catch (error) {
        clear();
        throw error;
      }
      return clear;
    },
  };
}
