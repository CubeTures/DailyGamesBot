<script lang="ts">
	import "#lib/styles/launcher.css";
	import { onMount } from "svelte";
	import Games from "#lib/launcher/Games.svelte";
	import { Launcher, setLauncher } from "#lib/launcher/launcher.svelte.ts";
	import ResultDialog from "#lib/launcher/ResultDialog.svelte";
	import Scores from "#lib/launcher/Scores.svelte";

	const launcher = setLauncher(new Launcher());

	onMount(() => {
		launcher.start();
		return launcher.keepFresh();
	});
</script>

<svelte:head><title>Daily Games</title></svelte:head>
<svelte:window onhashchange={() => launcher.readAddress()} />

<main>
	<header class="page-head">
		<div>
			<h1>Daily Games</h1>
			<p class="tagline">
				Play today's puzzles. We'll tell the group how you did.
			</p>
		</div>
		<!-- A page load, so the server checks the token and only the stats pages'
		     styles apply there. -->
		<a
			class="control"
			href="/stats"
			data-sveltekit-reload
		>
			Stats ›
		</a>
	</header>

	<Games />
	<Scores />

	<footer class="site-foot">
		Want to add more games? Make a pull request at
		<a
			href="https://github.com/CubeTures/DailyGamesBot"
			target="_blank"
			rel="noopener"
		>
			github.com/CubeTures/DailyGamesBot
		</a>
	</footer>
</main>
<ResultDialog />
