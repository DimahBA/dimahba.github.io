import { createElement } from "./dom.js";

/**
 * Rich text is a list of runs: a plain string, { text, bold: true } or { text, href }.
 * Each run becomes a text node or an element, so copy is never parsed as HTML.
 */
export function renderRichText(runs)
{
    return runs.map(run =>
    {
        if ( typeof run === "string" )
        {
            return document.createTextNode(run);
        }

        if ( run.href )
        {
            const isExternal = /^https?:/.test(run.href);
            return createElement("a", { href: run.href, rel: isExternal ? "noopener" : null, text: run.text });
        }

        if ( run.bold )
        {
            return createElement("strong", { text: run.text });
        }

        return document.createTextNode(run.text);
    });
}
