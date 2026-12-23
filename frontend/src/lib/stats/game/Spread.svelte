<!-- @component The share of results at each score. -->
<script lang="ts">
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
</script>

<Panel
	title="Spread"
	{game}
	info={"The share of results at each score" +
		(GAMES[game]!.higherWins ? "." : "; lower is better.")}
>
	<div class="histogram">
		{#each spread as bin, i (i)}
			{const [label, range] = $derived(describe(bin))}
			<div
				data-tip="{range}: {played
					? `you ${Math.round(bin.me)}%, `
					: ''}others {Math.round(bin.all)}%"
			>
				<span class="pair">
					{#if played}<i
							class="mine"
							style:height="{(bin.me / top) * 100}%"
						></i>{/if}<i
						class="rest"
						style:height="{(bin.all / top) * 100}%"
					></i>
				</span><span class="x">{label}</span>
			</div>
		{/each}
	</div>
	<Legend
		items={[
			...(played ? [{ cls: "mine", player: stats.me }] : []),
			{ cls: "rest", label: "Everyone else" },
		]}
	/>
</Panel>
