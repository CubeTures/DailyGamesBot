<!-- @component TEMPORARY, for trying the months out. To remove it, delete this
     file, its use in Season.svelte and `preview` in season.svelte.ts. -->
<script lang="ts">
	import { field } from "#lib/shared/control.ts";
	import { MONTHS } from "./months.ts";
	import { getSeason } from "./season.svelte.ts";

	const season = getSeason();
</script>

<aside>
	<select
		class={[field, "fixed bottom-3 left-3 z-10 capitalize shadow-raised"]}
		aria-label="Try a month's look"
		bind:value={season.preview}
	>
		<option value={null}>Today's month</option>
		{#each MONTHS as month (month)}
			<option value={month}>{month}</option>
		{/each}
	</select>
</aside>
