const ARROW_LENGTH = 7;
const ARROW_ANGLE = Math.PI / 5;

/**
 * The graph nodes are HTML elements (so they reflow with the page):
 * the arrows between them are drawn on a canvas, from their rendered positions.
 */
for ( const graph of document.querySelectorAll("[data-graph-map]") )
{
    initDependencyGraph(graph);
}

function initDependencyGraph(graph)
{
    const canvas = graph.querySelector("canvas");
    const context = canvas.getContext("2d");

    if ( ! context )
    {
        return;
    }

    const nodesById = new Map([...graph.querySelectorAll("[data-node]")].map(node => [node.dataset.node, node]));

    const edges = [...graph.querySelectorAll("[data-depends-on]")].flatMap(node =>
        node.dataset.dependsOn.split(" ").map(targetId => [node, nodesById.get(targetId)]),
    );

    const drawEdges = () =>
    {
        const graphRect = graph.getBoundingClientRect();
        const pixelRatio = window.devicePixelRatio || 1;

        canvas.width = Math.ceil(graphRect.width * pixelRatio);
        canvas.height = Math.ceil(graphRect.height * pixelRatio);
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        context.strokeStyle = getComputedStyle(graph).color;
        context.lineWidth = 1.5;
        context.lineCap = "round";
        context.lineJoin = "round";
        context.beginPath();

        for ( const [source, target] of edges )
        {
            const from = source.getBoundingClientRect();
            const to = target.getBoundingClientRect();

            // From the bottom of the source node to the top of the target node
            const startX = from.left + from.width / 2 - graphRect.left;
            const startY = from.bottom - graphRect.top;
            const endX = to.left + to.width / 2 - graphRect.left;
            const endY = to.top - graphRect.top - 3;

            context.moveTo(startX, startY);
            context.lineTo(endX, endY);
            drawArrowHead(context, startX, startY, endX, endY);
        }

        context.stroke();
    };

    const resizeObserver = new ResizeObserver(drawEdges);
    resizeObserver.observe(graph);

    for ( const node of nodesById.values() )
    {
        resizeObserver.observe(node);
    }
}

function drawArrowHead(context, startX, startY, endX, endY)
{
    const angle = Math.atan2(endY - startY, endX - startX);

    context.moveTo(endX - ARROW_LENGTH * Math.cos(angle - ARROW_ANGLE), endY - ARROW_LENGTH * Math.sin(angle - ARROW_ANGLE));
    context.lineTo(endX, endY);
    context.lineTo(endX - ARROW_LENGTH * Math.cos(angle + ARROW_ANGLE), endY - ARROW_LENGTH * Math.sin(angle + ARROW_ANGLE));
}
