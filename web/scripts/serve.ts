// Shows the built site as GitHub Pages does. `docusaurus serve` knows the guide only.
import { existsSync, statSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { BASE } from "./redirects";

/** What answers an address: a file, a move to the address with a slash, or nothing. */
export function answer(root: string, pathname: string): { file: string } | { to: string } | undefined {
  if (pathname === "/" || pathname === BASE.slice(0, -1)) return { to: BASE };
  if (!pathname.startsWith(BASE)) return;
  let path: string;
  try {
    path = resolve(root, decodeURIComponent(pathname.slice(BASE.length)));
  } catch {
    return;
  }
  if (path !== root && !path.startsWith(root + sep)) return;
  if (!existsSync(path)) return;
  if (!statSync(path).isDirectory()) return { file: path };
  if (!pathname.endsWith("/")) return { to: `${pathname}/` };
  const index = join(path, "index.html");
  return existsSync(index) ? { file: index } : undefined;
}

if (import.meta.main) {
  const root = join(import.meta.dir, "..", "build");
  const server = Bun.serve({
    hostname: "localhost",
    port: Number(process.env.PORT ?? 3000),
    fetch(request) {
      const { pathname, search } = new URL(request.url);
      const found = answer(root, pathname);
      if (!found) return new Response(Bun.file(join(root, "404.html")), { status: 404 });
      if ("to" in found) return new Response(null, { status: 301, headers: { Location: found.to + search } });
      return new Response(Bun.file(found.file));
    },
  });
  console.log(`http://localhost:${server.port}${BASE}`);
}
