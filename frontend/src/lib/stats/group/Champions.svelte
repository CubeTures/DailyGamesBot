<script lang="ts">
	import { lift, link } from "#lib/shared/control.ts";
	import Empty from "#lib/shared/Empty.svelte";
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
		<div
			class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-2"
		>
			{#each rows as { game, top, second, mine, rated } (game)}
				<a
					class={[
						"flex items-center gap-3 rounded-xl bg-[color-mix(in_oklab,var(--tint,var(--color-muted))_8%,var(--color-surface))] p-2.5",
						lift,
					]}
					href="#game-{game}"
					data-game={game}
				>
					<GameIcon
						game={GAMES[game]!}
						size="medium"
					/>
					<span class="grid min-w-0">
						<small class="text-sm text-muted">
							{titleOf(game)}
						</small>
						<b class="leading-[1.35] wrap-anywhere">
							<Name player={top!.player} />
						</b>
						<small class="text-sm text-muted">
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
			<p class="mt-3 text-sm text-muted">
				Up for grabs, with too few meetings:
				{#each open as { game }, i (game)}{i > 0 ? ", " : ""}<a
						class={link}
						href="#game-{game}"
					>
						{titleOf(game)}
					</a>{/each}.
			</p>
		{/if}
	{:else}
		<Empty inside>No game has two ranked players in this period.</Empty>
	{/if}
</Panel>
