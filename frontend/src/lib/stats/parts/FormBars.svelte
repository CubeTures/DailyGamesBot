<!-- @component Recent results as bars: how good each was by the player's own standards. -->
<script lang="ts">
	import type { OwnResult } from "../replies.ts";
	import { getStats } from "../stats.svelte.ts";
	import { isWin } from "../text.ts";

	let { results }: { results: OwnResult[] } = $props();

	const stats = getStats();
</script>

<span
	class="form"
	role="img"
	aria-label="Last {results.length} results"
>
	{#each results as result, i (i)}
		{const won = $derived(isWin(result))}
		<i
			class={{ lost: !won }}
			style:height="{won ? 18 + result.percent * 0.82 : 12}%"
			data-tip="{stats.formatDay(result.day)}: {stats.resultScore(
				result
			)}"
		></i>
	{/each}
</span>
