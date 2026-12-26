<!--
@component
A titled box. `game` tints it, `info` is behind an (i), a `note` or `tools` are
at the right of its head, and `more` is the button opening a long list. One that's
`flush` lets a list reach its edges, and a `wide` one has a row of Halves to
itself. Without a `title` it has no head.
-->
<script lang="ts">
	import BoardHead from "#lib/shared/BoardHead.svelte";
	import SeeAll from "#lib/shared/SeeAll.svelte";
	import type { Snippet } from "svelte";
	import { getStats } from "../stats.svelte.ts";
	import { plural } from "../text.ts";
	import InfoButton from "./InfoButton.svelte";

	interface Props {
		title?: string | Snippet;
		game?: string;
		info?: string | false;
		note?: string;
		tools?: Snippet;
		/** The list Stats.shorten() cut, how many rows it has, and of what. */
		more?: { list: string; total: number; shown: number; what: string };
		flush?: boolean;
		wide?: boolean;
		children: Snippet;
	}
	let {
		title,
		game,
		info,
		note,
		tools,
		more,
		flush = false,
		wide = false,
		children,
	}: Props = $props();

	const stats = getStats();
	const open = $derived(more && stats.isOpen(more.list));
</script>

{#snippet heading()}{#if typeof title === "string"}{title}{:else}{@render title?.()}{/if}{#if info}<InfoButton
			text={info}
		/>{/if}{/snippet}

<section
	class={[
		"overflow-hidden paper shadow-card not-in-data-halves:mt-4 in-data-halves:flex in-data-halves:flex-col",
		wide && "col-span-full",
	]}
	data-game={game}
>
	{#if title}
		<BoardHead
			title={heading}
			level={2}
			class="min-h-[58px] max-sm:flex-wrap max-sm:px-3.5 max-sm:py-2.5"
		>
			{#if note}<span class="text-[0.8rem] text-muted">{note}</span>{/if}
			{@render tools?.()}
		</BoardHead>
	{/if}
	<div
		class={[
			"in-data-halves:flex in-data-halves:flex-1 in-data-halves:flex-col",
			!flush && "p-4 max-sm:p-3.5",
		]}
	>
		{@render children()}
	</div>
	{#if more && (open || more.shown < more.total)}
		<SeeAll
			aria-expanded={open}
			onclick={() => stats.toggleOpen(more.list)}
		>
			{open ? "Show fewer" : "See all " + plural(more.total, more.what)}
		</SeeAll>
	{/if}
</section>
