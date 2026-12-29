import { type ReactNode, type RefObject, useEffect, useState } from "react";
import type { Files } from "@/platform/platform";
import { useServices, useWords } from "@/services/services";
import { openDeck } from "./pptx-deck";
import { createSlideDecks, type Deck } from "./slide-decks";

const owners = new WeakMap<Files, ReturnType<typeof createSlideDecks>>();
function decksOf(files: Files) {
  let owner = owners.get(files);
  if (!owner) {
    owner = createSlideDecks(async (path) => openDeck(await files.readTemplate(path)));
    owners.set(files, owner);
  }
  return owner;
}

/**
 * A slide of a template, drawn while `seen`, `first` before others: what a canvas shows, and whether it is still on its
 * way, and what to say where one that cannot be drawn would be.
 */
export function useSlideDrawing(
  { path, modified }: Deck,
  slide: number,
  seen = true,
  first = false,
): [picture: ReactNode, loading: boolean, failed: string | undefined] {
  const { files } = useServices();
  const { noPreview } = useWords().rules.template;
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [done, setDone] = useState<{ key: string; drawn: boolean }>();
  const key = `${path}\n${modified}\n${slide}`;
  // The file stays read while this is on the page, also between two of its slides or while the slide is out of view.
  useEffect(() => decksOf(files).hold({ path, modified }), [files, path, modified]);
  useEffect(() => {
    if (!host) return;
    const release = decksOf(files).show({ path, modified }, slide, host, first, (drawn) => {
      host.toggleAttribute("data-drawn", drawn);
      setDone({ key, drawn });
    });
    return () => {
      release();
      host.removeAttribute("data-drawn");
      setDone(undefined);
    };
  }, [files, host, path, modified, slide, first, key]);
  // `inert`: a picture, whose links and buttons nothing reaches.
  const picture = seen ? <div ref={setHost} className="sg-canvas__picture" inert /> : undefined;
  const here = seen && done?.key === key ? done : undefined;
  return [picture, seen && !here, here && !here.drawn ? noPreview : undefined];
}

/** Whether an element is in view, so that what it shows is drawn only then. */
export function useInView(ref: RefObject<Element | null>): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const watch = new IntersectionObserver((entries) => setSeen(entries[entries.length - 1].isIntersecting));
    watch.observe(element);
    return () => watch.disconnect();
  }, [ref]);
  return seen;
}
