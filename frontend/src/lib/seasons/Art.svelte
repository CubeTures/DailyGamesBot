<!-- @component A drawing from this folder: only for show, and never in the way. -->
<script lang="ts">
	import type { ClassValue } from "svelte/elements";
	import { hasMoves, layered } from "./layers.ts";

	interface Props {
		/** SVG drawn with draw.ts. */
		drawing: string;
		/** What it is, for tests to find it by. */
		part: "strip" | "symbol" | "footer" | "card";
		class?: ClassValue;
		style?: string;
	}
	let { drawing, part, class: cls, style }: Props = $props();

	// Not {@html}, as the drawing is taken apart once it's on the page.
	function draw(drawing: string): (el: HTMLElement) => void {
		return (el) => {
			el.innerHTML = drawing;
			for (const svg of el.querySelectorAll("svg"))
				if (hasMoves(svg)) svg.replaceWith(layered(svg));
		};
	}
</script>

<div
	class={["season-art", cls]}
	{style}
	data-season={part}
	aria-hidden="true"
	{@attach draw(drawing)}
></div>
