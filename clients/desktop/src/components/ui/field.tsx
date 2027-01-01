/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: field.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps, ReactNode } from "react";
import { classNames } from "@/components/ui/class-names";

export type FieldProps = ComponentProps<"div"> & {
  label?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  htmlFor?: string;
};

/** A labelled control, with an action beside it and a description under it. */
export function Field({ label, description, action, htmlFor, children, className, ...rest }: FieldProps) {
  return (
    <div className={classNames("sg-field", className)} {...rest}>
      {label ? (
        <label className="sg-field__label" htmlFor={htmlFor}>
          {label}
        </label>
      ) : null}
      <div className="sg-field__control">
        {children}
        {action}
      </div>
      {description ? <span className="sg-field__desc">{description}</span> : null}
    </div>
  );
}
