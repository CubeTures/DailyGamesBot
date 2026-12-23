<!--
@component
What happened inside the game, by the `kind` of panel its [stats] config asks
for (src/stats/panel.py): each has its body and its (i).
-->
<script lang="ts">
	import Panel from "../parts/Panel.svelte";
	import type { Inside } from "../replies.ts";
	import { getStats } from "../stats.svelte.ts";
	import { plural } from "../text.ts";
	import Rounds from "./Rounds.svelte";
	import Split from "./Split.svelte";

	let {
		game,
		inside,
		subject,
	}: { game: string; inside: Inside; subject: string } = $props();

	const stats = getStats();
	const info = $derived(
		inside.kind === "rounds" &&
			`Filled is ${stats.nameInSentence(subject)}, open is everyone else. Best against them first.`
	);
</script>

<Panel
	title={inside.title}
	{game}
	{info}
	note={plural(inside.results, "result")}
>
	{#if inside.kind === "split"}
		<Split
			parts={inside.parts}
			mine={inside.mine}
			rest={inside.rest}
			{subject}
		/>
	{:else}
		<Rounds
			rounds={inside.rounds}
			{subject}
		/>
	{/if}
</Panel>
