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

<header class="page-head">
	{@render before?.()}
	<div>
		<h1>{@render title()}</h1>
		{#if tagline !== undefined}<p class="tagline">{tagline}</p>{/if}
		{@render details?.()}
	</div>
	{#if controls}<div class="controls">{@render controls()}</div>{/if}
</header>
