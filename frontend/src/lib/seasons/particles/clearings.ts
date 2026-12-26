// Particles that appear in place, a few at a time, clear of the page's content and
// of each other.
import type {
	Container,
	IContainerPlugin,
	IPlugin,
	ISourceOptions,
} from "@tsparticles/engine";
import { canvasTop } from "./scroll.ts";

type Options = NonNullable<ISourceOptions["particles"]>;

/** Times are in seconds. `i` is which of those that take turns. */
export interface Appearing {
	/** How far in px it keeps from the page's content. */
	room: number;
	/** When each first appears. */
	first: (i: number) => number;
	lasts: number;
	/** How long until it does again, somewhere else. */
	again: () => number;
	anywhere?: (i: number) => boolean;
	/** Adds it, by calling `put` with each particle that it's made of. */
	add: (put: (particle: Options) => void, i: number) => void;
}

export interface AppearingOptions extends ISourceOptions {
	appearing?: Appearing & { n: number };
}

/** What's on the page: its text, cards and scenery. */
const BUSY = [
	"main .paper",
	"main header > *",
	"main nav",
	"main > a",
	"#picker",
	"main h2",
	"main h2 ~ *",
	"main > footer",
	...["strip", "symbol", "footer"].map((part) => `[data-season=${part}]`),
].join();

const across = (a: { x: number; y: number }, b: { x: number; y: number }) =>
	Math.hypot(a.x - b.x, a.y - b.y);

class Clearings implements IContainerPlugin {
	/** Where each was put, `y` from the top of the page. */
	private turns: { wait: number; left: number; x: number; y: number }[] = [];
	private container: Container;
	private appearing: Appearing;

	constructor(
		container: Container,
		{ n, ...appearing }: Appearing & { n: number }
	) {
		this.container = container;
		this.appearing = appearing;
		this.turns = Array.from({ length: n }, (_, i) => ({
			wait: appearing.first(i),
			left: 0,
			x: 0,
			y: 0,
		}));
	}

	update({ value }: { value: number }): void {
		const seconds = value / 1000;
		for (const [i, turn] of this.turns.entries()) {
			turn.left -= seconds;
			if (turn.left > 0 || (turn.wait -= seconds) > 0) continue;
			const { room, anywhere, lasts, again, add } = this.appearing;
			const at = this.spot(room, anywhere?.(i) ?? false);
			if (!at) {
				turn.wait = 1.5;
				continue;
			}
			Object.assign(turn, {
				x: at.x,
				y: at.y + scrollY,
				left: lasts,
				wait: again(),
			});
			const { particles, retina } = this.container;
			const position = {
				x: at.x * retina.pixelRatio,
				y: (at.y + scrollY - canvasTop()) * retina.pixelRatio,
			};
			add((particle) => particles.addParticle(position, particle), i);
		}
	}

	/** Somewhere on the screen, or null if there's no room to be found. */
	private spot(
		room: number,
		anywhere: boolean
	): { x: number; y: number } | null {
		const { size } = this.container.canvas;
		const { pixelRatio } = this.container.retina;
		const width = size.width / pixelRatio,
			height = innerHeight;
		const busy = anywhere
			? []
			: [...document.querySelectorAll(BUSY)].map((el) =>
					el.getBoundingClientRect()
				);
		const others = this.turns.filter(({ left }) => left > 0);
		for (let tries = 0; tries < 60; tries++) {
			const x = room + Math.random() * (width - 2 * room);
			const y = room + Math.random() * (height - 2 * room);
			if (
				busy.some(
					(box) =>
						x + room > box.left &&
						x - room < box.right &&
						y + room > box.top &&
						y - room < box.bottom
				)
			)
				continue;
			// Well apart, so they don't gather where the page is empty.
			if (
				others.some(
					(other) => across(other, { x, y: y + scrollY }) < room * 5
				)
			)
				continue;
			return { x, y };
		}
		return null;
	}
}

export const clearings: IPlugin = {
	id: "clearings",
	getPlugin: (container) => {
		const { appearing } = container.sourceOptions as AppearingOptions;
		return Promise.resolve(
			appearing ? new Clearings(container, appearing) : {}
		);
	},
	loadOptions: () => undefined,
	needsPlugin: () => true,
};
