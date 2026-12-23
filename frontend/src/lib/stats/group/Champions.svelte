<script lang="ts">
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import Name from "../parts/Name.svelte";
	import Panel from "../parts/Panel.svelte";
	import type { Champion } from "../replies.ts";
	import { GAMES, getStats, titleOf } from "../stats.svelte.ts";
	import { ordinal } from "../text.ts";

	let { champions }: { champions: Champion[] } = $props();

	const stats = getStats();
	const held = $derived(champions.filter((c) => c.top));
	const open = $derived(champions.filter((c) => !c.top));
	const rows = $derived(
		stats.shorten("champions", held, 9, (c) => c.top!.player)
	);
</script>

<Panel
	title="Champions"
	info="Who has beaten the most rivals in each game."
	more={{
		list: "champions",
		total: held.length,
		shown: rows.length,
		what: "game",
	}}
>
	{#if held.length}
		<div class="champions">
			{#each rows as { game, top, second, mine, rated } (game)}
				<a
					href="#game-{game}"
					data-game={game}
				>
					<GameIcon
						game={GAMES[game]!}
						size="medium"
					/>
					<span>
						<small>{titleOf(game)}</small><b>
							<Name player={top!.player} />
						</b>
						<small>
							{#if stats.isMe(top!.player)}{top!.value}% of rivals
								beaten; <Name player={second} /> is next{:else}{top!
									.value}% of rivals beaten{mine
									? `; you're ${ordinal(mine)} of ${rated}`
									: ""}{/if}
						</small>
					</span>
				</a>
			{/each}
		</div>
		{#if open.length}
			<p class="note">
				Up for grabs, with too few meetings:
				{#each open as { game }, i (game)}{i > 0 ? ", " : ""}<a
						href="#game-{game}"
					>
						{titleOf(game)}
					</a>{/each}.
			</p>
		{/if}
	{:else}
		<p>No game has two ranked players in this period.</p>
	{/if}
</Panel>
