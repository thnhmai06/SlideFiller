/* Characters of the private use area: nobody types them, so a file name in the same sentence is never taken for a mark. */
const START = "\uE000";
const END = "\uE001";

/** Marks a name of the app itself in a sentence, such as a tab or a button. `Sentence` draws it in italics. */
export const own = (name: string) => START + name + END;

/** The parts of a sentence. Every second one is a name of the app. */
export const partsOf = (text: string) => text.split(new RegExp(`${START}(.*?)${END}`));
