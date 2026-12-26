<!-- @component A line across a chart at `y`, labelled at its left. -->
<svelte:options namespace="svg" />

<script lang="ts">
	import { CHART_TEXT } from "../chart.ts";

	interface Props {
		left: number;
		right: number;
		y: number;
		label: string;
		even?: boolean;
	}
	let { left, right, y, label, even = false }: Props = $props();
</script>

<line
	class={even ? "stroke-line-strong" : "stroke-line"}
	x1={left}
	x2={right}
	y1={y}
	y2={y}
/>
<text
	class={[CHART_TEXT, "fill-muted"]}
	x={left - 8}
	y={y + 4}
	text-anchor="end"
>
	{label}
</text>
