<!--
@component
A player's name in their color, as a link to their page if it's a `link`.
-->
<script lang="ts">
	import { getStats } from "../stats.svelte.ts";

	interface Props {
		player: string;
		link?: boolean;
		/** "you" rather than "You". */
		inSentence?: boolean;
	}
	let { player, link = false, inSentence = false }: Props = $props();

	const LOOK = "data-who:font-semibold data-who:text-who";
	const stats = getStats();
	const who = $derived(stats.whoIs(player));
	const name = $derived(
		inSentence ? stats.nameInSentence(player) : stats.nameOf(player)
	);
</script>

{#if link}<a
		class={[
			LOOK,
			// Easier to hit than the letters are, but no further right: Firefox
			// would cut the name short with a "…" where it can be truncated.
			"relative after:absolute after:-inset-y-1 after:right-0 after:-left-2 hover:underline",
		]}
		data-who={who}
		href="#player-{player}"
	>
		{name}
	</a>{:else}<span
		class={LOOK}
		data-who={who}
	>
		{name}
	</span>{/if}
