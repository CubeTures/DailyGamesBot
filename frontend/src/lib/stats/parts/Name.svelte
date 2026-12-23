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

	const stats = getStats();
	const who = $derived(stats.whoClass(player));
	const name = $derived(
		inSentence ? stats.nameInSentence(player) : stats.nameOf(player)
	);
</script>

{#if link}<a
		class={["player-link", who]}
		href="#player-{player}"
	>
		{name}
	</a>{:else}<span class={["name", who]}>{name}</span>{/if}
