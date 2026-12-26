<!-- @component A soft light over the month's wash, in a color of the month's. It
     crosses the page over the week as the sun does, from a pale Monday. -->
<script lang="ts">
	import { getSeason } from "#lib/seasons/season.svelte.ts";
	import { weekDay } from "./week.ts";

	const season = getSeason();
	/** From 0 on Monday to 1 on Sunday. */
	const share = $derived(weekDay(season.today).weekday / 6);
	const height = $derived(Math.sin(Math.PI * (0.1 + 0.8 * share)));
</script>

<div
	class="season-light pointer-events-none absolute inset-x-0 top-0 -z-2"
	style:--x="{8 + 84 * share}%"
	style:--y="{62 - 58 * height}%"
	style:--deep="{25 + 75 * share}%"
	data-season="light"
	aria-hidden="true"
></div>
