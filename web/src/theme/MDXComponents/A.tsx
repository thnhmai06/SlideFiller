// A `pathname://` link leaves this site. Without this, Docusaurus puts the guide's own address before it.
import A from "@theme-original/MDXComponents/A";
import type { ComponentProps } from "react";

export default function Anchor(props: ComponentProps<typeof A>) {
  return <A {...props} {...(props.href?.startsWith("pathname://") && { autoAddBaseUrl: false })} />;
}
