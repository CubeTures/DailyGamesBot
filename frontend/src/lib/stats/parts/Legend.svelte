<!-- @component What a chart's colors mean: see COLORS in chart.ts. -->
<script lang="ts">
	interface Item {
		label?: string;
		/** In place of a label. */
		player?: string;
		color: string;
	}
	import Name from "./Name.svelte";

	let { items }: { items: Item[] } = $props();
</script>

<p class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.8rem] text-muted">
	{#each items as { label, player, color }, i (i)}
		<span
			class="before:mr-1.5 before:inline-block before:size-[9px] before:rounded-xs before:bg-(--c) before:content-['']"
			style:--c={color}
		>
			{#if player}<Name {player} />{:else}{label}{/if}
		</span>
	{/each}
</p>
