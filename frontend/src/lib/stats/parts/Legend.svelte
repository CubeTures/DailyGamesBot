<!-- @component What a chart's colors mean: each has a class or a color. -->
<script lang="ts">
	interface Item {
		label?: string;
		/** In place of a label. */
		player?: string;
		cls?: string;
		color?: string | null;
	}
	import Name from "./Name.svelte";

	let { items }: { items: Item[] } = $props();
</script>

<p class="note legend">
	{#each items as { label, player, cls, color }, i (i)}<span
			class={cls}
			style:--c={color}
		>
			{#if player}<Name {player} />{:else}{label}{/if}
		</span>{/each}
</p>
