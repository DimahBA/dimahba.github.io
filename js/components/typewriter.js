import { prefersReducedMotion, wait } from "../utils/motion.js";

const PUNCTUATION = ".,!?;:";

/**
 * Types and erases rich text (see js/utils/rich-text.js) one character at a time.
 * Starting a new animation cancels the one in progress.
 */
export class Typewriter
{
    #runId = 0;
    #textNodes = [];

    constructor(target, caret, { typeDelay = 22, eraseDelay = 11, punctuationPause = 300, keepCaretWhenIdle = true } = {})
    {
        this.target = target;
        this.caret = caret;
        this.typeDelay = typeDelay;
        this.eraseDelay = eraseDelay;
        this.punctuationPause = punctuationPause;
        this.keepCaretWhenIdle = keepCaretWhenIdle;
    }

    stop()
    {
        this.#runId++;
    }

    clear()
    {
        this.stop();
        this.target.replaceChildren();
        this.#textNodes = [];
        this.#setCaretVisible(false);
    }

    /**
     * Displays the text instantly.
     */
    show(runs)
    {
        this.stop();
        this.#prepareTextNodes(runs, true);
        this.#setCaretVisible(false);
    }

    /**
     * Resolves to true when the text is fully typed, false if it was interrupted.
     */
    async type(runs)
    {
        if ( prefersReducedMotion() )
        {
            this.show(runs);
            return true;
        }

        const runId = ++this.#runId;
        const parts = this.#prepareTextNodes(runs, false);
        this.#setCaretVisible(true);

        for ( const { node, text } of parts )
        {
            for ( const character of text )
            {
                if ( runId !== this.#runId )
                {
                    return false;
                }

                node.data += character;

                const isPunctuation = PUNCTUATION.includes(character);
                await wait(isPunctuation ? this.punctuationPause : this.typeDelay + Math.random() * 18);
            }
        }

        return this.#finish(runId);
    }

    /**
     * Resolves to true when the text is fully erased, false if it was interrupted.
     */
    async erase()
    {
        if ( prefersReducedMotion() )
        {
            this.clear();
            return true;
        }

        const runId = ++this.#runId;
        this.#setCaretVisible(true);

        for ( const node of [...this.#textNodes].reverse() )
        {
            while ( node.data.length > 0 )
            {
                if ( runId !== this.#runId )
                {
                    return false;
                }

                node.data = node.data.slice(0, -1);
                await wait(this.eraseDelay);
            }
        }

        return this.#finish(runId);
    }

    #finish(runId)
    {
        const isFinished = runId === this.#runId;

        if ( isFinished && ! this.keepCaretWhenIdle )
        {
            this.#setCaretVisible(false);
        }

        return isFinished;
    }

    #setCaretVisible(isVisible)
    {
        this.caret?.classList.toggle("is-on", isVisible);
    }

    /**
     * Builds one text node per run (wrapped in <strong> when bold), either filled or empty.
     */
    #prepareTextNodes(runs, isFilled)
    {
        this.target.replaceChildren();
        this.#textNodes = [];

        return runs.map(run =>
        {
            const isPlainText = typeof run === "string";
            const text = isPlainText ? run : run.text;
            const node = document.createTextNode(isFilled ? text : "");

            if ( ! isPlainText && run.bold )
            {
                const strong = document.createElement("strong");
                strong.append(node);
                this.target.append(strong);
            }
            else
            {
                this.target.append(node);
            }

            this.#textNodes.push(node);
            return { node, text };
        });
    }
}
