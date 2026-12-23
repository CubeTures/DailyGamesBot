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

	const stats = getStats();
	const rows = $derived(stats.shorten("recent", puzzles, 7));
	const whose = $derived(
		stats.isMe(subject) ? "your" : stats.nameOf(subject) + "'s"
	);
</script>

<Panel
	title="Recent puzzles"
	{game}
	cls="flush recent"
	info="Who won each puzzle. On the right, {whose} score and place."
	more={{
		list: "recent",
		total: puzzles.length,
		shown: rows.length,
		what: "puzzle",
	}}
>
	<ol class="winners">
		{#each rows as { day, players, top, theirs }, i (i)}
			<li class={{ first: theirs && isFirst(theirs) }}>
				<span class="when">{stats.formatDay(day)}</span>
				{#if players === 1}
					<span>
						Only <Name
							player={top.player}
							link
						/> played
					</span>
				{:else if !isWin(top)}
					<span>Nobody finished it</span>
				{:else}
					<span class="top">
						🥇 <Name
							player={top.player}
							link
						/><b>{stats.resultScore(top)}</b>
					</span>
				{/if}
				<span class="theirs">
					{#if theirs}<b>{stats.resultScore(theirs)}</b><small>
							{theirs.field > 1
								? `${ordinal(theirs.place)} of ${theirs.field}`
								: "alone"}
						</small>{:else}<small>didn't play</small>{/if}
				</span>
			</li>
		{/each}
	</ol>
</Panel>
