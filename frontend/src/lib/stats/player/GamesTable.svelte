<script
	lang="ts"
	module
>
	import type { PlayerGame } from "../replies.ts";

	const CELL =
		"px-2.5 py-2 whitespace-nowrap tabular-nums max-sm:px-[5px] max-sm:py-[9px]";
	const LOOKS = {
		title: "pl-4 text-left max-sm:pl-4 max-sm:whitespace-normal",
		streak: "text-right max-xs:hidden",
		/** Left out on a phone. */
		detail: "text-right max-sm:hidden",
		number: "text-right",
		share: "w-[210px] text-right pr-4 max-sm:w-[4.8em] max-sm:pr-4",
	};

	// `sort` gives what to order by, highest first, where that makes sense.
	const COLUMNS: {
		key: string;
		title: string;
		sort?: (row: PlayerGame) => number;
		look?: string;
	}[] = [
		{ key: "title", title: "Game", look: LOOKS.title },
		{
			key: "played",
			title: "Played",
			sort: (r) => r.played,
			look: LOOKS.number,
		},
		{
			key: "streak",
			title: "Streak",
			sort: (r) => r.streak,
			look: LOOKS.streak,
		},
		{ key: "usual", title: "Usual", look: LOOKS.detail },
		{ key: "best", title: "Best", look: LOOKS.detail },
		{ key: "lately", title: "Last 7", look: LOOKS.detail },
		{
			key: "share",
			title: "Rivals beaten",
			sort: (r) => r.share ?? -1,
			look: LOOKS.share,
		},
	];
</script>

<script lang="ts">
	import ArrowDown from "@lucide/svelte/icons/arrow-down";
	import ArrowUp from "@lucide/svelte/icons/arrow-up";
	import ArrowUpDown from "@lucide/svelte/icons/arrow-up-down";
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
	flush
	note={plural(games.length, "game")}
>
	<div class="overflow-x-auto">
		<!-- On a phone, usual and best are under the game's name, so nothing
		     scrolls. -->
		<table
			class="w-full min-w-[720px] border-separate border-spacing-0 text-base max-sm:min-w-0"
		>
			<thead>
				<tr>
					{#each COLUMNS as { key, title, sort, look } (key)}
						<th
							class={[
								CELL,
								look,
								"text-sm max-sm:text-xs max-sm:whitespace-normal",
								key === sorted
									? "font-bold text-ink"
									: "font-medium text-muted",
							]}
							aria-sort={key !== sorted
								? undefined
								: sort
									? "descending"
									: "ascending"}
						>
							{#if sort || key === "title"}
								<button
									type="button"
									class="inline-flex items-center gap-1 py-1 hover:text-ink"
									onclick={() =>
										(stats.look = {
											...stats.look,
											sort: key,
										})}
								>
									{const Arrow = $derived(
										key !== sorted
											? ArrowUpDown
											: sort
												? ArrowDown
												: ArrowUp
									)}{title}<Arrow
										class={[
											"size-3 flex-none opacity-70",
											key !== sorted && "max-sm:hidden",
										]}
									/>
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
					<tr class="*:border-t *:border-tint-line">
						<td class={[CELL, LOOKS.title]}>
							<a
								class="flex items-center gap-2.5 font-semibold hover:underline"
								href="#game-{row.game}"
							>
								<GameIcon
									game={GAMES[row.game]!}
									size="small"
								/>
								<span class="max-sm:leading-tight">
									{titleOf(row.game)}<small
										class="block text-xs font-normal text-muted sm:hidden"
									>
										usual {usual}, best {best}
									</small>
								</span>
							</a>
						</td>
						<td class={[CELL, LOOKS.number]}>
							{count(row.played)}
						</td>
						<td class={[CELL, LOOKS.streak]}>
							{#if row.streak > 1}<b class="text-fire-ink">
									{row.streak}
								</b>{:else}–{/if}
						</td>
						<td class={[CELL, LOOKS.detail]}>{usual}</td>
						<td class={[CELL, LOOKS.detail]}>{best}</td>
						<td class={[CELL, LOOKS.detail]}>
							<FormBars results={row.form} />
						</td>
						<td
							class={[CELL, LOOKS.share]}
							data-tip={plural(row.met, "meeting")}
						>
							{#if row.share === null}
								<span
									class="text-sm text-muted max-sm:whitespace-normal"
								>
									too few
								</span>
							{:else}
								<span
									class="flex items-center justify-end gap-2.5"
								>
									<!-- Marked at even. -->
									<span
										class="relative h-2 flex-1 rounded-sm bg-[color-mix(in_oklab,var(--color-accent)_16%,var(--color-surface))] bg-[image:linear-gradient(90deg,transparent_calc(50%-1px),var(--color-muted)_0_calc(50%+1px),transparent_0)] max-sm:hidden"
									>
										<i
											class="absolute left-0 h-2 rounded-sm bg-accent"
											style:width="{row.share}%"
										></i>
									</span>
									<b class="min-w-[2.6em]">{row.share}%</b>
								</span>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</Panel>
