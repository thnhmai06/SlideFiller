import type { ComponentProps } from "react";
import { classNames } from "@/components/ui/class-names";
import { SlideCanvas, type SlideShape } from "@/components/ui/slide-canvas";

export type SlideThumbProps = Omit<ComponentProps<"button">, "children" | "onSelect"> & {
  index: number;
  /** The accessible name of the picture, such as the slide and its number. */
  label: string;
  shapes: SlideShape[];
  picture?: string;
  loading?: boolean;
  selected?: boolean;
  onSelect?: () => void;
};

/** One slide of the template picker: its picture and its number. */
export function SlideThumb(props: SlideThumbProps) {
  const { index, label, shapes, picture, loading, selected, onSelect, className, ...rest } = props;
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={classNames("sg-thumb", selected && "is-selected", className)}
      onClick={onSelect}
      {...rest}
    >
      <SlideCanvas shapes={shapes} label={label} picture={picture} loading={loading} />
      <span className="sg-thumb__n">{index}</span>
    </button>
  );
}
