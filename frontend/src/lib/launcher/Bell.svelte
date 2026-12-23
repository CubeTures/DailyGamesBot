<script lang="ts">
	import type { Game } from "#lib/shared/boot.ts";
	import { getLauncher } from "./launcher.svelte.ts";

	let {
		game,
		pinged,
		tabindex,
	}: { game: Game; pinged: boolean; tabindex?: number } = $props();

	const launcher = getLauncher();
	let rung = $state(false);

	function onclick(): void {
		rung = !pinged;
		launcher.setPinged(game.name, !pinged);
	}
</script>

<button
	type="button"
	class={["ping", { rung }]}
	aria-pressed={pinged}
	aria-label="Get pinged in Discord when someone finishes {game.fullTitle}"
	title={pinged
		? "You get pinged for this game"
		: "Get pinged when someone finishes this game"}
	{tabindex}
	{onclick}
>
	<svg
		viewBox="0 0 24 24"
		aria-hidden="true"
	>
		<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path
			d="M10.3 21a1.94 1.94 0 0 0 3.4 0"
		/>
	</svg>
</button>
