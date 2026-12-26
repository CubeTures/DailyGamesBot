<script lang="ts">
	import { onMount } from "svelte";
	import Games from "#lib/launcher/Games.svelte";
	import { Launcher, setLauncher } from "#lib/launcher/launcher.svelte.ts";
	import ResultDialog from "#lib/launcher/ResultDialog.svelte";
	import Scores from "#lib/launcher/Scores.svelte";
	import Button from "#lib/shared/Button.svelte";

	const launcher = setLauncher(new Launcher());

	onMount(() => {
		launcher.start();
		return launcher.keepFresh();
	});
</script>

<svelte:head><title>Daily Games</title></svelte:head>
<svelte:window onhashchange={() => launcher.readAddress()} />

<!-- Clip, not hide, so main isn't a scroll container: a done card's stamp starts
     at twice its size and mustn't widen the page. -->
<main
	class="mx-auto max-w-[1040px] overflow-x-clip px-6 pt-12 pb-16 max-sm:px-4 max-sm:pt-7 max-sm:pb-12"
>
	<header class="mb-9 flex items-start justify-between gap-5">
		<div>
			<h1
				class="text-[clamp(1.75rem,4vw,2.25rem)] font-bold tracking-[-0.02em]"
			>
				Daily Games
			</h1>
			<p class="mt-1.5 text-muted">
				Play today's puzzles. We'll tell the group how you did.
			</p>
		</div>
		<!-- A page load, so the server checks the token. -->
		<Button
			href="/stats"
			data-sveltekit-reload
		>
			Stats ›
		</Button>
	</header>

	<Games />
	<Scores />

	<footer
		class="mt-14 border-t border-line pt-5 text-center text-[0.85rem] text-muted"
	>
		Want to add more games? Make a pull request at
		<a
			class="py-1 font-semibold wrap-anywhere text-accent hover:underline"
			href="https://github.com/CubeTures/DailyGamesBot"
			target="_blank"
			rel="noopener"
		>
			github.com/CubeTures/DailyGamesBot
		</a>
	</footer>
</main>
<ResultDialog />
