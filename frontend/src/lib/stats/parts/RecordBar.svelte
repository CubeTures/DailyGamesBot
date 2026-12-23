<!-- @component A record as a bar split into won, tied and lost. -->
<script lang="ts">
	import type { Meetings } from "../replies.ts";

	let { record }: { record: Meetings } = $props();

	const parts = $derived([
		["won", record.won],
		["tied", record.drawn],
		["lost", record.lost],
	] as const);
</script>

<span
	class="record-bar"
	role="img"
	aria-label="{record.won} won, {record.drawn} tied, {record.lost} lost"
>
	{#each parts as [cls, n] (cls)}{#if n > 0}<i
				class={cls}
				style:flex={n}
			></i>{/if}{/each}
</span>
