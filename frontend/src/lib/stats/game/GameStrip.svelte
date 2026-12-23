<script lang="ts">
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import { GAMES, getStats, titleOf } from "../stats.svelte.ts";

	let { current }: { current: string } = $props();

	const stats = getStats();

	// Opens on the game showing.
	function scrollToCurrent(strip: HTMLElement): void {
		void current;
		const link = strip.querySelector<HTMLElement>("[aria-current]");
		if (link) strip.scrollLeft = link.offsetLeft - strip.clientWidth / 2;
	}
</script>

<nav
	class="game-strip"
	aria-label="Games"
	{@attach scrollToCurrent}
>
	{#each stats.games as game (game)}<a
			href="#game-{game}"
			aria-current={game === current ? "page" : undefined}
			aria-label={titleOf(game)}
			data-tip={titleOf(game)}
		>
			<GameIcon
				game={GAMES[game]!}
				size="medium"
			/>
		</a>{/each}
</nav>
