<!-- @component A player's results on the day picked in the calendar. -->
<script lang="ts">
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import RankRow from "#lib/shared/RankRow.svelte";
	import { nameCell, scoreCell } from "#lib/shared/ranks.ts";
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
	flush
	info={!stats.phone &&
		`The bar is how good each result was by ${their} own standards.`}
	note={plural(results.length, "game")}
>
	<ol class="p-1.5">
		{#each sorted as result, i (i)}
			<li>
				<RankRow
					columns="grid-cols-[28px_minmax(0,1fr)_auto_4.6em_70px] gap-3 max-sm:grid-cols-[28px_minmax(0,1fr)_auto_4.4em]"
					href="#game-{result.game}"
				>
					<GameIcon
						game={GAMES[result.game]!}
						size="small"
					/>
					<span class={nameCell}>{titleOf(result.game)}</span>
					<span class={scoreCell}>{stats.resultScore(result)}</span>
					<span class="text-[0.85rem] whitespace-nowrap text-muted">
						{placeOf(result)}
					</span>
					<span
						class="h-1.5 rounded-[3px] bg-[color-mix(in_oklab,var(--color-accent)_18%,var(--color-surface))] max-sm:hidden"
						data-tip="Better than {Math.min(
							99,
							result.percent
						)}% of {their} own results, ties counting half"
					>
						<i
							class="block h-full rounded-[3px] bg-accent"
							style:width="{result.percent}%"
						></i>
					</span>
				</RankRow>
			</li>
		{/each}
	</ol>
</Panel>
