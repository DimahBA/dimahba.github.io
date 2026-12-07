import { createElement, queryAll } from "../utils/dom.js";

const REFRESH_INTERVAL = 20_000;

// Seven-segment display: a top, b top-right, c bottom-right, d bottom, e bottom-left, f top-left, g middle
const SEGMENTS = ["a", "b", "c", "d", "e", "f", "g"];
const DIGIT_SEGMENTS = ["abcdef", "bc", "abged", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];

/**
 * Shows the current time in Paris on the seven-segment clock of the shelf.
 */
export function initClock({ card, display, label })
{
    if ( ! card || ! display )
    {
        return;
    }

    const digitSlots = queryAll(".led__digit", display);
    digitSlots.forEach(createSegments);

    const parisTime = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Paris",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    });

    let displayedTime = null;

    const refresh = () =>
    {
        const time = parisTime.format(new Date());

        if ( time === displayedTime )
        {
            return;
        }

        displayedTime = time;

        const digits = time.replace(/\D/g, "");
        digitSlots.forEach((slot, index) => showDigit(slot, Number(digits[index])));

        if ( label )
        {
            label.textContent = time;
            label.dateTime = time;
        }
    };

    refresh();
    setInterval(refresh, REFRESH_INTERVAL);

    // Background tabs throttle timers: refresh as soon as the tab is visible again
    document.addEventListener("visibilitychange", () =>
    {
        if ( ! document.hidden )
        {
            refresh();
        }
    });
}

function createSegments(digitSlot)
{
    for ( const segment of SEGMENTS )
    {
        digitSlot.append(createElement("i", { class: `seg seg--${segment}`, "data-seg": segment }));
    }
}

function showDigit(digitSlot, digit)
{
    const litSegments = DIGIT_SEGMENTS[digit] ?? "";

    for ( const segment of digitSlot.children )
    {
        segment.classList.toggle("is-on", litSegments.includes(segment.dataset.seg));
    }
}
