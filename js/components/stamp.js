import { sprites } from "../data/sprites.js";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const FRAME_SIZE = 3;
const FRAME_PALETTE = {
    P: "var(--stamp-paper)",
    G: "var(--stamp-ground)",
};

/**
 * Draws a sprite as a postage stamp: the drawing inside a pixel frame with a perforated edge.
 */
export function renderStamp(spriteName)
{
    const sprite = sprites[spriteName];

    if ( ! sprite )
    {
        return null;
    }

    const width = sprite.rows[0].length + FRAME_SIZE * 2;
    const height = sprite.rows.length + FRAME_SIZE * 2;
    const rows = [];

    for ( let y = 0; y < height; y++ )
    {
        let row = "";

        for ( let x = 0; x < width; x++ )
        {
            row += getStampPixel(sprite, x, y, width, height);
        }

        rows.push(row);
    }

    return drawPixelArt(rows, { ...sprite.palette, ...FRAME_PALETTE });
}

function getStampPixel(sprite, x, y, width, height)
{
    const isEdgeColumn = x === 0 || x === width - 1;
    const isEdgeRow = y === 0 || y === height - 1;

    // Perforated outer edge: one pixel out of two, corners left empty
    if ( isEdgeColumn || isEdgeRow )
    {
        const isCorner = isEdgeColumn && isEdgeRow;
        return ! isCorner && (x + y) % 2 === 1 ? "P" : ".";
    }

    const isFrame = x < FRAME_SIZE || y < FRAME_SIZE || x >= width - FRAME_SIZE || y >= height - FRAME_SIZE;

    if ( isFrame )
    {
        return "P";
    }

    const pixel = sprite.rows[y - FRAME_SIZE][x - FRAME_SIZE];
    return pixel === "." ? "G" : pixel;
}

/**
 * Builds an <svg> from a pixel grid. Consecutive pixels of the same colour
 * are merged into a single <rect> to keep the number of nodes low.
 */
function drawPixelArt(rows, palette)
{
    const svg = document.createElementNS(SVG_NAMESPACE, "svg");
    svg.setAttribute("viewBox", `0 0 ${rows[0].length} ${rows.length}`);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.style.shapeRendering = "crispEdges";

    rows.forEach((row, y) =>
    {
        let x = 0;

        while ( x < row.length )
        {
            const pixel = row[x];
            let runLength = 1;

            while ( row[x + runLength] === pixel )
            {
                runLength++;
            }

            const color = palette[pixel];

            if ( color )
            {
                const rect = document.createElementNS(SVG_NAMESPACE, "rect");
                rect.setAttribute("x", String(x));
                rect.setAttribute("y", String(y));
                rect.setAttribute("width", String(runLength));
                rect.setAttribute("height", "1");
                // Set through style because the fill attribute doesn't accept var()
                rect.style.fill = color;
                svg.append(rect);
            }

            x += runLength;
        }
    });

    return svg;
}
