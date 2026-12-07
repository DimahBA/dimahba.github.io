import { createElement, query } from "../utils/dom.js";
import { prefersReducedMotion } from "../utils/motion.js";

const BUTTON_LABELS = {
    playing: "Pause",
    paused: "Play",
    ended: "Replay",
};

/**
 * Replaces the native controls of a short screen recording with a single play/pause button.
 * The clip plays once from the start each time it scrolls into view, and pauses when it leaves.
 */
export function initVideoClip(clip)
{
    const video = query("video", clip);

    if ( ! video )
    {
        return;
    }

    const title = clip.closest("figure")?.querySelector(":scope > figcaption")?.textContent.trim() ?? "";
    const toggleButton = createElement("button", { class: "clip__toggle", type: "button" });

    // Autoplay stays off if the visitor paused the clip or prefers reduced motion
    let isPlaybackWanted = ! prefersReducedMotion();
    let isInView = false;

    video.controls = false;
    clip.append(toggleButton);

    const updateButton = () =>
    {
        const state = getPlaybackState(video);
        clip.dataset.state = state;
        toggleButton.textContent = BUTTON_LABELS[state];
        toggleButton.setAttribute("aria-label", title ? `${BUTTON_LABELS[state]}: ${title}` : BUTTON_LABELS[state]);
    };

    const play = fromStart =>
    {
        if ( fromStart || video.ended )
        {
            video.currentTime = 0;
        }

        // play() is rejected when the browser blocks autoplay: the button then simply shows "Play"
        video.play().catch(updateButton);
    };

    const togglePlayback = () =>
    {
        isPlaybackWanted = video.paused || video.ended;

        if ( isPlaybackWanted )
        {
            play(false);
        }
        else
        {
            video.pause();
        }
    };

    toggleButton.addEventListener("click", togglePlayback);
    video.addEventListener("click", togglePlayback);

    for ( const eventType of ["play", "pause", "ended"] )
    {
        video.addEventListener(eventType, updateButton);
    }

    const observer = new IntersectionObserver(([entry]) =>
    {
        const isEntering = entry.isIntersecting && ! isInView;
        isInView = entry.isIntersecting;

        if ( isEntering && isPlaybackWanted )
        {
            play(true);
        }
        else if ( ! isInView && ! video.paused )
        {
            video.pause();
        }
    }, { threshold: 0.6 });

    observer.observe(clip);
    updateButton();
}

function getPlaybackState(video)
{
    if ( video.ended )
    {
        return "ended";
    }

    return video.paused ? "paused" : "playing";
}
