<script lang="ts">
	import BellIcon from "@lucide/svelte/icons/bell";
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
	<BellIcon />
</button>
