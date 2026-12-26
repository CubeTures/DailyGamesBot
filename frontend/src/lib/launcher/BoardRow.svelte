<script lang="ts">
	import { formatTime, medalOrRank, playerName } from "#lib/shared/format.ts";
	import RankRow from "#lib/shared/RankRow.svelte";
	import {
		nameCell,
		rankCell,
		scoreCell,
		timeCell,
	} from "#lib/shared/ranks.ts";
	import { getLauncher } from "./launcher.svelte.ts";
	import { formatScore, hasScore, isLost, type Result } from "./results.ts";

	interface Props {
		result: Result;
		/** From 0. */
		rank: number;
		isNew?: boolean;
		/** Whether its board is coming in; see --animate-row-in. */
		entering?: boolean;
		/** Shows its announcement. */
		onopen: () => void;
		tabindex?: number;
	}
	let {
		result,
		rank,
		isNew = false,
		entering = false,
		onopen,
		tabindex,
	}: Props = $props();

	// Leans towards the pointer on a row that opens something.
	const LEAN = "transition-transform duration-200 ease-spring";
	const medalCell = `${LEAN} text-lg leading-none group-hover/row:scale-115 group-hover/row:-rotate-12`;

	const launcher = getLauncher();
	const lost = $derived(isLost(result));
	const scored = $derived(hasScore(result) && !lost);
	const isMe = $derived(result.discord_id === launcher.viewer);
	const time = $derived(result.data.time_secs);
</script>

{#snippet cells()}
	{#if lost}
		<span
			class={[rankCell, medalCell]}
			title="Lost"
		>
			💀
		</span>
	{:else}
		<span class={[rankCell, rank < 3 && scored && medalCell]}>
			{scored ? medalOrRank(rank + 1) : rank + 1}
		</span>
	{/if}
	<span class={[nameCell, LEAN, "group-hover/row:translate-x-[3px]"]}>
		{playerName(result.discord_id, result.name)}
	</span>
	<span class={scored ? scoreCell : "font-medium text-muted tabular-nums"}>
		{formatScore(result)}
	</span>
	<!-- A fixed width keeps scores lined up whether or not a row has a time. -->
	<span class={[timeCell, "min-w-[3.2em]"]}>
		{typeof time === "number" ? formatTime(time) : ""}
	</span>
{/snippet}

<li
	class={[entering && "animate-row-in"]}
	style:--r={Math.min(rank, 10)}
	data-player={result.discord_id}
>
	<RankRow
		columns="grid-cols-[1.8rem_minmax(0,1fr)_auto_auto]"
		who={isMe ? "me" : result.in_primary ? "primary" : undefined}
		title="Show the Discord announcement"
		onclick={result.announcement ? onopen : undefined}
		class={[isNew && "animate-row-fresh"]}
		{tabindex}
	>
		{@render cells()}
	</RankRow>
</li>
