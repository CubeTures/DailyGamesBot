// Runs a month's particles with tsParticles. It's loaded only when there are some,
// as it's bigger than all of the month's drawings.
import {
	type Container,
	type ISourceOptions,
	tsParticles,
} from "@tsparticles/engine";
import { loadHexColorPlugin } from "@tsparticles/plugin-hex-color";
import { loadMovePlugin } from "@tsparticles/plugin-move";
import { loadOpacityUpdater } from "@tsparticles/updater-opacity";
import { loadOutModesUpdater } from "@tsparticles/updater-out-modes";
import { loadPaintUpdater } from "@tsparticles/updater-paint";
import { loadRollUpdater } from "@tsparticles/updater-roll";
import { loadRotateUpdater } from "@tsparticles/updater-rotate";
import { loadSizeUpdater } from "@tsparticles/updater-size";
import { loadWobbleUpdater } from "@tsparticles/updater-wobble";
import { type AppearingOptions, clearings } from "./clearings.ts";
import { kindOf } from "./kinds.ts";
import { canvasInStep, MARGIN, scrolling } from "./scroll.ts";
import { shapes } from "./shapes.ts";
import type { Particles } from "./spec.ts";

const ready = (async () => {
	for (const load of [
		loadMovePlugin,
		loadHexColorPlugin,
		loadPaintUpdater,
		loadOpacityUpdater,
		loadOutModesUpdater,
		loadRollUpdater,
		loadRotateUpdater,
		loadSizeUpdater,
		loadWobbleUpdater,
	])
		await load(tsParticles);
	await tsParticles.pluginManager.register(({ pluginManager }) => {
		pluginManager.addPlugin(scrolling);
		pluginManager.addPlugin(clearings);
		for (const [name, shape] of Object.entries(shapes))
			pluginManager.addShape([name], () => Promise.resolve(shape));
	});
})();

/** Fills `el` with them, and MARGIN beyond its top and bottom, until the container
    it gives is destroyed. */
export async function start(
	el: HTMLElement,
	spec: Particles
): Promise<Container | undefined> {
	await ready;
	const { particles, appearing } = kindOf(spec);
	const { clientWidth, clientHeight } = el;
	const n = spec.n * (clientWidth > 600 ? 1 : 0.5);
	const height = clientHeight + 2 * MARGIN;
	const canvas = canvasInStep();
	canvas.className = "block size-full";
	el.style.height = `calc(100% + ${2 * MARGIN}px)`;
	el.append(canvas);
	const options: ISourceOptions & AppearingOptions = {
		fullScreen: { enable: false },
		detectRetina: true,
		// As often as the screen does.
		fpsLimit: 1000,
		particles: {
			// It draws nothing without a color, though pictures have their own.
			paint: { fill: { enable: true, color: { value: "#7fa9b4" } } },
			reduceDuplicates: true,
			...particles,
			// As many on the screen, whatever there is beyond it.
			number: {
				value: appearing ? 0 : Math.ceil((n * height) / clientHeight),
			},
		},
		...(appearing && { appearing: { ...appearing, n: Math.ceil(n) } }),
	};
	return tsParticles.load({ element: canvas, options });
}
