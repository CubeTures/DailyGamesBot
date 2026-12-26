// Keeps particles to the page rather than the screen. A browser scrolls the page
// without waiting for scripts, above all on phones, so anything that they move along
// with it lags and stutters. So the canvas scrolls as part of the page: it reaches
// beyond the screen by MARGIN at the top and bottom, and only now and then, before
// that runs out, is it put elsewhere, with its particles moved to make up for it.
import type { Container, IContainerPlugin, IPlugin } from "@tsparticles/engine";
import type { AppearingOptions } from "./clearings.ts";

/** In px, as is all here. */
export const MARGIN = 512;
/** How far apart the places are that the canvas can be in. */
const STEP = 256;
/** The most pixels drawn per px, as phones have more than can be told apart in
    things so small, and the canvas is higher than their screen. */
const SHARPEST = 2;

/** Where on the page the canvas starts while it's scrolled to `scroll`. */
export const canvasTop = (scroll = scrollY) =>
	Math.round(scroll / STEP) * STEP - MARGIN;

/** `y`, or as far in from the other edge if it's out of the canvas. */
export function wrapped(y: number, height: number, radius: number): number {
	const span = height + 2 * radius;
	return ((((y + radius) % span) + span) % span) - radius;
}

class Scrolling implements IContainerPlugin {
	private top = canvasTop();
	private container: Container;
	private wraps: boolean;

	constructor(container: Container) {
		this.container = container;
		// Those that appear in place aren't put elsewhere halfway.
		this.wraps = !(container.sourceOptions as AppearingOptions).appearing;
		this.place();
	}

	/** The engine calls this before it sizes the canvas for good. */
	updateActualOptions(): boolean {
		const { retina } = this.container;
		retina.pixelRatio = Math.min(retina.pixelRatio, SHARPEST);
		return false;
	}

	update(): void {
		const by = canvasTop() - this.top;
		if (!by) return;
		this.top += by;
		this.place();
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

	/** Moves the box about the canvas, as the engine undoes changes to its own. */
	private place(): void {
		const box = this.container.canvas.domElement?.parentElement;
		if (box) box.style.transform = `translateY(${this.top}px)`;
	}
}

export const scrolling: IPlugin = {
	id: "scrolling",
	getPlugin: (container) => Promise.resolve(new Scrolling(container)),
	loadOptions: () => undefined,
	needsPlugin: () => true,
};

/** A canvas that's drawn in step with the page. The engine would have one that's
    shown whenever it's ready, so for a moment it'd be moved but not yet redrawn. */
export function canvasInStep(): HTMLCanvasElement {
	const canvas = document.createElement("canvas");
	const context = canvas.getContext("2d");
	return Object.assign(canvas, {
		transferControlToOffscreen: () => canvas,
		// Whatever settings it asks for, a canvas keeps to its first.
		getContext: () => context,
	});
}
