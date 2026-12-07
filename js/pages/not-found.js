// Loaded as a classic script in the <head> of 404.html, so old links are redirected before the page renders.
// GitHub Pages serves 404.html for any missing URL, which makes this the only place to handle moved pages.

const MOVED_PAGES = {
    "/project.html": "/projects/case-study.html",
    "/project-ar-pathfinding.html": "/projects/ar-pathfinding.html",
    "/project-operation-serval.html": "/projects/operation-serval.html",
    "/project-cybershen-showcase.html": "/projects/cybershen.html",
    "/project-dependency-graph.html": "/projects/dependency-graph.html",
    "/project-details-research.html": "/projects/ar-pathfinding.html",
    "/project-details-ARCity.html": "/projects/case-study.html?id=ar-city-builder",
    "/project-details-dataviz.html": "/projects/case-study.html?id=coffee-dataviz",
    "/project-details-gateway.html": "/projects/case-study.html?id=gateway",
    "/project-details-gaussians.html": "/projects/case-study.html?id=gaussian-splatting",
    "/project-details-goodreads.html": "/projects/case-study.html?id=goodreads",
    "/project-details-svg.html": "/projects/case-study.html?id=line-vectorization",
    "/project-details-wardrobe.html": "/projects/case-study.html?id=smart-wardrobe",
};

redirectMovedPage();

function redirectMovedPage()
{
    const newPath = Object.hasOwn(MOVED_PAGES, location.pathname) ? MOVED_PAGES[location.pathname] : null;

    if ( ! newPath )
    {
        return;
    }

    // Keep the old query string (e.g. ?id=goodreads) unless the new address already has one
    const search = newPath.includes("?") ? "" : location.search;
    location.replace(newPath + search + location.hash);
}
