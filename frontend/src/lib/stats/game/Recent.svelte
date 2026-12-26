<!-- @component Who won each of the latest puzzles, and how the subject did. -->
<script lang="ts">
	import Name from "../parts/Name.svelte";
	import Panel from "../parts/Panel.svelte";
	import type { Puzzle } from "../replies.ts";
	import { getStats } from "../stats.svelte.ts";
	import { isFirst, isWin, ordinal } from "../text.ts";

	let {
		game,
		puzzles,
		subject,
	}: { game: string; puzzles: Puzzle[]; subject: string } = $props();

	const NOTE = "text-[0.85rem] text-muted";
	const PLACE = "min-w-[4.6em] text-right max-sm:min-w-0";

	const stats = getStats();
	const rows = $derived(stats.shorten("recent", puzzles, 7));
	const whose = $derived(
		stats.isMe(subject) ? "your" : stats.nameOf(subject) + "'s"
	);
</script>

<Panel
	title="Recent puzzles"
	{game}
	flush
	info="Who won each puzzle. On the right, {whose} score and place."
	more={{
		list: "recent",
		total: puzzles.length,
		shown: rows.length,
		what: "puzzle",
	}}
>
	<ol class="divide-y divide-line py-1.5">
		{#each rows as { day, players, top, theirs }, i (i)}
			{const first = $derived(!!theirs && isFirst(theirs))}
			<li
				class={[
					"grid min-h-11 grid-cols-[5.2em_minmax(0,1fr)_auto] items-center gap-3 px-4 py-1 max-sm:grid-cols-[3.4em_minmax(0,1fr)_auto] max-sm:gap-2 max-sm:px-3.5 max-sm:py-1.5",
					first && "bg-accent-soft",
				]}
			>
				<span class={NOTE}>{stats.formatDay(day)}</span>
				{#if players === 1}
					<span class="truncate">
						Only <Name
							player={top.player}
							link
						/> played
					</span>
				{:else if !isWin(top)}
					<span class="truncate">Nobody finished it</span>
				{:else}
					<span class="flex items-baseline gap-1.5 overflow-hidden">
						🥇
						<span class="truncate">
							<Name
								player={top.player}
								link
							/>
						</span>
						<b class="ml-1.5 tabular-nums">
							{stats.resultScore(top)}
						</b>
					</span>
				{/if}
				<span
					class={[
						"flex items-baseline justify-end gap-2.5 max-sm:grid max-sm:justify-items-end max-sm:gap-0",
						first && "text-accent",
					]}
				>
					{#if theirs}<b class="tabular-nums">
							{stats.resultScore(theirs)}
						</b><small class={[NOTE, PLACE]}>
							{theirs.field > 1
								? `${ordinal(theirs.place)} of ${theirs.field}`
								: "alone"}
						</small>{:else}<small class={[NOTE, PLACE]}>
							didn't play
						</small>{/if}
				</span>
			</li>
		{/each}
	</ol>
</Panel>
