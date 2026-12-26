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
	class="-mx-2 -mt-2 mb-4 flex gap-1.5 overflow-x-auto p-1"
	aria-label="Games"
	{@attach scrollToCurrent}
>
	{#each stats.games as game (game)}<a
			class="flex-none rounded-xl p-1 opacity-60 hover:opacity-100 aria-[current]:opacity-100 aria-[current]:shadow-[0_0_0_2px_var(--color-accent)]"
			href="#game-{game}"
			aria-current={game === current ? "page" : undefined}
			aria-label={titleOf(game)}
			data-tip={titleOf(game)}
		>
			<GameIcon
				game={GAMES[game]!}
				size="strip"
			/>
		</a>{/each}
</nav>
