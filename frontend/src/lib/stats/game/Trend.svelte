<!-- @component The subject's scores over time, and whoever they're compared with. -->
<script lang="ts">
	import { mean, median } from "d3-array";
	import { scaleLinear } from "d3-scale";
	import Empty from "#lib/shared/Empty.svelte";
	import {
		CHART_LINE,
		CHART_TEXT,
		COLORS,
		linePath,
		type Point,
	} from "../chart.ts";
	import GridLine from "../parts/GridLine.svelte";
	import Legend from "../parts/Legend.svelte";
	import Panel from "../parts/Panel.svelte";
	import PlayerDropdown from "../parts/PlayerDropdown.svelte";
	import type { GamePage, Win } from "../replies.ts";
	import { GAMES, getStats } from "../stats.svelte.ts";
	import { duration } from "../text.ts";

	let { reply }: { reply: GamePage } = $props();

	const LEFT = 50;

	const stats = getStats();
	const { game, subject, inside } = $derived(reply);
	const { results, versus } = $derived(reply.trend);
	const { higherWins } = $derived(GAMES[game]!);
	const few = $derived(stats.hasFewScores(game));
	const average = $derived(few ? mean : median);
	/** How many results each point of the line covers. */
	const smoothing = $derived(results.length > 100 ? 28 : 7);
	const height = $derived(
		inside?.kind === "rounds" && stats.wide ? 330 : stats.phone ? 240 : 210
	);
	let width = $state(0);

	/** The scores the chart covers, the worst twentieth left off its end. */
	function range(wins: Win[]): [low: number, high: number] {
		const scores = wins.map((r) => r.score).sort((a, b) => a - b);
		const strays = scores.length < 20 ? 0 : Math.ceil(scores.length / 20);
		const low = scores[higherWins ? strays : 0]!;
		const high = scores[scores.length - 1 - (higherWins ? 0 : strays)]!;
		return [low, low === high ? low + 1 : high];
	}

	const plot = $derived.by(() => {
		const to = reply.last;
		const [low, high] = range([...results, ...versus]);
		const from = Math.min(to - 1, results[0]!.day, versus[0]?.day ?? to);
		const x = scaleLinear([from, to], [LEFT, width - 8]);
		const y = scaleLinear(
			[low, high],
			higherWins ? [height - 30, 10] : [10, height - 30]
		).clamp(true);
		const line = (wins: Win[]) =>
			linePath(
				wins.map((r, i): Point => {
					const latest = wins.slice(
						Math.max(0, i - smoothing + 1),
						i + 1
					);
					return [
						x(r.day),
						y(average(latest, (other) => other.score)!),
					];
				})
			);
		// Dates along the bottom, at the ends and evenly between if there's room.
		const between =
			width < 460
				? []
				: [1 / 3, 2 / 3].map((t) => Math.round(from + (to - from) * t));
		const days = [from, ...between, to].map((day) => ({
			day,
			anchor: day === to ? "end" : day === from ? "start" : "middle",
		}));
		return { x, y, line, days, scores: [low, (low + high) / 2, high] };
	});

	function tip(r: Win): string {
		const time = r.time === null ? "" : " in " + duration(r.time);
		return `${stats.formatDay(r.day)}: ${stats.resultScore(r)}${time}`;
	}
</script>

{#snippet tools()}
	<PlayerDropdown
		label="Compare with"
		players={reply.compare}
		value={reply.versus ?? ""}
		none="Compare with…"
		onpick={(versus) => stats.ask({ versus })}
	/>
{/snippet}

<Panel
	title="Over time"
	{game}
	wide={!inside}
	info="Better is up. Lines are the {few
		? 'average'
		: 'median'} of the last {smoothing} results."
	{tools}
>
	{#if results.length < 3}
		<Empty inside>Needs three results.</Empty>
	{:else}
		<svg
			class="block w-full overflow-visible"
			{height}
			bind:clientWidth={width}
		>
			{#if width}
				{const { x, y, line, days, scores } = $derived(plot)}
				{#each scores as score, i (i)}
					<GridLine
						left={LEFT}
						right={width}
						y={y(score)}
						label={stats.formatScore(game, score)}
					/>
				{/each}
				{#each days as { day, anchor }, i (i)}
					<text
						class={[CHART_TEXT, "fill-muted"]}
						x={x(day)}
						y={height - 4}
						text-anchor={anchor}
					>
						{stats.formatDay(day)}
					</text>
				{/each}
				{#each results as r, i (i)}
					<circle
						class="fill-[color-mix(in_oklab,var(--color-accent)_32%,var(--color-surface))]"
						cx={x(r.day)}
						cy={y(r.score)}
						r={results.length > 100 ? 2.5 : 3.5}
					/>
				{/each}
				{#if versus.length}<path
						class={CHART_LINE}
						stroke={COLORS.versus}
						d={line(versus)}
					/>{/if}
				<path
					class={CHART_LINE}
					stroke={COLORS.mine}
					d={line(results)}
				/>
				{#each results as r, i (i)}
					<circle
						class="fill-transparent hover:fill-accent-soft"
						cx={x(r.day)}
						cy={y(r.score)}
						r="10"
						data-tip={tip(r)}
					/>
				{/each}
			{/if}
		</svg>
		<Legend
			items={[
				{ color: COLORS.mine, player: subject },
				...(versus.length
					? [{ color: COLORS.versus, player: reply.versus! }]
					: []),
			]}
		/>
	{/if}
</Panel>
