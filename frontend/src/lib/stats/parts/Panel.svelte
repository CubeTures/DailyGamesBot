<!--
@component
A titled box. `game` tints it, `info` is behind an (i), a `note` or `tools` are
at the right of its head, `more` is the button opening a long list, and `cls` is
"flush" for lists that reach its edges, "wide" for a row of its own. Without a
`title` it has no head.
-->
<script lang="ts">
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
		cls?: string;
		children: Snippet;
	}
	let { title, game, info, note, tools, more, cls, children }: Props =
		$props();

	const stats = getStats();
	const open = $derived(more && stats.isOpen(more.list));
</script>

<section
	class={["board", "panel", cls]}
	data-game={game}
>
	{#if title}
		<div class="board-head">
			<h3>
				{#if typeof title === "string"}{title}{:else}{@render title()}{/if}{#if info}<InfoButton
						text={info}
					/>{/if}
			</h3>
			{#if note}<span class="count">{note}</span>{/if}
			{@render tools?.()}
		</div>
	{/if}
	<div class="panel-body">{@render children()}</div>
	{#if more && (open || more.shown < more.total)}
		<div class="see-all-bar">
			<button
				type="button"
				class="see-all"
				aria-expanded={open}
				onclick={() => stats.toggleOpen(more.list)}
			>
				{open
					? "Show fewer"
					: "See all " + plural(more.total, more.what)}
			</button>
		</div>
	{/if}
</section>
