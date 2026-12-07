import { setAriaCurrent } from "../utils/dom.js";

// The nav appears once this fraction of the hero has been scrolled past
const HERO_SCROLL_RATIO = 0.85;
const SECTION_THRESHOLDS = [0, 0.15, 0.35, 0.6, 0.85];

export function initNavigation({ nav, hero, links })
{
    if ( nav && hero )
    {
        const updateVisibility = () =>
        {
            const isPastHero = window.scrollY > hero.offsetHeight * HERO_SCROLL_RATIO;
            nav.toggleAttribute("data-visible", isPastHero);
        };

        window.addEventListener("scroll", updateVisibility, { passive: true });
        window.addEventListener("resize", updateVisibility, { passive: true });
        updateVisibility();
    }

    highlightCurrentSection(links);
}

/**
 * Marks the link of the most visible section with aria-current.
 */
function highlightCurrentSection(links)
{
    const targets = links
        .map(link => ({ link, section: document.getElementById(link.hash.slice(1)) }))
        .filter(({ section }) => section);

    if ( targets.length === 0 )
    {
        return;
    }

    const visibleRatios = new Map();

    const observer = new IntersectionObserver(entries =>
    {
        for ( const entry of entries )
        {
            visibleRatios.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0);
        }

        let currentLink = null;
        let highestRatio = 0;

        for ( const { link, section } of targets )
        {
            const ratio = visibleRatios.get(section) ?? 0;

            if ( ratio > highestRatio )
            {
                highestRatio = ratio;
                currentLink = link;
            }
        }

        for ( const { link } of targets )
        {
            setAriaCurrent(link, link === currentLink);
        }
    }, { threshold: SECTION_THRESHOLDS });

    for ( const { section } of targets )
    {
        observer.observe(section);
    }
}
