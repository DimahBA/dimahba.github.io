import { query, queryAll } from "../utils/dom.js";

const EDGE_TOLERANCE = 1; // px, absorbs sub-pixel layout

/**
 * Opens the sticky notes of the wall one at a time, bigger and inside their theme,
 * and closes them from their button, Escape or a click elsewhere.
 * The notes are <details>, so they still open without JavaScript.
 */
export function initQuoteWall(wall)
{
    const notes = queryAll("[data-note]", wall);

    if ( notes.length === 0 )
    {
        return;
    }

    for ( const note of notes )
    {
        query("[data-note-close]", note)?.addEventListener("click", () => closeNote(note));
    }

    wall.addEventListener("keydown", event =>
    {
        const openNote = notes.find(note => note.open);

        if ( event.key === "Escape" && openNote )
        {
            closeNote(openNote);
        }
    });

    // Also covers browsers that ignore the name attribute, which keeps one note open at a time
    document.addEventListener("click", event =>
    {
        for ( const note of notes )
        {
            if ( note.open && ! note.contains(event.target) )
            {
                note.open = false;
            }
        }
    });

    markGrowingSides(notes);
    window.addEventListener("resize", () => markGrowingSides(notes));
}

function closeNote(note)
{
    note.open = false;
    query("summary", note)?.focus();
}

/** Tells each note which way to grow when opened, so it never spills out of its theme. */
function markGrowingSides(notes)
{
    for ( const note of notes )
    {
        const area = note.offsetParent;

        if ( ! area )
        {
            continue;
        }

        note.dataset.openX = findSide(note.offsetLeft, note.offsetWidth, area.clientWidth);
        note.dataset.openY = findSide(note.offsetTop, note.offsetHeight, area.clientHeight);
    }
}

/** A note on an edge of its theme grows away from that edge; any other note grows from its centre. */
function findSide(position, size, areaSize)
{
    if ( position <= EDGE_TOLERANCE )
    {
        return "start";
    }

    if ( position + size >= areaSize - EDGE_TOLERANCE )
    {
        return "end";
    }

    return "center";
}
