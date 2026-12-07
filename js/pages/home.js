import { query, queryAll } from "../utils/dom.js";
import { observeVisibility, onFirstVisible } from "../utils/visibility.js";
import { initClock } from "../components/clock.js";
import { createHeroIntro } from "../components/hero-intro.js";
import { initNavigation } from "../components/navigation.js";
import { initProjectBoard } from "../components/project-board.js";
import { initQaJar } from "../components/qa-jar.js";
import { Typewriter } from "../components/typewriter.js";

// Typing starts once the dialogue box has finished its entrance animation
const INTRO_START_DELAY = 700;

initFooterYear();
initNavigation({
    nav: query("[data-nav]"),
    hero: query("[data-hero]"),
    links: queryAll("[data-nav-link]"),
});
initHero();
initQaSection();
initProjectsSection();
initShelfSection();

function initFooterYear()
{
    const year = query("[data-year]");

    if ( year )
    {
        year.textContent = String(new Date().getFullYear());
    }
}

function initHero()
{
    // Both portraits are animated: CSS shows the one on the pavement or the one on the dialogue box (mobile)
    const animatedElements = [...queryAll("[data-chibi='hero']"), query("[data-saybox]")];

    const typewriter = new Typewriter(query("[data-intro-text]"), query("[data-caret]"), {
        typeDelay: 20,
        eraseDelay: 10,
        keepCaretWhenIdle: false,
    });

    const intro = createHeroIntro(typewriter, {
        panel: query("[data-saybox]"),
        nextButton: query("[data-intro-next]"),
        lineElement: query("[data-intro-line]"),
    });

    let introTimer = null;

    observeVisibility(query("[data-hero]"), {
        threshold: 0.3,
        onEnter: () =>
        {
            setEntranceState(animatedElements, true);
            clearTimeout(introTimer);
            introTimer = setTimeout(intro.play, INTRO_START_DELAY);
        },
        onLeave: () =>
        {
            clearTimeout(introTimer);
            setEntranceState(animatedElements, false);
            intro.reset();
        },
    });
}

function initQaSection()
{
    const animatedElements = [query("[data-chibi='qa']"), query("[data-qa-bubble]")];

    const jar = initQaJar({
        stage: query("[data-qa-stage]"),
        slipList: query("[data-jar-slips]"),
        note: query("[data-qa-note]"),
        bubble: query("[data-qa-bubble]"),
        fields: {
            from: query("[data-qa-from]"),
            question: query("[data-qa-question]"),
            cover: query("[data-qa-cover]"),
            answer: query("[data-qa-answer]"),
            ps: query("[data-qa-ps]"),
            art: query("[data-qa-art]"),
        },
    });

    observeVisibility(query("[data-qa-section]"), {
        threshold: 0.25,
        onEnter: () => setEntranceState(animatedElements, true),
        onLeave: () =>
        {
            setEntranceState(animatedElements, false);
            jar.reset();
        },
    });
}

function initProjectsSection()
{
    const board = query("[data-board]");
    const projectBoard = initProjectBoard({ board, tossButton: query("[data-toss]") });

    // The cards fall onto the table the first time it scrolls into view
    if ( projectBoard )
    {
        onFirstVisible(board, 0.15, () => projectBoard.deal());
    }
}

function initShelfSection()
{
    const shelf = query("[data-shelf]");
    onFirstVisible(shelf, 0.15, () => shelf.classList.add("is-in"));

    initClock({
        card: query("[data-clock]"),
        display: query("[data-clock-led]"),
        label: query("[data-clock-time]"),
    });
}

/**
 * Adds or removes the "is-in" class that triggers the CSS entrance animations.
 */
function setEntranceState(elements, isIn)
{
    for ( const element of elements )
    {
        element?.classList.toggle("is-in", isIn);
    }
}
