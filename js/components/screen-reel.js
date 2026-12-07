import { query, queryAll, setAriaCurrent } from "../utils/dom.js";
import { prefersReducedMotion } from "../utils/motion.js";

// CSS animation of the progress pip: when it ends, the reel moves to the next screen
const DWELL_ANIMATION = "reel-dwell";

/**
 * A scroll-snap carousel of screenshots that plays by itself while it is on screen.
 */
export function initScreenReel(reel)
{
    const track = query("[data-reel-track]", reel);

    if ( ! track )
    {
        return;
    }

    const slides = queryAll("[data-reel-slide]", track);
    const pips = queryAll("[data-reel-go]", reel);
    const arrows = queryAll("[data-reel-step]", reel);
    const playButton = query("[data-reel-play]", reel);

    if ( slides.length === 0 )
    {
        return;
    }

    let currentIndex = 0;
    let isAutoplayEnabled = ! prefersReducedMotion();
    let isInView = false;

    const showSlide = index =>
    {
        currentIndex = index;
        pips.forEach((pip, pipIndex) => setAriaCurrent(pip, pipIndex === index));
    };

    // data-autoplay is the visitor's choice, data-playing whether it is actually running
    const updatePlayback = () =>
    {
        reel.toggleAttribute("data-autoplay", isAutoplayEnabled);
        reel.toggleAttribute("data-playing", isAutoplayEnabled && isInView);
    };

    // Scrolls the track only (not the page), wrapping around at both ends
    const goToSlide = index =>
    {
        const wrappedIndex = ((index % slides.length) + slides.length) % slides.length;
        track.scrollTo({ left: slides[wrappedIndex].offsetLeft });
    };

    const slideObserver = new IntersectionObserver(entries =>
    {
        for ( const entry of entries )
        {
            if ( entry.isIntersecting )
            {
                showSlide(slides.indexOf(entry.target));
            }
        }
    }, { root: track, threshold: 0.5 });

    for ( const slide of slides )
    {
        slideObserver.observe(slide);
    }

    const reelObserver = new IntersectionObserver(([entry]) =>
    {
        isInView = entry.isIntersecting;
        updatePlayback();
    }, { threshold: 0.5 });

    reelObserver.observe(reel);

    reel.addEventListener("animationend", event =>
    {
        if ( event.animationName === DWELL_ANIMATION )
        {
            goToSlide(currentIndex + 1);
        }
    });

    for ( const arrow of arrows )
    {
        arrow.addEventListener("click", () => goToSlide(currentIndex + Number(arrow.dataset.reelStep)));
    }

    for ( const pip of pips )
    {
        pip.addEventListener("click", () => goToSlide(Number(pip.dataset.reelGo)));
    }

    playButton?.addEventListener("click", () =>
    {
        isAutoplayEnabled = ! isAutoplayEnabled;
        updatePlayback();
    });

    showSlide(0);
    updatePlayback();
}
