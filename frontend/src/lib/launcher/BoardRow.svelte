<script lang="ts">
	import { formatTime, medalOrRank, playerName } from "#lib/shared/format.ts";
	import { getLauncher } from "./launcher.svelte.ts";
	import { formatScore, hasScore, isLost, type Result } from "./results.ts";

	interface Props {
		result: Result;
		/** From 0. */
		rank: number;
		isNew?: boolean;
		/** Shows its announcement. */
		onopen: () => void;
		tabindex?: number;
	}
	let { result, rank, isNew = false, onopen, tabindex }: Props = $props();

	const launcher = getLauncher();
	const lost = $derived(isLost(result));
	const scored = $derived(hasScore(result) && !lost);
	const isMe = $derived(result.discord_id === launcher.viewer);
	const time = $derived(result.data.time_secs);
</script>

{#snippet cells()}
	{#if lost}
		<span
			class="rank medal"
			title="Lost"
		>
			💀
		</span>
	{:else}
		<span class={["rank", { medal: rank < 3 && scored }]}>
			{scored ? medalOrRank(rank + 1) : rank + 1}
		</span>
	{/if}
	<span class="name">{playerName(result.discord_id, result.name)}</span>
	<span class={["score", { lost: !scored }]}>{formatScore(result)}</span>
	<span class="time">{typeof time === "number" ? formatTime(time) : ""}</span>
{/snippet}

<li
	class={{ me: isMe, primary: !isMe && result.in_primary, fresh: isNew }}
	style:--r={Math.min(rank, 10)}
	data-player={result.discord_id}
>
	{#if result.announcement}
		<button
			type="button"
			class="row"
			title="Show the Discord announcement"
			{tabindex}
			onclick={onopen}
		>
			{@render cells()}
		</button>
	{:else}
		<div class="row">{@render cells()}</div>
	{/if}
</li>
