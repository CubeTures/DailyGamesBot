<!--
@component
The standings of a group or game, as a panel. `cells` draws what follows a
row's name; the server marks those `near` the top or the viewer.
-->
<script
	lang="ts"
	generics="Row extends StandingsRow"
>
	import { medalOrRank } from "#lib/shared/format.ts";
	import type { Snippet } from "svelte";
	import type { Standings, StandingsRow } from "../replies.ts";
	import { getStats } from "../stats.svelte.ts";
	import InfoButton from "./InfoButton.svelte";
	import Panel from "./Panel.svelte";

	interface Props {
		table: Standings<Row>;
		cells: Snippet<[Row]>;
		game?: string;
		info?: string;
		tools?: Snippet;
	}
	let { table, cells, ...options }: Props = $props();

	const stats = getStats();
	const all = $derived(table.rows);
	const ranked = $derived(all.filter((r) => r.rank).length);
	const rows = $derived(
		stats.isOpen("standings") ? all : all.filter((r) => r.near)
	);
	const firstUnranked = $derived(
		ranked ? rows.find((r) => !r.rank) : undefined
	);

	/** Whether rows are left out before the one at `i`. */
	function isAfterGap(i: number): boolean {
		return i > 0 && all[all.indexOf(rows[i]!) - 1] !== rows[i - 1];
	}
</script>

<Panel
	title="Standings"
	cls="flush"
	more={{
		list: "standings",
		total: all.length,
		shown: rows.length,
		what: "player",
	}}
	{...options}
>
	<ol class="ranks standings">
		{#each rows as row, i (row.player)}
			{#if row === firstUnranked}
				<li class="unranked">
					Unranked<InfoButton
						text="Too few meetings to rank: under {table.least} shared puzzles, or too few rivals"
					/>
				</li>
			{:else if isAfterGap(i)}
				<li
					class="gap"
					aria-hidden="true"
				>
					⋯
				</li>
			{/if}
			<li class={stats.whoClass(row.player)}>
				<a
					class={["row", { lit: stats.lit === row.player }]}
					data-line={row.player}
					href="#player-{row.player}"
				>
					<span class="rank medal">
						{row.rank
							? ranked > 1
								? medalOrRank(row.rank)
								: row.rank
							: ""}
					</span>
					<span class="name">{stats.nameOf(row.player)}</span>
					{@render cells(row)}
				</a>
			</li>
		{/each}
	</ol>
</Panel>
