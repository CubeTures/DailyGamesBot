<!--
@component
A row of a scoreboard, the standings or a day's results: a link with an `href`,
a button with an `onclick`, otherwise plain. `columns` lays out its cells, which
look as in ranks.ts.
-->
<script lang="ts">
	import type { Snippet } from "svelte";
	import type { ClassValue } from "svelte/elements";
	import type { Who } from "./ranks.ts";

	interface Props {
		columns: string;
		who?: Who;
		href?: string;
		onclick?: () => void;
		title?: string;
		tabindex?: number;
		/** Its line in a chart is pointed at. */
		lit?: boolean;
		/** Whose line that is; see Tooltip.svelte. */
		line?: string;
		class?: ClassValue;
		children: Snippet;
	}
	let {
		columns,
		who,
		href,
		onclick,
		title,
		tabindex,
		lit = false,
		line,
		class: cls,
		children,
	}: Props = $props();

	const row = $derived([
		"grid w-full items-center rounded-[9px] px-2.5 py-[7px] text-left text-[0.92rem] transition duration-150 focus-visible:-outline-offset-2 data-who:bg-who-soft data-who:font-semibold data-who:text-who",
		columns,
		cls,
	]);
	const WHO_POINTED =
		"data-who:hover:bg-[color-mix(in_oklab,var(--who)_16%,var(--color-surface))]";
	const LIT =
		"bg-hover data-who:bg-[color-mix(in_oklab,var(--who)_16%,var(--color-surface))]!";
	// Lifts like a slip of the board's paper, in its tint.
	const LIFTED =
		"group/row hover:bg-[color-mix(in_oklab,var(--tint,var(--color-muted))_13%,var(--color-surface))] not-data-who:hover:[background-image:var(--sheen),var(--grain)] hover:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--tint,var(--color-muted))_28%,transparent),var(--card-shadow)] active:scale-98 data-who:hover:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--who)_35%,transparent),var(--card-shadow)]";
</script>

{#if href !== undefined}
	<a
		class={[row, "hover:bg-hover", WHO_POINTED, lit && LIT]}
		data-who={who}
		data-line={line}
		{href}
	>
		{@render children()}
	</a>
{:else if onclick}
	<button
		type="button"
		class={[row, LIFTED, WHO_POINTED]}
		data-who={who}
		{title}
		{tabindex}
		{onclick}
	>
		{@render children()}
	</button>
{:else}
	<div
		class={row}
		data-who={who}
	>
		{@render children()}
	</div>
{/if}
