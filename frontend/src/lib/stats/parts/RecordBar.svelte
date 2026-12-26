<!-- @component A record as a bar split into won, tied and lost. -->
<script lang="ts">
	import { COLORS } from "../chart.ts";
	import type { Meetings } from "../replies.ts";

	let { record, class: cls }: { record: Meetings; class?: string } = $props();

	const parts = $derived([
		["won", record.won],
		["tied", record.drawn],
		["lost", record.lost],
	] as const);
</script>

<span
	class={["flex h-2 gap-0.5 max-sm:h-[11px]", cls]}
	role="img"
	aria-label="{record.won} won, {record.drawn} tied, {record.lost} lost"
>
	{#each parts as [part, n] (part)}
		{#if n > 0}
			<i
				class="rounded-xs"
				style:flex={n}
				style:background={COLORS[part]}
			></i>
		{/if}
	{/each}
</span>
