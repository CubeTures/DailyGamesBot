<!-- @component The month's symbol, left of what follows it in a row and taking no
     room there. It goes in two places, and shows in the one there's room at. -->
<script lang="ts">
	import Art from "./Art.svelte";
	import { getSeason } from "./season.svelte.ts";

	let { place }: { place: "title" | "games" } = $props();

	const season = getSeason();
</script>

<!-- Not just hidden in the other: a drawing has to show to be measured. -->
{#if season.art && season.symbolAt === place}
	<div class="relative size-0">
		<div class="absolute inset-y-0 right-4 flex items-center">
			<Art
				part="symbol"
				class={["season-symbol", place === "games" && "[zoom:0.62]"]}
				drawing={season.art.symbol()}
			/>
		</div>
	</div>
{/if}
