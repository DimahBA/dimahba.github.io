const DRAG_THRESHOLD = 4; // px a press must travel before it becomes a drag

/** Lets a mouse drag the wall sideways like a canvas; touch and trackpads already scroll it natively. */
export function initBoardScroller(board)
{
    let pointerId = null;
    let startX = 0;
    let startScrollLeft = 0;
    let isDragging = false;
    let wasDragged = false;

    board.addEventListener("pointerdown", event =>
    {
        const isMainMouseButton = event.pointerType === "mouse" && event.button === 0;

        wasDragged = false;

        // Links, buttons and an opened note keep their own clicks and text selection
        if ( ! isMainMouseButton || event.target.closest("a, button, [data-note-open]") )
        {
            return;
        }

        pointerId = event.pointerId;
        startX = event.clientX;
        startScrollLeft = board.scrollLeft;
    });

    board.addEventListener("pointermove", event =>
    {
        if ( event.pointerId !== pointerId )
        {
            return;
        }

        const distance = event.clientX - startX;

        if ( ! isDragging && Math.abs(distance) > DRAG_THRESHOLD )
        {
            isDragging = true;
            board.setAttribute("data-dragging", "");
            board.setPointerCapture(pointerId);
            window.getSelection()?.removeAllRanges();
        }

        if ( isDragging )
        {
            board.scrollLeft = startScrollLeft - distance;
        }
    });

    function stopDragging(event)
    {
        if ( event.pointerId !== pointerId )
        {
            return;
        }

        // A cancelled pointer has already lost its capture, and releasing it again would throw
        if ( board.hasPointerCapture(pointerId) )
        {
            board.releasePointerCapture(pointerId);
        }

        board.removeAttribute("data-dragging");
        wasDragged = isDragging;
        pointerId = null;
        isDragging = false;
    }

    board.addEventListener("pointerup", stopDragging);
    board.addEventListener("pointercancel", stopDragging);

    // The click that ends a drag must not open the note the mouse was released on
    board.addEventListener("click", event =>
    {
        if ( wasDragged )
        {
            event.preventDefault();
            event.stopPropagation();
            wasDragged = false;
        }
    }, { capture: true });
}
