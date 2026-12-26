<!-- @component The share of results at each score. -->
<script lang="ts">
	import { COLORS } from "../chart.ts";
	import Histogram from "../parts/Histogram.svelte";
	import Legend from "../parts/Legend.svelte";
	import Panel from "../parts/Panel.svelte";
	import type { Bin } from "../replies.ts";
	import { GAMES, getStats } from "../stats.svelte.ts";

	/** `played` is whether the viewer has. */
	let {
		game,
		spread,
		played,
	}: { game: string; spread: Bin[]; played: boolean } = $props();

	const stats = getStats();
	const top = $derived(
		Math.max(...spread.flatMap((bin) => [bin.me, bin.all])) || 1
	);

	/** What goes under a bin, and what it covers in words. */
	function describe({
		from,
		to,
		lost,
		more,
	}: Bin): [label: string, range: string] {
		if (lost) return ["–", "Not finished"];
		const start = stats.formatScore(game, from);
		const few = stats.hasFewScores(game);
		const short = !few && from >= 10000 ? from / 1000 + "k" : start;
		if (more) return [short + "+", start + " or more"];
		return [short, few ? start : `${start}–${stats.formatScore(game, to)}`];
	}

	const bins = $derived(
		spread.map((bin) => {
			const [label, range] = describe(bin);
			const yours = played ? `you ${Math.round(bin.me)}%, ` : "";
			const rest = { height: (bin.all / top) * 100, color: COLORS.rest };
			const mine = { height: (bin.me / top) * 100, color: COLORS.mine };
			return {
				label,
				tip: `${range}: ${yours}others ${Math.round(bin.all)}%`,
				bars: played ? [mine, rest] : [rest],
			};
		})
	);
</script>

<Panel
	title="Spread"
	{game}
	info={"The share of results at each score" +
		(GAMES[game]!.higherWins ? "." : "; lower is better.")}
>
	<Histogram
		bar="min(42%, 18px)"
		{bins}
	/>
	<Legend
		items={[
			...(played ? [{ color: COLORS.mine, player: stats.me }] : []),
			{ color: COLORS.rest, label: "Everyone else" },
		]}
	/>
</Panel>
