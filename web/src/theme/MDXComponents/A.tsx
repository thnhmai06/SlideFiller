/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: A.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

// A `pathname://` link leaves this site. Without this, Docusaurus puts the guide's own address before it.
import A from "@theme-original/MDXComponents/A";
import type { ComponentProps } from "react";

export default function Anchor(props: ComponentProps<typeof A>) {
  return <A {...props} {...(props.href?.startsWith("pathname://") && { autoAddBaseUrl: false })} />;
}
