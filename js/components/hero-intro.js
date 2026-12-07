import { introLines } from "../data/qa.js";
import { createElement } from "../utils/dom.js";
import { renderRichText } from "../utils/rich-text.js";

/**
 * The hero dialogue box: types one line, waits for a click, erases it and types the next.
 * Clicking while a line is being typed shows the whole line at once.
 */
export function createHeroIntro(typewriter, { panel, nextButton, lineElement })
{
    // "idle" → "typing" → "waiting" (for a click) → ... → "done" after the last line
    let state = "idle";
    let lineIndex = 0;
    let runId = 0;

    const isLastLine = index => index === introLines.length - 1;

    function setState(newState)
    {
        state = newState;

        if ( nextButton )
        {
            nextButton.hidden = newState !== "waiting";
        }

        panel?.classList.toggle("is-typing", newState === "typing");
        panel?.classList.toggle("is-ready", newState === "waiting");
    }

    async function typeLine(index)
    {
        const currentRun = ++runId;
        lineIndex = index;
        setState("typing");

        const isFinished = await typewriter.type(introLines[index]);

        if ( ! isFinished || currentRun !== runId )
        {
            return;
        }

        setState(isLastLine(index) ? "done" : "waiting");
    }

    async function advance()
    {
        if ( state === "typing" )
        {
            typewriter.show(introLines[lineIndex]);
            setState(isLastLine(lineIndex) ? "done" : "waiting");
            return;
        }

        if ( state !== "waiting" )
        {
            return;
        }

        const currentRun = ++runId;
        setState("idle");

        const isErased = await typewriter.erase();

        if ( ! isErased || currentRun !== runId )
        {
            return;
        }

        typeLine(lineIndex + 1);
    }

    function play()
    {
        if ( state === "idle" )
        {
            typeLine(0);
        }
    }

    function reset()
    {
        runId++;
        lineIndex = 0;
        setState("idle");
        typewriter.clear();
    }

    reserveLineHeight(lineElement);
    panel?.addEventListener("click", advance);

    return { play, reset };
}

/**
 * Adds every line as an invisible copy, so the box is sized for the longest one
 * and doesn't change height while lines are typed.
 */
function reserveLineHeight(lineElement)
{
    if ( ! lineElement )
    {
        return;
    }

    for ( const line of introLines )
    {
        lineElement.append(createElement("span", { class: "saypanel__ghost" }, renderRichText(line)));
    }
}
