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
		/** Lets a thumb hit a short name's link right of it too: `over` what's
		    there, or in a `pad` of its own where the name can be truncated. */
		reach?: "over" | "pad";
	}
	let { player, link = false, inSentence = false, reach }: Props = $props();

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
			// Easier to hit than the letters are, but further right only if asked
			// to: where the name can be truncated, Firefox would cut it short
			// with a "…" if this stuck out.
			"relative after:absolute after:-inset-y-1 after:-left-2 hover:underline",
			reach === "over" ? "after:-right-2" : "after:right-0",
			reach === "pad" && "pr-1.5",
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
