const ALLOWED_PROTOCOLS = ["http:", "https:", "mailto:"];

export const query = (selector, root = document) => root.querySelector(selector);

export const queryAll = (selector, root = document) => [...root.querySelectorAll(selector)];

/**
 * Returns the URL unchanged if it resolves to a safe protocol, "#" otherwise
 * (blocks "javascript:", "data:", etc.).
 */
export function safeUrl(url)
{
    if ( typeof url !== "string" )
    {
        return "#";
    }

    try
    {
        const { protocol } = new URL(url, document.baseURI);
        return ALLOWED_PROTOCOLS.includes(protocol) ? url : "#";
    }
    catch
    {
        return "#";
    }
}

/**
 * Creates an element without ever touching innerHTML.
 *
 *     createElement("a", { class: "card", href: "/about", text: "About" }, ...children)
 *
 * Props starting with "--" become CSS custom properties, "on*" props become event listeners.
 */
export function createElement(tag, props = {}, ...children)
{
    const element = document.createElement(tag);

    for ( const [key, value] of Object.entries(props) )
    {
        if ( value === null || value === undefined || value === false )
        {
            continue;
        }

        if ( key === "class" )
        {
            element.className = value;
        }
        else if ( key === "text" )
        {
            element.textContent = value;
        }
        else if ( key === "href" || key === "src" )
        {
            element.setAttribute(key, safeUrl(value));
        }
        else if ( key.startsWith("--") )
        {
            element.style.setProperty(key, value);
        }
        else if ( key.startsWith("on") && typeof value === "function" )
        {
            element.addEventListener(key.slice(2).toLowerCase(), value);
        }
        else if ( value === true )
        {
            element.setAttribute(key, "");
        }
        else
        {
            element.setAttribute(key, value);
        }
    }

    const validChildren = children.flat().filter(child => child !== null && child !== undefined && child !== false);
    element.append(...validChildren);

    return element;
}

export function setAriaCurrent(element, isCurrent)
{
    if ( isCurrent )
    {
        element.setAttribute("aria-current", "true");
    }
    else
    {
        element.removeAttribute("aria-current");
    }
}
