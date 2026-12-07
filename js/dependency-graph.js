/* The labels are HTML so they reflow with the page. Draw each connector
   from the rendered label positions, including when the paper cards stack. */
for (const map of document.querySelectorAll("[data-graph-map]")) {
	const canvas = map.querySelector("canvas");
	const context = canvas.getContext("2d");
	if (!context) continue;

	const nodes = new Map([...map.querySelectorAll("[data-node]")]
		.map((node) => [node.dataset.node, node]));
	const edges = [...map.querySelectorAll("[data-depends-on]")]
		.flatMap((node) => node.dataset.dependsOn.split(" ")
			.map((target) => [node, nodes.get(target)]));

	function drawEdges() {
		const bounds = map.getBoundingClientRect();
		const scale = window.devicePixelRatio || 1;
		canvas.width = Math.ceil(bounds.width * scale);
		canvas.height = Math.ceil(bounds.height * scale);
		context.setTransform(scale, 0, 0, scale, 0, 0);
		context.strokeStyle = getComputedStyle(map).color;
		context.lineWidth = 1.5;
		context.lineCap = "round";
		context.lineJoin = "round";

		context.beginPath();
		for (const [source, target] of edges) {
			const from = source.getBoundingClientRect();
			const to = target.getBoundingClientRect();
			const startX = from.left + from.width / 2 - bounds.left;
			const startY = from.bottom - bounds.top;
			const endX = to.left + to.width / 2 - bounds.left;
			const endY = to.top - bounds.top - 3;
			const angle = Math.atan2(endY - startY, endX - startX);
			const arrowLength = 7;
			const arrowSpread = Math.PI / 5;

			context.moveTo(startX, startY);
			context.lineTo(endX, endY);
			context.moveTo(
				endX - arrowLength * Math.cos(angle - arrowSpread),
				endY - arrowLength * Math.sin(angle - arrowSpread),
			);
			context.lineTo(endX, endY);
			context.lineTo(
				endX - arrowLength * Math.cos(angle + arrowSpread),
				endY - arrowLength * Math.sin(angle + arrowSpread),
			);
		}
		context.stroke();
	}

	const observer = new ResizeObserver(drawEdges);
	observer.observe(map);
	for (const node of nodes.values()) observer.observe(node);
}
