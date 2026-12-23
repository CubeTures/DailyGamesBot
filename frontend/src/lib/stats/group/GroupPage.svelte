<!-- @component The group page (src/stats/group.py). -->
<script lang="ts">
	import Panel from "../parts/Panel.svelte";
	import PageHead from "../parts/PageHead.svelte";
	import Segmented from "../parts/Segmented.svelte";
	import Standings from "../parts/Standings.svelte";
	import Stepper from "../parts/Stepper.svelte";
	import type { GroupReply, GroupRow } from "../replies.ts";
	import { getStats, type Asked } from "../stats.svelte.ts";
	import { count, plural } from "../text.ts";
	import AwardFact from "./AwardFact.svelte";
	import Champions from "./Champions.svelte";
	import Matrix from "./Matrix.svelte";
	import { MEASURES } from "./measures.ts";
	import RankChart from "./RankChart.svelte";
	import Turnout from "./Turnout.svelte";

	let { reply, asked }: { reply: GroupReply; asked: Asked } = $props();

	const PERIODS: [Asked["period"], string][] = [
		["week", "Week"],
		["month", "4 weeks"],
		["all", "All time"],
	];
	const RANKINGS = Object.entries(MEASURES).map(
		([by, m]): [Asked["by"], string] => [by as Asked["by"], m.title]
	);

	const stats = getStats();
	const { period } = $derived(reply);
	const allTime = $derived(asked.period === "all");
	const dates = $derived(stats.formatDays(period.from, period.to));
	const measure = $derived(MEASURES[asked.by]);
	const tagline = $derived(
		`${plural(reply.players, "player")} finished ${plural(reply.finished, "puzzle")}, ` +
			(allTime ? "since " + stats.formatDay(0) : dates)
	);
</script>

{#snippet title()}{#if stats.pickedServer && stats.pickedServer === stats.primaryServer}{stats.pickName}
		<span class="pill primary">
			Primary server
		</span>{:else}{stats.pickName}{/if}{/snippet}

{#snippet controls()}
	<Segmented
		label="Period"
		options={PERIODS}
		value={asked.period}
		onpick={(period) => stats.ask({ period })}
	/>
	{#if !allTime}
		<Stepper
			unit={asked.period === "week" ? "week" : "four weeks"}
			back={period.back}
			most={period.most_back}
			onstep={(back) => stats.ask({ back })}
		/>
	{/if}
{/snippet}

{#snippet movedCell({ moved }: GroupRow)}
	{#if moved === null}
		<span></span>
	{:else if moved === "new"}
		<span
			class="moved"
			data-tip="Not ranked the period before"
		>
			new
		</span>
	{:else}
		<span
			class={["moved", { up: moved > 0, down: moved < 0 }]}
			data-tip="{moved
				? measure.moved
				: 'No change'} since the period before"
		>
			{moved ? (moved > 0 ? "▲" : "▼") + Math.abs(moved) : "–"}
		</span>
	{/if}
{/snippet}

{#snippet cells(row: GroupRow)}
	{@render movedCell(row)}
	<span class="score">
		{row.value === null ? "–" : row.value + measure.unit}
	</span>
	<span class="time">{count(row.met)} met</span>
{/snippet}

{#snippet rankings()}
	<Segmented
		label="Rank by"
		options={RANKINGS}
		value={asked.by}
		onpick={(by) => stats.ask({ by })}
	/>
{/snippet}

<PageHead
	{title}
	{tagline}
	{controls}
/>
{#if reply.awards.length}
	<Panel
		title="Awards"
		note={allTime ? "All time" : dates}
	>
		<div class="facts">
			{#each reply.awards as award (award.kind)}<AwardFact
					{award}
				/>{/each}
		</div>
	</Panel>
{/if}
<div class="halves">
	<Standings
		table={reply.standings}
		{cells}
		tools={rankings}
	/>
	<RankChart
		{reply}
		{measure}
	/>
</div>
<Champions champions={reply.champions} />
<Turnout turnout={reply.turnout} />
<Matrix
	matrix={reply.matrix}
	game={asked.matrix}
/>
