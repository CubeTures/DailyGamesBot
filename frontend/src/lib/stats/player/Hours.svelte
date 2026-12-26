<script lang="ts">
	import { COLORS } from "../chart.ts";
	import Histogram from "../parts/Histogram.svelte";
	import Panel from "../parts/Panel.svelte";
	import { plural } from "../text.ts";

	/** Puzzles by hour of the day. */
	let { hours }: { hours: number[] } = $props();

	const peak = $derived(Math.max(...hours));
	const bins = $derived(
		hours.map((n, hour) => ({
			label: hour % 6 === 0 ? hour + ":00" : "",
			tip: `${hour}:00, ${plural(n, "puzzle")}`,
			bars: [
				{
					height: n && Math.max(3, (n / peak) * 100),
					color: COLORS.mine,
				},
			],
		}))
	);
</script>

<Panel
	title="When you play"
	info="The hours you finish puzzles. Only you see this."
>
	<Histogram
		bar="min(100%, 24px)"
		{bins}
	/>
</Panel>
