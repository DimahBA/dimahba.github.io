import { query, queryAll, setAriaCurrent } from "../utils/dom.js";
import { clamp } from "../utils/math.js";

/**
 * Adds arrows and dots to the participants strip (a native scroll-snap container).
 * The current card is always read from the scroll position, so swiping and clicking stay in sync.
 */
export function initCohortStrip(cohort)
{
    const track = query("[data-cohort-track]", cohort);

    if ( ! track )
    {
        return;
    }

    const cards = queryAll("[data-patient]", track);
    const dots = queryAll("[data-cohort-go]", cohort);
    const arrows = queryAll("[data-cohort-step]", cohort);
    let currentIndex = 0;

    const showCard = index =>
    {
        currentIndex = index;
        dots.forEach((dot, dotIndex) => setAriaCurrent(dot, dotIndex === index));

        for ( const arrow of arrows )
        {
            const targetIndex = index + Number(arrow.dataset.cohortStep);
            arrow.disabled = targetIndex < 0 || targetIndex >= cards.length;
        }
    };

    const scrollToCard = index =>
    {
        cards[index]?.scrollIntoView({ block: "nearest", inline: "center" });
    };

    const observer = new IntersectionObserver(entries =>
    {
        for ( const entry of entries )
        {
            if ( entry.isIntersecting )
            {
                showCard(cards.indexOf(entry.target));
            }
        }
    }, { root: track, threshold: 0.5 });

    for ( const card of cards )
    {
        observer.observe(card);
    }

    for ( const arrow of arrows )
    {
        arrow.addEventListener("click", () =>
        {
            const targetIndex = currentIndex + Number(arrow.dataset.cohortStep);
            scrollToCard(clamp(targetIndex, 0, cards.length - 1));
        });
    }

    for ( const dot of dots )
    {
        dot.addEventListener("click", () => scrollToCard(Number(dot.dataset.cohortGo)));
    }

    showCard(0);
}
