import { query, queryAll } from "../utils/dom.js";
import { onFirstVisible } from "../utils/visibility.js";
import { initBoardScroller } from "../components/board-scroller.js";
import { initCohortStrip } from "../components/cohort-strip.js";
import { initLightbox, makeImagesZoomable } from "../components/lightbox.js";
import { initQuoteWall } from "../components/quote-wall.js";
import { initReadingProgress } from "../components/reading-progress.js";
import { initScreenReel } from "../components/screen-reel.js";
import { initVideoClip } from "../components/video-clip.js";

// Shared by every long-form case study: each part only runs if the page contains it

const scroller = query("[data-scroller]");

if ( scroller )
{
    for ( const screen of queryAll("[data-screen]", scroller) )
    {
        onFirstVisible(screen, 0.12, () => screen.classList.add("is-in"));
    }
}

initReadingProgress(queryAll("[data-rail] .rail__link"));

const cohort = query("[data-cohort]");

if ( cohort )
{
    initCohortStrip(cohort);
}

for ( const reel of queryAll("[data-reel]") )
{
    initScreenReel(reel);
}

for ( const clip of queryAll("[data-clip]") )
{
    initVideoClip(clip);
}

for ( const wall of queryAll("[data-quote-wall]") )
{
    initQuoteWall(wall);
}

for ( const board of queryAll("[data-board]") )
{
    initBoardScroller(board);
}

if ( scroller )
{
    const pageTitle = query("h1")?.textContent.replace(/\s+/g, " ").trim() ?? "";

    makeImagesZoomable(scroller);
    initLightbox(scroller, { eyebrow: pageTitle });
}
