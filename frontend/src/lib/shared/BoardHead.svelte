<!-- @component The head of a scoreboard, panel or dialog: a title and what's beside it. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	interface Props {
		title: string | Snippet;
		titleId?: string;
		/** Left of the title. */
		before?: Snippet;
		/** Right of it. */
		children?: Snippet;
		class?: string;
	}
	let { title, titleId, before, children, class: cls }: Props = $props();
</script>

<div
	class={[
		"flex items-center gap-2.5 border-b border-tint-line px-4 py-3.5",
		cls,
	]}
>
	{@render before?.()}
	<h3
		class="flex-1 text-[1rem] font-bold"
		id={titleId}
	>
		{#if typeof title === "string"}{title}{:else}{@render title()}{/if}
	</h3>
	{@render children?.()}
</div>
