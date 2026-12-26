<!-- @component The group page (src/stats/group.py). -->
<script lang="ts">
	import ArrowDown from "@lucide/svelte/icons/arrow-down";
	import ArrowUp from "@lucide/svelte/icons/arrow-up";
	import Pill from "#lib/shared/Pill.svelte";
	import { scoreCell, timeCell } from "#lib/shared/ranks.ts";
	import Halves from "../parts/Halves.svelte";
	import Panel from "../parts/Panel.svelte";
	import PageHead from "#lib/shared/PageHead.svelte";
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

	/** Places or points since the period before. */
	const MOVED =
		"min-w-[2.6em] text-right text-xs font-semibold text-muted tabular-nums";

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
		<Pill
			tone="primary"
			class="align-middle"
		>
			Primary server
		</Pill>{:else}{stats.pickName}{/if}{/snippet}

{#snippet controls()}
	<Segmented
		label="Period"
		grow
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
			class={MOVED}
			data-tip="Not ranked the period before"
		>
			new
		</span>
	{:else}
		<span
			class={[
				MOVED,
				moved > 0 && "text-accent!",
				moved < 0 && "text-fire-ink!",
			]}
			data-tip="{moved
				? measure.moved
				: 'No change'} since the period before"
		>
			{#if moved}{const Arrow = $derived(
					moved > 0 ? ArrowUp : ArrowDown
				)}<Arrow
					class="mr-px inline size-3 stroke-3 align-[-1px]"
					aria-label={moved > 0 ? "up" : "down"}
				/>{Math.abs(moved)}{:else}–{/if}
		</span>
	{/if}
{/snippet}

{#snippet cells(row: GroupRow)}
	{@render movedCell(row)}
	<span class={[scoreCell, "min-w-[2.8em] text-right"]}>
		{row.value === null ? "–" : row.value + measure.unit}
	</span>
	<span class={[timeCell, "min-w-[4.4em]"]}>{count(row.met)} met</span>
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
		<div
			class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,270px),1fr))] gap-x-6 gap-y-[22px]"
		>
			{#each reply.awards as award (award.kind)}<AwardFact
					{award}
				/>{/each}
		</div>
	</Panel>
{/if}
<Halves>
	<Standings
		table={reply.standings}
		{cells}
		columns="grid-cols-[1.8rem_minmax(0,1fr)_auto_auto_auto]"
		tools={rankings}
	/>
	<RankChart
		{reply}
		{measure}
	/>
</Halves>
<Champions champions={reply.champions} />
<Turnout turnout={reply.turnout} />
<Matrix
	matrix={reply.matrix}
	game={asked.matrix}
/>
