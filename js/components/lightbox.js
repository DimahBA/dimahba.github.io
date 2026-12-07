import { createElement, query, queryAll } from "../utils/dom.js";
import { prefersReducedMotion } from "../utils/motion.js";

// Closes the dialog anyway if the closing transition never ends (e.g. in a background tab)
const CLOSE_FALLBACK_DELAY = 900;

/**
 * Opens the images of the container in a modal <dialog>.
 * The image flies from its thumbnail to the dialog (FLIP animation) and back when closing.
 */
export function initLightbox(container, { eyebrow = "" } = {})
{
    if ( ! container || typeof HTMLDialogElement === "undefined" )
    {
        return;
    }

    let dialog = null;
    let sheet = null;
    let frame = null;
    let image = null;
    let backdrop = null;
    let sourceButton = null;
    let isClosing = false;
    let closeTimer = 0;
    let runId = 0;

    container.addEventListener("click", event =>
    {
        const button = event.target.closest?.("[data-zoom]");

        if ( button && container.contains(button) )
        {
            open(button);
        }
    });

    function open(button)
    {
        const thumbnail = query("img", button);

        if ( ! thumbnail )
        {
            return;
        }

        createDialog();
        cancelCloseTimer();
        resetFlipOffsets();
        isClosing = false;
        sourceButton = button;
        const currentRun = ++runId;

        const caption = getCaptionText(button.closest("figure"));
        const altText = thumbnail.getAttribute("alt")?.trim() ?? "";

        // currentSrc is the file the browser already loaded, so the large image shows instantly
        image.src = thumbnail.currentSrc || thumbnail.src;
        image.alt = caption ? altText : "";
        frame.style.setProperty("--ar", getAspectRatio(thumbnail));
        updateNote(caption || altText);
        dialog.setAttribute("aria-label", caption || altText || "Image");

        // Lock the page scroll without the layout jumping by the width of the scrollbar
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        document.documentElement.style.setProperty("--sbw", `${scrollbarWidth}px`);
        document.documentElement.classList.add("is-zoomed");

        if ( ! dialog.open )
        {
            dialog.showModal();
        }

        if ( prefersReducedMotion() )
        {
            dialog.classList.add("is-open");
            return;
        }

        // FLIP: place the frame over the thumbnail without transition, then release it on the next frame
        dialog.classList.add("is-flipping");
        moveFrameOnto(thumbnail);
        frame.getBoundingClientRect();

        requestAnimationFrame(() =>
        {
            if ( currentRun !== runId )
            {
                return;
            }

            dialog.classList.remove("is-flipping");
            resetFlipOffsets();
            dialog.classList.add("is-open");
        });
    }

    function close()
    {
        if ( ! dialog?.open || isClosing )
        {
            return;
        }

        isClosing = true;
        runId++;

        dialog.classList.remove("is-flipping");
        dialog.classList.remove("is-open");

        // Fly back to the thumbnail if it is on screen, otherwise just fade out
        const thumbnail = sourceButton ? query("img", sourceButton) : null;

        if ( thumbnail && ! prefersReducedMotion() && isOnScreen(thumbnail) )
        {
            moveFrameOnto(thumbnail);
        }

        closeTimer = window.setTimeout(finishClosing, CLOSE_FALLBACK_DELAY);
    }

    function finishClosing()
    {
        cancelCloseTimer();

        if ( ! dialog?.open )
        {
            return;
        }

        dialog.close();
        resetFlipOffsets();
        isClosing = false;

        document.documentElement.classList.remove("is-zoomed");
        document.documentElement.style.removeProperty("--sbw");

        // Give focus back to the image that was opened
        sourceButton?.focus();
        sourceButton = null;

        // Free the full-size image from memory
        image.removeAttribute("src");
    }

    function cancelCloseTimer()
    {
        if ( closeTimer )
        {
            clearTimeout(closeTimer);
            closeTimer = 0;
        }
    }

    /**
     * Offsets and scales the frame so its image sits exactly over the thumbnail.
     */
    function moveFrameOnto(thumbnail)
    {
        const from = thumbnail.getBoundingClientRect();
        const to = image.getBoundingClientRect();

        if ( ! from.width || ! to.width )
        {
            return;
        }

        frame.style.setProperty("--fx", `${from.left + from.width / 2 - (to.left + to.width / 2)}px`);
        frame.style.setProperty("--fy", `${from.top + from.height / 2 - (to.top + to.height / 2)}px`);
        frame.style.setProperty("--fs", String(from.width / to.width));
    }

    function resetFlipOffsets()
    {
        frame.style.removeProperty("--fx");
        frame.style.removeProperty("--fy");
        frame.style.removeProperty("--fs");
    }

    /**
     * Shows the caption (or the alt text when there is no caption) beside the image.
     */
    function updateNote(title)
    {
        const currentNote = query(".lightbox__note", sheet);

        if ( ! title )
        {
            currentNote?.remove();
            return;
        }

        const note = createElement("div", { class: "lightbox__note" },
            eyebrow ? createElement("p", { class: "lightbox__eyebrow", text: eyebrow }) : null,
            createElement("h2", { class: "lightbox__title", text: title }),
        );

        if ( currentNote )
        {
            currentNote.replaceWith(note);
        }
        else
        {
            sheet.append(note);
        }
    }

    /**
     * Builds the dialog the first time an image is opened.
     */
    function createDialog()
    {
        if ( dialog )
        {
            return;
        }

        image = createElement("img", { alt: "", decoding: "async" });
        frame = createElement("div", { class: "lightbox__frame" }, image);

        const closeButton = createElement("button", { class: "lightbox__close", type: "button", "aria-label": "Close", text: "✕" });
        closeButton.addEventListener("click", close);

        sheet = createElement("div", { class: "lightbox__sheet paper stitch" }, frame, closeButton);
        backdrop = createElement("div", { class: "lightbox__scrim" });
        dialog = createElement("dialog", { class: "lightbox" }, backdrop, sheet);

        // A click anywhere outside the sheet closes the dialog
        dialog.addEventListener("pointerdown", event =>
        {
            if ( ! event.target.closest(".lightbox__sheet") )
            {
                close();
            }
        });

        // Escape fires "cancel": prevent the instant close to play the closing animation instead
        dialog.addEventListener("cancel", event =>
        {
            event.preventDefault();
            close();
        });

        // "cancel" is not guaranteed for every Escape press, so listen to the key as well
        dialog.addEventListener("keydown", event =>
        {
            if ( event.key === "Escape" )
            {
                event.preventDefault();
                close();
            }
        });

        // The backdrop fade is the last transition of the closing animation
        dialog.addEventListener("transitionend", event =>
        {
            if ( isClosing && event.target === backdrop && event.propertyName === "opacity" )
            {
                finishClosing();
            }
        });

        document.body.append(dialog);
    }
}

