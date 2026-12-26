<!-- @component A page's title, with details below it and controls at its right. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	interface Props {
		title: Snippet;
		tagline?: string;
		before?: Snippet;
		details?: Snippet;
		controls?: Snippet;
	}
	let { title, tagline, before, details, controls }: Props = $props();
</script>

<header
	class="mb-5 flex flex-wrap items-center justify-between gap-5 max-sm:gap-3.5"
>
	{@render before?.()}
	<div class="min-w-0 flex-[1_1_300px] max-sm:basis-[200px]">
		<h1
			class="text-[clamp(1.75rem,4vw,2.25rem)] leading-[1.15] font-bold tracking-[-0.02em] wrap-anywhere"
		>
			{@render title()}
		</h1>
		{#if tagline !== undefined}
			<p class="mt-1.5 text-muted">{tagline}</p>
		{/if}
		{@render details?.()}
	</div>
	{#if controls}
		<div class="flex flex-wrap items-center gap-2 max-sm:w-full">
			{@render controls()}
		</div>
	{/if}
</header>
