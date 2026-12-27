<script lang="ts">
	import Fact from "../parts/Fact.svelte";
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
		<div
			class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,170px),1fr))] gap-x-6 gap-y-[22px]"
		>
			{#each records as record (record.kind)}
				<Fact label={RECORD_TITLES[record.kind]}>
					{#snippet value()}{stats.recordValue(
							record,
							game
						)}{/snippet}
					<Name
						player={record.player}
						link
						reach="over"
					/>{when(record)}
				</Fact>
			{/each}
			{#if toughest}
				<Fact label="Toughest puzzle">
					{#snippet value()}{stats.formatDay(toughest.day)}{/snippet}
					{#if isWin(toughest.best)}{toughest.players} played; best was
						{stats.resultScore(toughest.best)} by <Name
							player={toughest.best.player}
							inSentence
						/>{:else}{toughest.players} played; nobody finished it{/if}
				</Fact>
			{/if}
		</div>
	</Panel>
{/if}
