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
