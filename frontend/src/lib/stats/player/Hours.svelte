<script lang="ts">
	import Panel from "../parts/Panel.svelte";
	import { plural } from "../text.ts";

	/** Puzzles by hour of the day. */
	let { hours }: { hours: number[] } = $props();

	const peak = $derived(Math.max(...hours));
</script>

<Panel
	title="When you play"
	info="The hours you finish puzzles. Only you see this."
>
	<div class="histogram">
		{#each hours as n, hour (hour)}
			<div data-tip="{hour}:00, {plural(n, 'puzzle')}">
				<i style:height="{n && Math.max(3, (n / peak) * 100)}%"></i>
				<span class="x">{hour % 6 === 0 ? hour + ":00" : ""}</span>
			</div>
		{/each}
	</div>
</Panel>
