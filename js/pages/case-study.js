import { projects } from "../data/projects.js";
import { createElement, query } from "../utils/dom.js";
import { initLightbox, makeImagesZoomable } from "../components/lightbox.js";

const SITE_URL = "https://dimahba.github.io/";
const YOUTUBE_ID_PATTERN = /^[\w-]{11}$/;
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

const requestedId = new URLSearchParams(location.search).get("id");

// Own-property check, so that ids like "__proto__" or "toString" are not treated as projects
const requestedProject = requestedId && Object.hasOwn(projects, requestedId) ? projects[requestedId] : null;

if ( requestedProject?.page )
{
    // This project has its own page
    location.replace(requestedProject.page);
}
else
{
    if ( requestedProject )
    {
        renderProject(requestedId, requestedProject);
    }
    else if ( requestedId )
    {
        renderNotFound();
    }
    else
    {
        renderProjectIndex();
    }

    document.body.removeAttribute("data-loading");
}

function renderProject(id, project)
{
    document.documentElement.dataset.theme = project.theme ?? "moss";
    updateMetaTags(id, project);

    if ( project.badge )
    {
        const badge = query("[data-slot='badge']");
        badge.textContent = project.badge;
        badge.hidden = false;
    }

    query("[data-slot='title']").textContent = project.title;

    const tags = (project.tags ?? []).map(tag => createElement("li", { class: "chip", text: tag }));
    query("[data-slot='tags']").replaceChildren(...tags);

    const body = query("[data-slot='body']");
    body.replaceChildren(...createBody(project));

    makeImagesZoomable(body);
    initLightbox(body, { eyebrow: project.title });
}

/**
 * Builds the content blocks, with each polaroid placed just before the block it is anchored to.
 * The polaroids sit in the side columns, spanning the grid rows between their anchor and the next polaroid.
 */
function createBody(project)
{
    const blocks = project.body ?? [];
    const polaroids = project.polaroids ?? [];
    const polaroidRows = computePolaroidRows(polaroids, blocks.length);
    const elements = [];

    blocks.forEach((block, index) =>
    {
        for ( const polaroid of polaroids )
        {
            if ( getAnchorIndex(polaroid, blocks.length) !== index )
            {
                continue;
            }

            const { start, end } = polaroidRows.get(polaroid);
            const element = createPolaroid(polaroid);
            element.style.setProperty("--row-start", String(start));
            element.style.setProperty("--row-end", String(end));
            elements.push(element);
        }

        const element = createBlock(block);

        if ( element )
        {
            element.style.setProperty("--row", String(index + 1));
            elements.push(element);
        }
    });

    return elements;
}

/**
 * Index of the block a polaroid sits beside, clamped to the existing blocks.
 */
function getAnchorIndex(polaroid, blockCount)
{
    const anchor = polaroid.anchor ?? 0;

    if ( ! Number.isFinite(anchor) )
    {
        return 0;
    }

    return Math.min(Math.max(Math.trunc(anchor), 0), Math.max(blockCount - 1, 0));
}

function getSide(polaroid)
{
    return polaroid.side === "left" ? "left" : "right";
}

/**
 * Gives each polaroid a range of grid rows, from its anchor to the next polaroid on the same side,
 * so that two polaroids never overlap.
 */
function computePolaroidRows(polaroids, blockCount)
{
    const rows = new Map();
    const lastRow = Math.max(blockCount, 1) + 1;

    for ( const side of ["left", "right"] )
    {
        const column = polaroids
            .filter(polaroid => getSide(polaroid) === side)
            .sort((a, b) => getAnchorIndex(a, blockCount) - getAnchorIndex(b, blockCount));

        let nextFreeRow = 1;

        column.forEach((polaroid, index) =>
        {
            const start = Math.max(getAnchorIndex(polaroid, blockCount) + 1, nextFreeRow);
            const nextPolaroid = column[index + 1];
            const end = nextPolaroid
                ? Math.max(getAnchorIndex(nextPolaroid, blockCount) + 1, start + 1)
                : Math.max(lastRow, start + 1);

            rows.set(polaroid, { start, end });
            nextFreeRow = end;
        });
    }

    return rows;
}

function createBlock(block)
{
    if ( block.p )
    {
        return createElement("p", { class: "case__p", text: block.p });
    }

    if ( block.h2 )
    {
        return createElement("h2", { class: "case__h2", text: block.h2 });
    }

    if ( block.list )
    {
        return createElement("ul", { class: "case__list" }, block.list.map(item => createElement("li", { text: item })));
    }

    if ( block.img )
    {
        return createFigure(block.img);
    }

    if ( block.video )
    {
        return createVideo(block.video);
    }

    if ( block.link )
    {
        return createElement("p", { class: "case__link" },
            createElement("a", { href: block.link.href, text: block.link.label, target: "_blank", rel: "noopener" }),
        );
    }

    return null;
}

