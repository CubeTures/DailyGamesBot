// Keeps particles to the page rather than the screen: the canvas is fixed, so
// they're moved by as much as the page is scrolled.
import type { Container, IContainerPlugin, IPlugin } from "@tsparticles/engine";
import type { AppearingOptions } from "./clearings.ts";

/** `y`, or as far in from the other edge if it's out of view. */
export function wrapped(y: number, height: number, radius: number): number {
	const span = height + 2 * radius;
	return ((((y + radius) % span) + span) % span) - radius;
}

class Scrolling implements IContainerPlugin {
	private last = scrollY;
	private container: Container;
	private wraps: boolean;

	constructor(container: Container) {
		this.container = container;
		// Those that appear in place aren't put elsewhere halfway.
		this.wraps = !(container.sourceOptions as AppearingOptions).appearing;
	}

	update(): void {
		const by = scrollY - this.last;
		if (!by) return;
		this.last = scrollY;
		const { canvas, particles, retina } = this.container;
		for (const particle of particles.filter(() => true)) {
			const y = particle.position.y - by * retina.pixelRatio;
			// By the engine alone, a long scroll would leave them all in a line
			// along the edge.
			particle.position.y = this.wraps
				? wrapped(y, canvas.size.height, particle.getRadius())
				: y;
		}
	}
}

export const scrolling: IPlugin = {
	id: "scrolling",
	getPlugin: (container) => Promise.resolve(new Scrolling(container)),
	loadOptions: () => undefined,
	needsPlugin: () => true,
};
