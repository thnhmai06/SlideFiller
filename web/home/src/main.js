/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: main.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* Starts every part of the page. The order matters: each part words itself before the next one measures. */
import { startPlayer } from "./player.js";
import { startSteps } from "./steps.js";
import { startAward } from "./award.js";
import { startMustache } from "./mustache.js";
import { startPictures } from "./pictures.js";
import { startScenes } from "./scenes.js";
import { startFilm } from "./film.js";
import { startWall } from "./wall.js";
import { startDownload } from "./download.js";
import { startDeck } from "./deck.js";
import { startBrand } from "./brand.js";
import { startTitles } from "./titles.js";
import { startTheme } from "./theme.js";
import { startEnglish, startLanguage } from "./language.js";
import { startRouter } from "./router.js";
import { startMenu } from "./menu.js";
import { startShare } from "./share.js";

startEnglish();
startPlayer();
startSteps();
startAward();
startMustache();
startPictures();
startScenes();
startFilm();
startWall();
startDownload();
startDeck();
startBrand();
startTitles();
startTheme();
startLanguage();
startRouter();
startMenu();
startShare();
/* The build wrote its own year, for a visitor without scripts. */
document.getElementById("year").textContent = new Date().getFullYear();
document.documentElement.classList.remove("wording");
