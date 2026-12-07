/**
 * Calls onEnter / onLeave every time the element crosses the visibility threshold.
 */
export function observeVisibility(element, { threshold = 0.25, onEnter, onLeave })
{
    if ( ! element )
    {
        return;
    }

    let isVisible = false;

    const observer = new IntersectionObserver(([entry]) =>
    {
        if ( entry.isIntersecting === isVisible )
        {
            return;
        }

        isVisible = entry.isIntersecting;

        if ( isVisible )
        {
            onEnter?.();
        }
        else
        {
            onLeave?.();
        }
    }, { threshold });

    observer.observe(element);
}

/**
 * Calls the callback the first time the element becomes visible, then stops observing it.
 */
export function onFirstVisible(element, threshold, callback)
{
    if ( ! element )
    {
        return;
    }

    const observer = new IntersectionObserver(([entry]) =>
    {
        if ( entry.isIntersecting )
        {
            observer.disconnect();
            callback();
        }
    }, { threshold });

    observer.observe(element);
}
