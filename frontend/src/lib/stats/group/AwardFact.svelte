<script
	lang="ts"
	module
>
	import type { Award } from "../replies.ts";

	type Kind = Award["kind"];

	// By the `kind` the server gives (src/stats/awards.py); what each says is
	// in `line` below. `mark` stands in for a game's icon.
	const AWARDS: Record<Kind, { title: string; mark?: string }> = {
		best: { title: "Best result" },
		improved: { title: "Most improved", mark: "▲" },
		upset: { title: "Biggest upset" },
		photo: { title: "Photo finish" },
		allrounder: { title: "All-rounder", mark: "◎" },
		fullest: { title: "Fullest puzzle" },
	};
</script>

<script lang="ts">
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import Name from "../parts/Name.svelte";
	import { GAMES, getStats, titleOf } from "../stats.svelte.ts";
	import { plural } from "../text.ts";

	let { award }: { award: Award } = $props();

	const stats = getStats();
	const { title, mark } = $derived(AWARDS[award.kind]);
	const day = $derived(award.result?.day ?? award.day);
</script>

{#snippet line()}
	{#if award.kind === "best"}
		{stats.resultScore(award.result)}, better than {award.percent}% of all
		results
	{:else if award.kind === "improved"}
		Results up {award.points} points on {stats.isMe(award.player)
			? "your"
			: "their"} previous four weeks
	{:else if award.kind === "upset"}
		Beat <Name
			player={award.other.player}
			inSentence
		/>
		{stats.resultScore(award.result)} to {stats.resultScore(award.other)}
	{:else if award.kind === "photo"}
		Same score as <Name
			player={award.other}
			inSentence
		/>, {plural(award.seconds, "second")} faster
	{:else if award.kind === "allrounder"}
		Played {award.games} different games
	{:else if award.kind === "fullest"}
		{award.players} of you played; <Name
			player={award.winner}
			inSentence
		/> won
	{/if}
{/snippet}

<div>
	{#if typeof award.game === "string"}
		<a
			href="#game-{award.game}"
			aria-label={titleOf(award.game)}
		>
			<GameIcon
				game={GAMES[award.game]!}
				size="medium"
			/>
		</a>
	{:else}
		<span
			class="icon medium mono"
			aria-hidden="true"
		>
			{mark}
		</span>
	{/if}
	<div>
		<small>
			{title}{day === undefined ? "" : " · " + stats.formatDay(day)}
		</small>
		<b>
			{#if award.player}<Name
					player={award.player}
					link
				/>{:else if award.game}{titleOf(award.game)}{/if}
		</b>
		<span>{@render line()}</span>
	</div>
</div>
