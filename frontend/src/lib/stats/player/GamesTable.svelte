<script
	lang="ts"
	module
>
	import type { PlayerGame } from "../replies.ts";

	// `sort` gives what to order by, highest first, where that makes sense.
	const COLUMNS: {
		key: string;
		title: string;
		sort?: (row: PlayerGame) => number;
	}[] = [
		{ key: "title", title: "Game" },
		{ key: "played", title: "Played", sort: (r) => r.played },
		{ key: "streak", title: "Streak", sort: (r) => r.streak },
		{ key: "usual", title: "Usual" },
		{ key: "best", title: "Best" },
		{ key: "lately", title: "Last 7" },
		{ key: "share", title: "Rivals beaten", sort: (r) => r.share ?? -1 },
	];
</script>

<script lang="ts">
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import FormBars from "../parts/FormBars.svelte";
	import Panel from "../parts/Panel.svelte";
	import { GAMES, getStats, titleOf } from "../stats.svelte.ts";
	import { count, plural } from "../text.ts";

	let { games }: { games: PlayerGame[] } = $props();

	const stats = getStats();
	const sorted = $derived(stats.look.sort);
	const rows = $derived.by(() => {
		const sort = COLUMNS.find((c) => c.key === sorted)?.sort;
		return games.toSorted((a, b) =>
			sort
				? sort(b) - sort(a) || b.played - a.played
				: titleOf(a.game).localeCompare(titleOf(b.game))
		);
	});
</script>

<Panel
	title="Games"
	cls="flush"
	note={plural(games.length, "game")}
>
	<div class="scroll">
		<table class="games-table">
			<thead>
				<tr>
					{#each COLUMNS as { key, title, sort } (key)}
						<th
							class={key}
							aria-sort={key !== sorted
								? undefined
								: sort
									? "descending"
									: "ascending"}
						>
							{#if sort || key === "title"}
								<button
									type="button"
									onclick={() =>
										(stats.look = {
											...stats.look,
											sort: key,
										})}
								>
									{title}
								</button>
							{:else}{title}{/if}
						</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each rows as row (row.game)}
					{const usual = $derived(
						stats.formatScore(row.game, row.usual)
					)}
					{const best = $derived(
						row.best ? stats.resultScore(row.best) : "–"
					)}
					<tr>
						<td class="title">
							<a href="#game-{row.game}">
								<GameIcon
									game={GAMES[row.game]!}
									size="small"
								/>
								<span>
									{titleOf(row.game)}<small>
										usual {usual}, best {best}
									</small>
								</span>
							</a>
						</td>
						<td>{count(row.played)}</td>
						<td class="streak">
							{#if row.streak > 1}<b>{row.streak}</b>{:else}–{/if}
						</td>
						<td class="usual">{usual}</td>
						<td class="best">{best}</td>
						<td class="lately"><FormBars results={row.form} /></td>
						<td
							class="share"
							data-tip={plural(row.met, "meeting")}
						>
							{#if row.share === null}
								<span class="share-bar none">too few</span>
							{:else}
								<span class="share-bar">
									<i style:--v={row.share / 100}></i><b>
										{row.share}%
									</b>
								</span>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</Panel>
