<!-- @component The week's game of tic-tac-toe, penciled in beside a title: a move
     a day, the day's own drawn as the page opens. Sunday's ends it. -->
<script lang="ts">
	import { getSeason } from "#lib/seasons/season.svelte.ts";
	import { GRID, markPath, scratchPath, strikePath } from "./board.ts";
	import { gameOf } from "./tictactoe.ts";
	import { weekDay } from "./week.ts";

	const season = getSeason();
	const { week, weekday } = $derived(weekDay(season.today));
	const game = $derived(gameOf(week));

	// Dashed by its whole length, for the dash to be drawn out.
	const drawn = "animate-draw [stroke-dasharray:1]";
</script>

<svg
	class="pointer-events-none ml-4 inline-block size-[1.05em] overflow-visible fill-none stroke-[color-mix(in_oklab,var(--color-muted)_62%,var(--color-page))] align-[-0.2em] max-sm:ml-3 max-sm:size-[1.2em] max-sm:align-[-0.26em]"
	viewBox="-2.5 -2.5 45 45"
	stroke-width="1.8"
	stroke-linecap="round"
	stroke-linejoin="round"
	data-season="tictactoe"
	aria-hidden="true"
>
	<path d={GRID} />
	{#each game.moves.slice(0, weekday) as move (move.cell)}
		<path
			d={markPath(move)}
			data-mark={move.mark}
		/>
	{/each}
	<!-- Drawn anew when the day changes. -->
	{#key season.today}
		{const move = $derived(game.moves[weekday]!)}
		<path
			class={[
				drawn,
				"stroke-[color-mix(in_oklab,var(--color-ink)_78%,var(--color-page))]",
			]}
			d={markPath(move)}
			pathLength="1"
			data-mark={move.mark}
		/>
		{#if weekday === 6}
			<path
				class={[
					drawn,
					game.line
						? "stroke-[color-mix(in_oklab,var(--color-ink)_78%,var(--color-page))]"
						: "stroke-[color-mix(in_oklab,var(--color-ink)_58%,var(--color-page))]",
				]}
				style="animation-delay: 1.35s; animation-duration: 0.55s; animation-timing-function: ease-out"
				d={game.line ? strikePath(game.line) : scratchPath(week)}
				pathLength="1"
				data-end={game.line ? "win" : "tie"}
			/>
		{/if}
	{/key}
</svg>
