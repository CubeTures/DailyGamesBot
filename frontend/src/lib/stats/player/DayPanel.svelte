<!-- @component A player's results on the day picked in the calendar. -->
<script lang="ts">
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import Panel from "../parts/Panel.svelte";
	import type { OwnResult } from "../replies.ts";
	import { GAMES, getStats, titleOf } from "../stats.svelte.ts";
	import { placeOf, plural } from "../text.ts";

	let {
		player,
		day,
		results,
	}: { player: string; day: number; results: OwnResult[] } = $props();

	const stats = getStats();
	const sorted = $derived(
		results.toSorted((a, b) => a.place / a.field - b.place / b.field)
	);
	const their = $derived(stats.isMe(player) ? "your" : "their");
</script>

<Panel
	title={stats.formatDay(day)}
	cls="flush"
	info={!stats.phone &&
		`The bar is how good each result was by ${their} own standards.`}
	note={plural(results.length, "game")}
>
	<ol class="ranks day">
		{#each sorted as result, i (i)}
			<li>
				<a
					class="row"
					href="#game-{result.game}"
				>
					<GameIcon
						game={GAMES[result.game]!}
						size="small"
					/>
					<span class="name">{titleOf(result.game)}</span>
					<span class="score">{stats.resultScore(result)}</span>
					<span class="place">{placeOf(result)}</span>
					<span
						class="gauge"
						data-tip="Better than {Math.min(
							99,
							result.percent
						)}% of {their} own results, ties counting half"
					>
						<i style:width="{result.percent}%"></i>
					</span>
				</a>
			</li>
		{/each}
	</ol>
</Panel>
