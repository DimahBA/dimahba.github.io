import { setAriaCurrent } from "../utils/dom.js";
import { clamp } from "../utils/math.js";

// A section becomes the current one once its top passes this point of the viewport
const ACTIVE_LINE_POSITION = 0.45;

/**
 * Writes the scroll progress (0 to 1) in the --progress CSS variable,
 * and marks the side rail link of the section being read.
 */
export function initReadingProgress(railLinks)
{
    const root = document.documentElement;
    const sections = railLinks
        .map(link => ({ link, section: document.getElementById(link.hash.slice(1)) }))
        .filter(({ section }) => section);

    let isUpdateQueued = false;

    const update = () =>
    {
        isUpdateQueued = false;

        const scrollableHeight = root.scrollHeight - root.clientHeight;
        const progress = scrollableHeight > 0 ? clamp(root.scrollTop / scrollableHeight, 0, 1) : 0;
        root.style.setProperty("--progress", String(progress));

        if ( sections.length === 0 )
        {
            return;
        }

        const activeLine = root.clientHeight * ACTIVE_LINE_POSITION;
        const activeIndex = sections.findLastIndex(({ section }) => section.getBoundingClientRect().top <= activeLine);

        sections.forEach(({ link }, index) => setAriaCurrent(link, index === activeIndex));
    };

    const requestUpdate = () =>
    {
        if ( ! isUpdateQueued )
        {
            isUpdateQueued = true;
            requestAnimationFrame(update);
        }
    };

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
    update();
}
