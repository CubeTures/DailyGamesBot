<!-- @component The month's symbol, among a title's controls and taking no room
     there: left of what follows it, or on a phone at the right edge, up beside
     the tagline. -->
<script lang="ts">
	import Art from "./Art.svelte";
	import { getSeason } from "./season.svelte.ts";

	const season = getSeason();
</script>

{#if season.art}
	<div class="relative size-0 max-sm:order-last max-sm:ml-auto">
		<div
			class="absolute inset-y-0 right-4 flex items-center max-sm:right-0 max-sm:-translate-y-5"
		>
			<Art
				part="symbol"
				class="season-symbol"
				drawing={season.art.symbol()}
			/>
		</div>
	</div>
{/if}