function createFigure(image)
{
    return createElement("figure", { class: "case__figure" },
        createElement("img", {
            src: image.src,
            alt: image.alt ?? "",
            width: image.width,
            height: image.height,
            "--fig-ar": image.width && image.height ? String(image.width / image.height) : null,
            loading: "lazy",
            decoding: "async",
        }),
        image.caption ? createElement("figcaption", { text: image.caption }) : null,
    );
}

function createPolaroid(polaroid)
{
    return createElement("div", { class: "gutter", "data-side": getSide(polaroid) },
        createElement("figure", { class: "polaroid", "--rot": `${polaroid.rotation ?? 0}deg` },
            createElement("img", {
                src: polaroid.src,
                alt: polaroid.alt ?? "",
                width: polaroid.width,
                height: polaroid.height,
                loading: "lazy",
                decoding: "async",
            }),
            polaroid.caption ? createElement("figcaption", { text: polaroid.caption }) : null,
        ),
    );
}

/**
 * YouTube video shown as a thumbnail with a play button: the player is only loaded on click.
 */
function createVideo(video)
{
    if ( ! YOUTUBE_ID_PATTERN.test(video.id ?? "") )
    {
        return null;
    }

    const frame = createElement("div", { class: "case__video-frame", "--ar": video.aspect ?? "16 / 9" });

    const thumbnail = createElement("img", {
        src: `https://img.youtube.com/vi/${video.id}/maxresdefault.jpg`,
        alt: "",
        loading: "lazy",
    });

    // Not every video has a max resolution thumbnail
    thumbnail.addEventListener("error", () =>
    {
        thumbnail.src = `https://img.youtube.com/vi/${video.id}/hqdefault.jpg`;
    }, { once: true });

    const playButton = createElement("button", {
        class: "case__play",
        type: "button",
        "aria-label": `Play video: ${video.title ?? "project demo"}`,
    }, createPlayIcon());

    playButton.addEventListener("click", () =>
    {
        frame.replaceChildren(createElement("iframe", {
            src: `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0&modestbranding=1`,
            title: video.title ?? "Project video",
            allow: "autoplay; encrypted-media; picture-in-picture; fullscreen",
            referrerpolicy: "strict-origin-when-cross-origin",
            loading: "lazy",
            frameborder: "0",
        }));
    });

    frame.append(thumbnail, playButton);

    return createElement("div", { class: "case__video" }, frame);
}

function createPlayIcon()
{
    const svg = document.createElementNS(SVG_NAMESPACE, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "#fffdef");
    svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS(SVG_NAMESPACE, "path");
    path.setAttribute("d", "M8 5v14l11-7z");
    svg.append(path);

    return svg;
}

function updateMetaTags(id, project)
{
    const url = `${SITE_URL}projects/case-study.html?id=${encodeURIComponent(id)}`;
    const image = getFirstImage(project);

    document.title = `${project.title} — Dimah`;

    setMetaContent("meta[name='description']", project.summary ?? "");
    setMetaContent("meta[property='og:title']", project.title);
    setMetaContent("meta[property='og:description']", project.summary ?? "");
    setMetaContent("meta[property='og:url']", url);

    if ( image )
    {
        setMetaContent("meta[property='og:image']", new URL(image, SITE_URL).href);
    }

    const canonical = query("link[rel='canonical']");

    if ( canonical )
    {
        canonical.href = url;
    }
}

function getFirstImage(project)
{
    const bodyImage = project.body?.find(block => block.img)?.img?.src;
    return bodyImage ?? project.polaroids?.[0]?.src ?? null;
}

function setMetaContent(selector, value)
{
    query(selector)?.setAttribute("content", value);
}

/**
 * Without an id, the page lists every project.
 */
function renderProjectIndex()
{
    document.documentElement.dataset.theme = "moss";
    document.title = "Projects — Dimah";
    query("[data-slot='title']").textContent = "All projects";
    query("[data-slot='body']").replaceChildren(createElement("div", { class: "notfound" }, createProjectList()));
}

function renderNotFound()
{
    document.documentElement.dataset.theme = "butter";
    document.title = "Not found — Dimah";
    document.head.append(createElement("meta", { name: "robots", content: "noindex" }));

    query("[data-slot='title']").textContent = "This table's empty";
    query("[data-slot='body']").replaceChildren(
        createElement("div", { class: "notfound" },
            createElement("p", {
                class: "case__p",
                text: "There's no case study at this address — it may have been renamed. Here's everything that is on the menu:",
            }),
            createProjectList(),
        ),
    );
}

function createProjectList()
{
    const links = Object.entries(projects).map(([id, project]) => createElement("a", {
        class: "chip-link stitch",
        href: project.page ?? `case-study.html?id=${encodeURIComponent(id)}`,
        text: project.title,
    }));

    return createElement("div", { class: "notfound__list" }, links);
}
