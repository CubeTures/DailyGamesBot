<script lang="ts">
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
		<div class="achievements">
			{#each achievements as { game, records } (game)}
				<a href="#game-{game}">
					<GameIcon
						game={GAMES[game]!}
						size="small"
					/>
					<span>
						<b>
							{titleOf(game)}
						</b>{#each records as record (record.kind)}<small>
								{RECORD_TITLES[record.kind]}
								<em>{stats.recordValue(record, game)}</em>
							</small>{/each}
					</span>
				</a>
			{/each}
		</div>
	{:else}
		<p>None yet.</p>
	{/if}
</Panel>
