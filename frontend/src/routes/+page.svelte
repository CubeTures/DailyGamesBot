<script lang="ts">
	import ChevronRight from "@lucide/svelte/icons/chevron-right";
	import { onMount } from "svelte";
	import Games from "#lib/launcher/Games.svelte";
	import { Launcher, setLauncher } from "#lib/launcher/launcher.svelte.ts";
	import ResultDialog from "#lib/launcher/ResultDialog.svelte";
	import Scores from "#lib/launcher/Scores.svelte";
	import Season from "#lib/seasons/Season.svelte";
	import { SeasonState, setSeason } from "#lib/seasons/season.svelte.ts";
	import SeasonSymbol from "#lib/seasons/SeasonSymbol.svelte";
	import Button from "#lib/shared/Button.svelte";
	import { link } from "#lib/shared/control.ts";
	import Page from "#lib/shared/Page.svelte";
	import PageHead from "#lib/shared/PageHead.svelte";
	import TicTacToe from "#lib/week/TicTacToe.svelte";

	const launcher = setLauncher(new Launcher());
	setSeason(new SeasonState(() => launcher.today));

	onMount(() => {
		launcher.start();
		return launcher.keepFresh();
	});
</script>

<svelte:head><title>Daily Games</title></svelte:head>
<svelte:window onhashchange={() => launcher.readAddress()} />

<Season scenery>
	<Page>
		<PageHead big>
			{#snippet title()}Daily Games<TicTacToe />{/snippet}
			{#snippet details()}
				<!-- The margin is for the month's symbol, at its right where the page is
				     narrow. On a phone the symbol is lower, so the widest fit with less. -->
				<p
					class="mt-1.5 text-balance text-muted max-sm:mr-24 sm:max-md:mr-34"
				>
					Play today's puzzles. We'll tell the group how you did.
				</p>
			{/snippet}
			{#snippet controls()}
				<SeasonSymbol />
				<!-- A page load, so the server checks the token. -->
				<Button
					href="/stats"
					data-sveltekit-reload
				>
					Stats
					<ChevronRight />
				</Button>
			{/snippet}
		</PageHead>

		<Games />
		<Scores />

		<footer
			class="mt-14 border-t border-line pt-5 text-center text-base text-muted"
		>
			Want to add more games? Make a pull request at
			<a
				class={[link, "wrap-anywhere"]}
				href="https://github.com/CubeTures/DailyGamesBot"
				target="_blank"
				rel="noopener"
			>
				github.com/CubeTures/DailyGamesBot
			</a>
		</footer>
	</Page>
</Season>
<ResultDialog />
