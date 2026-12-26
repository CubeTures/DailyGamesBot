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
	/** What was focused, not pointed at, for its tip to show. */
	let focused: Element | null = null;

	function hide(): void {
		text = null;
		focused = null;
	}

	// Focusing something out of sight scrolls to it, so its tip goes along.
	function onscroll(): void {
		if (focused) place(focused);
		else hide();
	}

	async function pointAt(e: PointerEvent | FocusEvent): Promise<void> {
		if (!(e.target instanceof Element)) return;
		stats.lit =
			e.target.closest<HTMLElement | SVGElement>("[data-line]")?.dataset
				.line ?? null;
		const target = e.target.closest<HTMLElement | SVGElement>("[data-tip]");
		if (!target) return hide();
		text = target.dataset.tip!;
		focused = e instanceof PointerEvent ? null : target;
		await tick();
		// A line is all over the chart: go by the pointer.
		place(
			target,
			target.tagName === "g" && e instanceof PointerEvent ? e : undefined
		);
	}

	function place(target: Element, pointer?: PointerEvent): void {
		const {
			left: x,
			top: y,
			bottom,
			width,
		} = target.getBoundingClientRect();
		const middle = pointer?.clientX ?? x + width / 2;
		const above = (pointer?.clientY ?? y) - box.offsetHeight - 8;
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
	{onscroll}
/>

<div
	class="pointer-events-none fixed z-99 max-w-[260px] rounded-lg bg-ink px-2.5 py-[5px] text-sm text-page"
	bind:this={box}
	role="status"
	hidden={text === null}
	style:left="{left}px"
	style:top="{top}px"
>
	{text}
</div>
