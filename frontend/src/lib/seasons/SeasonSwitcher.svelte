<!-- @component For trying out the months, and the days of the week. Only
     `npm run dev` has it. -->
<script lang="ts">
	import { field } from "#lib/shared/control.ts";
	import { MONTHS } from "./months.ts";
	import { getSeason } from "./season.svelte.ts";

	const season = getSeason();
</script>

<aside class="fixed bottom-3 left-3 z-10 flex gap-1.5">
	<select
		class={[field, "capitalize shadow-raised"]}
		aria-label="Try a month's look"
		bind:value={season.preview}
	>
		<option value={null}>The day's month</option>
		{#each MONTHS as month (month)}
			<option value={month}>{month}</option>
		{/each}
	</select>
	<input
		class={[field, "shadow-raised"]}
		type="date"
		aria-label="Try a day's look"
		value={season.today}
		onchange={(e) => (season.previewDay = e.currentTarget.value || null)}
	/>
</aside>
