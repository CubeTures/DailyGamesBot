<script lang="ts">
	import { innerWidth } from "svelte/reactivity/window";
	import {
		fitText,
		linePath,
		spreadLabels,
		textWidth,
		widthOf,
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
			: clamp(reply.standings.rows.length * 35 - 60, 280, 440)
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
		const x = (day: number) =>
			LEFT + ((day - from) / Math.max(1, to - from)) * (right - LEFT);
		const y = (value: number) =>
			8 + ((high - value) / (high - low)) * (height - 38);

		const ticks: number[] = [];
		for (let value = low; value <= high; value += step) ticks.push(value);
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
		<p class="quiet">Nobody has enough meetings yet.</p>
	{:else if !lines.length}
		<p class="quiet">Not enough history before this date.</p>
	{:else}
		<svg
			class="chart"
			{height}
			{@attach widthOf((w) => (width = w))}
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
					x={x(from)}
					y={height - 4}
					text-anchor="start"
				>
					{stats.formatDay(from)}
				</text>
				<text
					x={x(to)}
					y={height - 4}
					text-anchor="end"
				>
					{stats.formatDay(to)}
				</text>
				{#each paths as { player, end, path, lead, labelY, name } (player)}
					<g
						class={[
							"line",
							stats.whoClass(player),
							{ lit: stats.lit === player },
						]}
						data-line={player}
						data-tip="{stats.nameOf(player)}: {end}{measure.unit}"
					>
						<path
							class="hit-line"
							d={path}
						/>
						<path
							class="ink"
							d={path}
						/>
						<path
							class="lead"
							d={lead}
						/>
						<text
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
