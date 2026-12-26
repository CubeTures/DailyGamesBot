<!-- @component Recent results as bars: how good each was by the player's own standards. -->
<script lang="ts">
	import type { OwnResult } from "../replies.ts";
	import { getStats } from "../stats.svelte.ts";
	import { isWin } from "../text.ts";

	let { results, class: cls }: { results: OwnResult[]; class?: string } =
		$props();

	const stats = getStats();
</script>

<span
	class={["inline-flex h-[22px] items-end gap-0.5", cls]}
	role="img"
	aria-label="Last {results.length} results"
>
	{#each results as result, i (i)}
		{const won = $derived(isWin(result))}
		<i
			class={[
				"w-[5px] rounded-t-xs",
				won ? "bg-accent" : "bg-line-strong",
			]}
			style:height="{won ? 18 + result.percent * 0.82 : 12}%"
			data-tip="{stats.formatDay(result.day)}: {stats.resultScore(
				result
			)}"
		></i>
	{/each}
</span>
