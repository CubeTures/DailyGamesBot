<!-- @component What the month has on a card, if anything. It goes in the card. -->
<script lang="ts">
	import Art from "./Art.svelte";
	import { getSeason } from "./season.svelte.ts";

	/** The card's, from placesOf(). */
	let { place }: { place: number } = $props();

	const season = getSeason();
	const art = $derived(place === season.crowded ? null : season.art);
	const ornament = $derived(art?.cards[place]);
	const caps = $derived(art?.caps);
	let width = $state(0);
</script>

<!-- Over the card's border, and the stamp of a finished game. -->
{#if caps?.places.includes(place)}
	<div
		class="pointer-events-none absolute -inset-x-px -top-px z-3"
		bind:clientWidth={width}
	>
		{#if width}
			<Art
				part="card"
				drawing={caps.draw(width, place)}
			/>
		{/if}
	</div>
{/if}
{#if ornament}
	<Art
		part="card"
		class="absolute z-3"
		style={ornament.where}
		drawing={ornament.art}
	/>
{/if}
