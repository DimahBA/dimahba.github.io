# Buttercup Café

Follow [CLAUDE.md](CLAUDE.md) for repository conventions, art direction, and case-study writing. The portfolio uses plain HTML, CSS, and ES modules.

## Design references

- [Base styles](css/base.css) define the live palette, typography, spacing, page layout, focus styles, and motion defaults. Use the semantic color and font variables and the existing `--fs-*` and `--sp-*` scales where they fit.
- [Component styles](css/components.css) and the [component guide](.design-sync/conventions.md) show how to reuse the paper surfaces, stitched edges, buttons, speech panels, and project cards. Follow the live CSS for current values and behavior.
- [Homepage styles](css/home.css) and [homepage markup](index.html) define the café hero, Q&A jar, and project board. Use [project.css](css/project.css) for the standard case-study layout and [case-scroll.css](css/case-scroll.css) for bespoke case studies.

## Typography and art direction

- Use Space Grotesk for headings and UI labels (`--ff-display`). Use Baloo 2 at weight 600 for body copy and dialogue (`--ff-body`, `--fw-body`). Use the existing fallback stacks, heading scale, line heights, and reading measure from `base.css`. Preserve intentional font overrides within themed case studies.
- Keep the picture-book café character through the existing pixel art, warm inks, paper, and stitching. Keep pixel art crisp and preserve the shared size, padding, and alignment of the project-card deck.
- Keep motion short and eased, with a reduced-motion equivalent. Preserve keyboard focus visibility and make important links easy to identify and reach.

## Homepage and verification

- For hero changes, check the desktop and mobile compositions. At `48rem` and below, the current homepage hides the research descriptor and affiliation and moves the portrait above the dialogue. If the brief changes what visitors should learn or do first, account for that mobile layout explicitly.
- Treat generated mockups as references for layout and hierarchy. Implement them with the existing fonts, tokens, and original assets.
- For visible changes, preview the affected page at desktop and mobile widths. Check text wrapping, clipping, keyboard focus, and the main action on each layout. Report what you verified and include a screenshot of the change.
