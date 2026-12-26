<!-- @component The latest meetings. Each is 1 won, 0.5 tied or 0 lost. -->
<script lang="ts">
	import { COLORS } from "../chart.ts";

	let { meetings }: { meetings: number[] } = $props();

	const words = $derived(
		meetings.map((got) => (got === 1 ? "won" : got ? "tied" : "lost"))
	);
</script>

<span
	class="inline-flex gap-[3px]"
	role="img"
	aria-label="Last meetings: {words.join(', ')}"
>
	{#each words as word, i (i)}<i
			class="size-2 rounded-full"
			style:background={COLORS[word]}
		></i>{/each}
</span>
