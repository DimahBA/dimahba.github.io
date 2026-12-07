# Buttercup Café

My portfolio, styled as a small pixel-art café: [dimahba.github.io](https://dimahba.github.io)

Plain HTML, CSS and vanilla JavaScript (ES modules). No framework, no bundler, no build step: the repository is served as-is by GitHub Pages.

## Run it locally

ES modules don't load from `file://`, so serve the folder with any static server, for example:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Structure

```
index.html                  Home page: hero, Q&A jar, project board, shelf
404.html                    Not-found page, also redirects the old project URLs
projects/
    case-study.html         Template filled from js/data/projects.js (case-study.html?id=goodreads)
    ar-pathfinding.html     Long-form case studies, written directly in HTML
    cybershen.html
    dependency-graph.html
    operation-serval.html
css/
    base.css                Design tokens, reset, typography, layout primitives
    components.css          Shared components: paper, stitching, buttons, cards, Q&A note
    home.css                Home page sections
    case-study.css          Case study template
    long-form.css           Long-form case studies
    lightbox.css            Image lightbox
    not-found.css           404 page
js/
    pages/                  One entry point per page
    components/             UI behaviours: project board, Q&A jar, lightbox, typewriter...
    utils/                  Small helpers: DOM, math, motion, visibility, rich text
    data/                   Content: projects, Q&A copy, pixel-art sprites
static/                     Images, pixel art and videos
```

## How it works

- **JavaScript only manages state.** Scripts toggle a class or a data attribute (`is-in`, `data-visible`) or write a CSS custom property (`--x`, `--progress`), and the stylesheets decide what it looks like.
- **Progressive enhancement.** The home page is fully readable without JavaScript: the Q&A jar falls back to a list of `<details>`, the project board to a plain stack of cards.
- **Accessible motion.** Every animation has a `prefers-reduced-motion` alternative.
- **No `innerHTML`.** Elements are created with `createElement` and text always goes through `textContent`, so content can never inject markup.

## Code style

4-space indentation, opening braces on their own line, double quotes. See `.editorconfig`.
