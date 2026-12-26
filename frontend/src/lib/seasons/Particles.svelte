<!-- @component The month's particles, on a canvas behind the page. There are
     none for whoever asked for less motion. -->
<script lang="ts">
	import { prefersReducedMotion } from "svelte/motion";
	import type { Particles } from "./particles/spec.ts";

	let { particles }: { particles: Particles } = $props();

	function run(
		spec: Particles
	): (el: HTMLElement) => (() => void) | undefined {
		return (el) => {
			if (prefersReducedMotion.current) return;
			// Its own each time, as the last may still be starting.
			const box = document.createElement("div");
			box.className = "size-full";
			el.append(box);
			let stopped = false;
			let stop: (() => void) | undefined;
			void (async () => {
				try {
					const { start } = await import("./particles/engine.ts");
					if (stopped) return;
					const running = await start(box, spec);
					stop = () => running?.destroy();
					if (stopped) stop();
				} catch {
					// The page does without, as when a new build has replaced
					// the one it's from, or on a browser that's too old.
				}
			})();
			return () => {
				stopped = true;
				stop?.();
				box.remove();
			};
		};
	}
</script>

<!-- The canvas is moved about in this, and is cut off where the page ends. -->
<div
	class="pointer-events-none absolute inset-0 -z-1 overflow-clip dark:opacity-80"
	data-season="particles"
	aria-hidden="true"
>
	<!-- As high as a phone's screen ever is, so its toolbar doesn't resize it. -->
	<div
		class="h-lvh"
		{@attach run(particles)}
	></div>
</div>
