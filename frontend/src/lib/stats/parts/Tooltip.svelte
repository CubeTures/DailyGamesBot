<!--
@component
Shows the data-tip of whatever is pointed at or focused, and notes the
data-line, for Stats.lit.
-->
<script lang="ts">
	import { tick } from "svelte";
	import { getStats } from "../stats.svelte.ts";
	import { clamp } from "../text.ts";

	const stats = getStats();
	let box: HTMLElement;
	let text = $state<string | null>(null);
	let left = $state(0);
	let top = $state(0);

	function hide(): void {
		text = null;
	}

	async function pointAt(e: PointerEvent | FocusEvent): Promise<void> {
		if (!(e.target instanceof Element)) return;
		stats.lit =
			e.target.closest<HTMLElement | SVGElement>("[data-line]")?.dataset
				.line ?? null;
		const target = e.target.closest<HTMLElement | SVGElement>("[data-tip]");
		if (!target) return hide();
		text = target.dataset.tip!;
		await tick();
		const {
			left: x,
			top: y,
			bottom,
			width,
		} = target.getBoundingClientRect();
		// A line is all over the chart: go by the pointer.
		const byPointer = target.tagName === "g" && e instanceof PointerEvent;
		const middle = byPointer ? e.clientX : x + width / 2;
		const above = (byPointer ? e.clientY : y) - box.offsetHeight - 8;
		const furthest =
			document.documentElement.clientWidth - box.offsetWidth - 8;
		left = clamp(middle - box.offsetWidth / 2, 8, furthest);
		top = above < 8 ? bottom + 8 : above;
	}

	// What it's about may have gone from the page.
	$effect(() => {
		void [stats.shown, stats.look];
		hide();
	});
</script>

<svelte:window
	onpointerover={pointAt}
	onfocusin={pointAt}
	onscroll={hide}
/>

<div
	class="pointer-events-none fixed z-99 max-w-[260px] rounded-lg bg-ink px-2.5 py-[5px] text-[0.82rem] text-page"
	bind:this={box}
	role="status"
	hidden={text === null}
	style:left="{left}px"
	style:top="{top}px"
>
	{text}
</div>