/**
 * Wraps every image of the container in a button that opens the lightbox.
 * Figures marked with data-no-zoom are skipped.
 */
export function makeImagesZoomable(container)
{
    for ( const image of queryAll("figure img", container) )
    {
        if ( image.closest("[data-zoom], [data-no-zoom]") )
        {
            continue;
        }

        const label = getCaptionText(image.closest("figure")) || image.alt || "";

        const button = createElement("button", {
            class: "zoom",
            type: "button",
            "data-zoom": true,
            "aria-label": label ? `Expand image: ${label}` : "Expand image",
        });

        image.replaceWith(button);
        button.append(image);
    }
}

/**
 * Width / height of the image, from its attributes first because they are known before it loads.
 */
function getAspectRatio(image)
{
    const width = Number(image.getAttribute("width"));
    const height = Number(image.getAttribute("height"));

    if ( width > 0 && height > 0 )
    {
        return String(width / height);
    }

    if ( image.naturalWidth && image.naturalHeight )
    {
        return String(image.naturalWidth / image.naturalHeight);
    }

    if ( image.clientWidth && image.clientHeight )
    {
        return String(image.clientWidth / image.clientHeight);
    }

    return "1";
}

function getCaptionText(figure)
{
    return figure?.querySelector("figcaption")?.textContent.replace(/\s+/g, " ").trim() ?? "";
}

function isOnScreen(element)
{
    const rect = element.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight;
}
