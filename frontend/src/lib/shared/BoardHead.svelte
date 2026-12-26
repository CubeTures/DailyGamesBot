<!-- @component The head of a scoreboard, panel or dialog: a title and what's beside it. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	interface Props {
		title: string | Snippet;
		titleId?: string;
		/** One below the heading it's under. */
		level?: 2 | 3;
		/** Left of the title. */
		before?: Snippet;
		/** Right of it. */
		children?: Snippet;
		class?: string;
	}
	let {
		title,
		titleId,
		level = 3,
		before,
		children,
		class: cls,
	}: Props = $props();
</script>

<div
	class={[
		// As high with a button in it as without.
		"flex min-h-14 items-center gap-2.5 border-b border-tint-line px-4 py-1.5 max-sm:flex-wrap",
		cls,
	]}
>
	{@render before?.()}
	<svelte:element
		this={`h${level}`}
		class="min-w-0 flex-1 text-lg font-bold"
		id={titleId}
	>
		{#if typeof title === "string"}{title}{:else}{@render title()}{/if}
	</svelte:element>
	{@render children?.()}
</div>
