import { partsOf } from "@/i18n/own-name";

/** A text that mentions names of the app itself, which stand in italics. */
export function Sentence({ text }: { text: string }) {
  // biome-ignore lint/suspicious/noArrayIndexKey: the parts of a sentence never change their order.
  return partsOf(text).map((part, index) => (index % 2 ? <em key={index}>{part}</em> : part));
}
