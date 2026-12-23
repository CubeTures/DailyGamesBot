<script lang="ts">
	import Name from "../parts/Name.svelte";
	import Panel from "../parts/Panel.svelte";
	import type { GamePage, GameRecord } from "../replies.ts";
	import { getStats, RECORD_TITLES } from "../stats.svelte.ts";
	import { count, isWin } from "../text.ts";

	interface Props {
		game: string;
		records: GameRecord[];
		toughest: GamePage["toughest"];
	}
	let { game, records, toughest }: Props = $props();

	const stats = getStats();

	function when(record: GameRecord): string {
		if (record.day === undefined)
			return `, over ${count(record.met ?? 0)} meetings`;
		return record.live
			? ", still going"
			: ", " + stats.formatDay(record.day);
	}
</script>

{#if records.length || toughest}
	<Panel
		title="Group records"
		{game}
	>
		<div class="facts narrow">
			{#each records as record (record.kind)}
				<div>
					<div>
						<small>{RECORD_TITLES[record.kind]}</small><b>
							{stats.recordValue(record, game)}
						</b>
						<span>
							<Name
								player={record.player}
								link
							/>{when(record)}
						</span>
					</div>
				</div>
			{/each}
			{#if toughest}
				<div>
					<div>
						<small>Toughest puzzle</small><b>
							{stats.formatDay(toughest.day)}
						</b>
						<span>
							{#if isWin(toughest.best)}{toughest.players} played; best
								was {stats.resultScore(toughest.best)} by <Name
									player={toughest.best.player}
									inSentence
								/>{:else}{toughest.players} played; nobody finished
								it{/if}
						</span>
					</div>
				</div>
			{/if}
		</div>
	</Panel>
{/if}
