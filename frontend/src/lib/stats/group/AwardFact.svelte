<script
	lang="ts"
	module
>
	import Target from "@lucide/svelte/icons/target";
	import TrendingUp from "@lucide/svelte/icons/trending-up";
	import type { Award } from "../replies.ts";

	type Kind = Award["kind"];

	// By the `kind` the server gives (src/stats/awards.py); what each says is
	// in `line` below. `mark` stands in for a game's icon.
	const AWARDS: Record<Kind, { title: string; mark?: typeof Target }> = {
		best: { title: "Best result" },
		improved: { title: "Most improved", mark: TrendingUp },
		upset: { title: "Biggest upset" },
		photo: { title: "Photo finish" },
		allrounder: { title: "All-rounder", mark: Target },
		fullest: { title: "Fullest puzzle" },
	};
</script>

<script lang="ts">
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import Fact from "../parts/Fact.svelte";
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

<div class="flex min-w-0 gap-3 wrap-anywhere">
	{#if typeof award.game === "string"}
		<a
			class="flex-none"
			href="#game-{award.game}"
			aria-label={titleOf(award.game)}
		>
			<GameIcon
				game={GAMES[award.game]!}
				size="medium"
			/>
		</a>
	{:else}
		<GameIcon
			{mark}
			size="medium"
		/>
	{/if}
	<Fact
		label={title + (day === undefined ? "" : " · " + stats.formatDay(day))}
	>
		{#snippet value()}
			{#if award.player}<Name
					player={award.player}
					link
				/>{:else if award.game}{titleOf(award.game)}{/if}
		{/snippet}
		{@render line()}
	</Fact>
</div>
