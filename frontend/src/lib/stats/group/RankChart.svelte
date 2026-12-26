<script lang="ts">
	import { range } from "d3-array";
	import { scaleLinear } from "d3-scale";
	import { innerWidth } from "svelte/reactivity/window";
	import Empty from "#lib/shared/Empty.svelte";
	import {
		CHART_LINE,
		CHART_TEXT,
		fitText,
		linePath,
		spreadLabels,
		textWidth,
		type Point,
	} from "../chart.ts";
	import GridLine from "../parts/GridLine.svelte";
	import Panel from "../parts/Panel.svelte";
	import type { ChartLine, GroupReply } from "../replies.ts";
	import { getStats } from "../stats.svelte.ts";
	import { clamp } from "../text.ts";
	import type { RankMeasure } from "./measures.ts";

	let { reply, measure }: { reply: GroupReply; measure: RankMeasure } =
		$props();

	const LEFT = 40;

	const stats = getStats();
	const all = $derived(reply.chart.lines);
	const isExtra = (line: ChartLine) =>
		line.index >= 4 && !stats.isMe(line.player);
	const lines = $derived(
		all.filter(
			(line) => !(stats.phone && isExtra(line)) && line.points.length > 1
		)
	);
	const cut = $derived(reply.chart.cut || (stats.phone && all.some(isExtra)));
	const drawn = $derived(
		cut
			? ` Only the leaders and ${stats.phone ? "you" : "those around you"} are drawn.`
			: ""
	);
	// About as tall as the standings beside it.
	const height = $derived(
		(innerWidth.current ?? 0) <= 760
			? 300
			: clamp(reply.standings.rows.length * 38 - 60, 280, 440)
	);
	let width = $state(0);

	const endOf = (line: ChartLine) => line.points.at(-1)![1];

	const plot = $derived.by(() => {
		const from = reply.chart.start;
		const { to } = reply.period;
		const { step } = measure;
		const values = lines.flatMap((l) => l.points.map(([, value]) => value));
		const low = Math.floor(Math.min(...values) / step) * step;
		const high = Math.max(
			Math.ceil(Math.max(...values) / step) * step,
			low + step
		);
		const longest = Math.max(
			...lines.map((l) => textWidth(stats.nameOf(l.player)))
		);
		const nameWidth = Math.min(width < 460 ? 90 : 116, longest) + 1;
		const right = width - nameWidth - 14;
		const x = scaleLinear([from, Math.max(from + 1, to)], [LEFT, right]);
		const y = scaleLinear([low, high], [height - 30, 8]);
		const ticks = range(low, high + step, step);
		const sorted = lines.toSorted((a, b) => endOf(b) - endOf(a));
		const labels = spreadLabels(
			sorted.map((l) => y(endOf(l))),
			17,
			height - 32
		);
		const paths = sorted.map((line, i) => {
			const points = line.points.map(([day, value]): Point => [
				x(day),
				y(value),
			]);
			return {
				player: line.player,
				end: Math.round(endOf(line)),
				path: linePath(points),
				lead: linePath([points.at(-1)!, [right + 8, labels[i]!]]),
				labelY: labels[i]! + 4,
				name: fitText(stats.nameOf(line.player), nameWidth),
			};
		});
		// The viewer's is drawn last, over the others.
		paths.sort(
			(a, b) =>
				Number(stats.isMe(a.player)) - Number(stats.isMe(b.player))
		);
		return { from, to, right, x, y, ticks, paths };
	});
</script>

<Panel
	title="{measure.title} over time"
	info={measure.info + drawn}
>
	{#if !all.length}
		<Empty inside>Nobody has enough meetings yet.</Empty>
	{:else if !lines.length}
		<Empty inside>Not enough history before this date.</Empty>
	{:else}
		<svg
			class="block w-full overflow-visible"
			{height}
			bind:clientWidth={width}
		>
			{#if width}
				{const { from, to, right, x, y, ticks, paths } = $derived(plot)}
				{#each ticks as tick (tick)}
					<GridLine
						left={LEFT}
						{right}
						y={y(tick)}
						label={tick + measure.unit}
						even={tick === measure.even}
					/>
				{/each}
				<text
					class={[CHART_TEXT, "fill-muted"]}
					x={x(from)}
					y={height - 4}
					text-anchor="start"
				>
					{stats.formatDay(from)}
				</text>
				<text
					class={[CHART_TEXT, "fill-muted"]}
					x={x(to)}
					y={height - 4}
					text-anchor="end"
				>
					{stats.formatDay(to)}
				</text>
				{#each paths as { player, end, path, lead, labelY, name } (player)}
					{const who = $derived(stats.whoIs(player))}
					{const lit = $derived(stats.lit === player)}
					<g
						data-who={who}
						data-line={player}
						data-tip="{stats.nameOf(player)}: {end}{measure.unit}"
					>
						<!-- Easier to point at than the line. -->
						<path
							class="fill-none stroke-transparent stroke-14"
							d={path}
						/>
						<path
							class={[
								CHART_LINE,
								who === "me"
									? "stroke-who"
									: lit
										? "stroke-ink"
										: "stroke-quiet",
							]}
							d={path}
						/>
						<path
							class="fill-none stroke-line-strong"
							d={lead}
						/>
						<text
							class={[
								CHART_TEXT,
								who
									? "fill-who font-semibold"
									: lit
										? "fill-ink font-bold"
										: "fill-muted",
							]}
							x={right + 12}
							y={labelY}
							text-anchor="start"
						>
							{name}
						</text>
					</g>
				{/each}
			{/if}
		</svg>
	{/if}
</Panel>
