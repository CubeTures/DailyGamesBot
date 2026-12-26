<script lang="ts">
	import Empty from "#lib/shared/Empty.svelte";
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import Panel from "../parts/Panel.svelte";
	import type { PlayerPage } from "../replies.ts";
	import {
		GAMES,
		getStats,
		RECORD_TITLES,
		titleOf,
	} from "../stats.svelte.ts";

	interface Props {
		player: string;
		achievements: PlayerPage["achievements"];
	}
	let { player, achievements }: Props = $props();

	const stats = getStats();
</script>

<Panel
	title="Achievements"
	info="The group records {stats.isMe(player) ? 'you' : 'they'} hold."
>
	{#if achievements.length}
		<div
			class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,210px),1fr))] gap-x-2"
		>
			{#each achievements as { game, records } (game)}
				<a
					class="group flex items-start gap-3 rounded-xl py-2"
					href="#game-{game}"
				>
					<GameIcon
						game={GAMES[game]!}
						size="small"
					/>
					<span class="grid min-w-0">
						<b class="leading-[1.3] group-hover:underline">
							{titleOf(game)}
						</b>{#each records as record (record.kind)}<small
								class="text-sm text-muted"
							>
								{RECORD_TITLES[record.kind]}
								<em class="font-semibold text-ink not-italic">
									{stats.recordValue(record, game)}
								</em>
							</small>{/each}
					</span>
				</a>
			{/each}
		</div>
	{:else}
		<Empty inside>None yet.</Empty>
	{/if}
</Panel>
