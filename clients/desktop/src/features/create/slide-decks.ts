/** One version of a template. A file saved again is another one. */
export type Deck = { path: string; modified: number | null };

/** A presentation that was read, ready to draw its slides. */
export type OpenDeck = {
  /** Width divided by height. */
  ratio: number;
  /** Draws a slide into an element. Returns what takes it away again. Throws when the slide cannot be drawn. */
  draw(slide: number, into: HTMLElement): () => void;
};

type Held = { uses: number; opened?: Promise<OpenDeck | null> };
type Job = {
  slide: number;
  into: HTMLElement;
  done: (drawn: boolean) => void;
  over?: boolean;
  clear?: () => void;
};

/** The next frame has been shown, so that the page answers between two slides. */
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

/**
 * The one place that holds the templates read for their slides. Each version of a file is read once and shared by all
 * who show a slide of it, and dropped with the last of them. Slides are drawn one after another.
 */
export function createSlideDecks(open: (path: string) => Promise<OpenDeck>, turn: () => Promise<void> = nextFrame) {
  const decks = new Map<string, Held>();
  const queue: { job: Job; deck: OpenDeck; first: boolean }[] = [];
  let busy = false;

  async function work(): Promise<void> {
    if (busy) return;
    busy = true;
    // A turn first, so that all who ask together are in line before the first is drawn.
    await turn();
    for (let next = queue.shift(); next; next = queue.shift()) {
      const { job, deck } = next;
      if (job.over) continue;
      let drawn = false;
      try {
        job.clear = deck.draw(job.slide, job.into);
        drawn = true;
      } catch {
        // The slide stays blank.
      }
      job.done(drawn);
      await turn();
    }
    busy = false;
  }

  /** Counts one more use of a version of a file, without reading it. */
  function use(deck: Deck): [held: Held, release: () => void] {
    const key = `${deck.path}\n${deck.modified}`;
    const held: Held = decks.get(key) ?? { uses: 0 };
    decks.set(key, held);
    held.uses++;
    let over = false;
    return [
      held,
      () => {
        if (over) return;
        over = true;
        if (--held.uses === 0) decks.delete(key);
      },
    ];
  }

  return {
    /** Keeps a file that was or will be read, while its slides are shown, hidden or changed. Returns what lets it go. */
    hold: (deck: Deck) => use(deck)[1],
    /**
     * Shows a slide in `into`, `first` before the others that wait. `done` hears whether it could be drawn. Returns what
     * takes it away again.
     */
    show(deck: Deck, slide: number, into: HTMLElement, first: boolean, done: (drawn: boolean) => void): () => void {
      const [held, release] = use(deck);
      // A failure is not kept: the next draw reads again, as after a save that was still under way.
      held.opened ??= open(deck.path).catch(() => {
        held.opened = undefined;
        return null;
      });
      const job: Job = { slide, into, done };
      void held.opened.then((opened) => {
        if (job.over) return;
        if (!opened) return done(false);
        const behind = first ? queue.findIndex((other) => !other.first) : -1;
        queue.splice(behind < 0 ? queue.length : behind, 0, { job, deck: opened, first });
        void work();
      });
      return () => {
        if (job.over) return;
        job.over = true;
        job.clear?.();
        release();
      };
    },
  };
}
