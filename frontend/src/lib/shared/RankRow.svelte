<!--
@component
A row of a scoreboard, the standings or a day's results: a link with an `href`,
a button with an `onclick`, otherwise plain. `columns` lays out its cells, which
look as in ranks.ts.
-->
<script lang="ts">
	import type { Snippet } from "svelte";
	import type { ClassValue } from "svelte/elements";
	import { lift } from "./control.ts";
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
		"group/row grid min-h-9.5 w-full items-center gap-2.5 rounded-row px-2.5 py-1 text-left text-md focus-visible:-outline-offset-2 data-who:bg-who-soft data-who:font-semibold data-who:text-who max-sm:min-h-10",
		columns,
		cls,
	]);
	const LIT =
		"bg-hover data-who:bg-[color-mix(in_oklab,var(--who)_16%,var(--color-surface))]!";
</script>

{#if href !== undefined}
	<a
		class={[row, lift, lit && LIT]}
		data-who={who}
		data-line={line}
		{href}
	>
		{@render children()}
	</a>
{:else if onclick}
	<button
		type="button"
		class={[row, lift]}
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
