/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: index.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

// The search page writes its own title, without the name of the website that every other page has.
import Head from "@docusaurus/Head";
import SearchPage from "@theme-original/SearchPage";

export default function TitledSearchPage() {
  return (
    <>
      <SearchPage />
      <Head titleTemplate="%s | SlideFiller">{null}</Head>
    </>
  );
}
