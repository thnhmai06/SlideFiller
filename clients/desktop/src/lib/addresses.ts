const SITE = "https://thnhmai06.github.io/SlideFiller/";

/** The page that tells about the project. It chooses its language itself. */
export const ABOUT_PAGE = `${SITE}about/`;

/** The documentation in a language of the app. */
export const guideOf = (language: "en" | "vi") => `${SITE}docs/${language}/`;
