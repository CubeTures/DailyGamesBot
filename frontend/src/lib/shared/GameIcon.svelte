<script lang="ts">
	import type { Game } from "./boot.ts";

	let {
		game,
		size = "",
	}: { game: Game; size?: "" | "small" | "medium" | "large" } = $props();
</script>

{#if game.icon}
	<img
		class={["icon", size]}
		src={game.icon}
		alt=""
	/>
{:else}
	<span
		class={["icon", "mono", size]}
		aria-hidden="true"
	>
		{game.title.charAt(0)}
	</span>
{/if}
