import { hostLines, topics } from "../data/qa.js";
import { createElement } from "../utils/dom.js";
import { wait } from "../utils/motion.js";
import { renderRichText } from "../utils/rich-text.js";
import { renderStamp } from "./stamp.js";

// These durations mirror the CSS transitions, keep them in sync:
// --dur-fly in css/home.css, --dur-fold × --ripple and --say-out in css/components.css
const FLY_DURATION = 520;
const UNFOLD_DURATION = 420 * 1.4;
const BUBBLE_FADE_DURATION = 180;

// The letter starts unfolding a little after the middle of its flight
const UNFOLD_START = 0.55;

/**
 * The Q&A jar: clicking a folded slip makes the letter fly out and unfold,
 * clicking anywhere (or pressing Escape) folds it back into the jar.
 */
export function initQaJar({ stage, slipList, note, bubble, fields })
{
    const slips = new Map();
    let openTopicId = null;
    let isAnimating = false;
    let runId = 0;
    let bubbleTimer = null;

    topics.forEach(createSlip);

    function createSlip(topic, index)
    {
        const button = createElement("button", { class: "slip", type: "button", onclick: () => takeOut(topic.id) },
            createElement("span", { class: "slip__flap" },
                createElement("span", { class: "slip__q", text: topic.text }),
            ),
        );

        const slot = createElement("li", { class: "jar__slot", "data-tint": topic.tint }, button);

        slips.set(topic.id, { topic, index, slot, button });
        slipList.append(slot);
    }

    function say(state)
    {
        bubble.classList.add("is-swap");
        clearTimeout(bubbleTimer);

        // Change the text once the bubble has faded out
        bubbleTimer = setTimeout(() =>
        {
            bubble.textContent = hostLines[state];
            bubble.classList.remove("is-swap");
        }, BUBBLE_FADE_DURATION);
    }

    function fillNote(topic, index)
    {
        note.dataset.tint = topic.tint;
        fields.from.textContent = `from the jar · nº ${index + 1}`;
        fields.question.textContent = topic.text;
        fields.cover.textContent = topic.text;
        fields.answer.replaceChildren(...renderRichText(topic.answer));
        fields.ps.textContent = topic.ps;
        fields.art.replaceChildren(renderStamp(topic.art) ?? "");
    }

    /**
     * Gives CSS the slip's position, size and angle, so the letter can fly from it and back to it.
     */
    function placeNoteOnSlip(slot)
    {
        const slotRect = slot.getBoundingClientRect();
        const stageRect = stage.getBoundingClientRect();
        const offsetX = slotRect.left + slotRect.width / 2 - (stageRect.left + stageRect.width / 2);
        const offsetY = slotRect.top + slotRect.height / 2 - (stageRect.top + stageRect.height / 2);

        note.style.setProperty("--from-x", `${offsetX}px`);
        note.style.setProperty("--from-y", `${offsetY}px`);
        note.style.setProperty("--from-scale", String(slot.offsetWidth / note.offsetWidth));
        note.style.setProperty("--from-rot", getComputedStyle(slot).rotate);

        // Force a reflow so this pose is the starting point of the flight
        void note.offsetWidth;
    }

    async function takeOut(topicId)
    {
        if ( isAnimating || openTopicId )
        {
            return;
        }

        const slip = slips.get(topicId);

        if ( ! slip )
        {
            return;
        }

        isAnimating = true;
        openTopicId = topicId;
        const currentRun = runId;

        fillNote(slip.topic, slip.index);
        placeNoteOnSlip(slip.slot);

        const slipHadFocus = document.activeElement === slip.button;
        slip.button.disabled = true;
        slip.slot.classList.add("is-out");
        note.classList.add("is-out");
        stage.classList.add("has-note");
        say("taken");

        await wait(FLY_DURATION * UNFOLD_START);

        if ( currentRun !== runId )
        {
            return;
        }

        note.classList.add("is-open");
        await wait(UNFOLD_DURATION);

        if ( currentRun !== runId )
        {
            return;
        }

        say("open");
        isAnimating = false;

        if ( slipHadFocus || isFocusLost() )
        {
            note.focus({ preventScroll: true });
        }
    }

    async function putBack()
    {
        if ( isAnimating || ! openTopicId )
        {
            return;
        }

        isAnimating = true;
        const currentRun = runId;
        const slip = slips.get(openTopicId);

        note.classList.remove("is-open");
        say("idle");
        await wait(UNFOLD_DURATION);

        if ( currentRun !== runId )
        {
            return;
        }

        note.classList.add("is-back");
        note.classList.remove("is-out");
        stage.classList.remove("has-note");
        await wait(FLY_DURATION);

        if ( currentRun !== runId )
        {
            return;
        }

        const noteHadFocus = note.contains(document.activeElement);
        note.classList.remove("is-back");
        slip.slot.classList.remove("is-out");
        slip.button.disabled = false;
        openTopicId = null;
        isAnimating = false;

        if ( noteHadFocus || isFocusLost() )
        {
            slip.button.focus({ preventScroll: true });
        }
    }

    /**
     * Instantly puts everything back in the jar (used when the section scrolls out of view).
     */
    function reset()
    {
        runId++;
        openTopicId = null;
        isAnimating = false;
        clearTimeout(bubbleTimer);

        note.classList.remove("is-out", "is-open", "is-back");
        stage.classList.remove("has-note");

        for ( const { slot, button } of slips.values() )
        {
            slot.classList.remove("is-out");
            button.disabled = false;
        }

        bubble.classList.remove("is-swap");
        bubble.textContent = hostLines.idle;
    }

    // Any click in the room puts the letter back, except on a link inside it
    stage.addEventListener("click", event =>
    {
        if ( openTopicId && ! event.target.closest("a") )
        {
            putBack();
        }
    });

    stage.addEventListener("keydown", event =>
    {
        if ( ! openTopicId )
        {
            return;
        }

        const isActivationKey = event.key === "Enter" || event.key === " ";

        if ( event.key === "Escape" || (isActivationKey && event.target === note) )
        {
            event.preventDefault();
            event.stopPropagation();
            putBack();
        }
    });

    reset();

    return { reset };
}

// Focus is "lost" when the element that had it was disabled or hidden
function isFocusLost()
{
    return ! document.activeElement || document.activeElement === document.body;
}
