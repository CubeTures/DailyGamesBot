<!-- @component A link that opens a game, where it's what to do next. -->
<script lang="ts">
	import ArrowRight from "@lucide/svelte/icons/arrow-right";
	import { gameLink } from "./api.ts";
	import type { Game } from "./boot.ts";

	interface Props {
		game: Game;
		onclick?: () => void;
		class?: string;
	}
	let { game, onclick, class: cls }: Props = $props();
</script>

<!-- A real link, so opening the game is never blocked as a popup. -->
<a
	class={[
		"inline-flex items-center gap-1 rounded-lg bg-accent px-4 py-2 text-base font-semibold text-surface transition duration-150 hover:brightness-110 active:scale-97",
		cls,
	]}
	href={gameLink(game.url)}
	target="_blank"
	rel="noopener"
	{onclick}
>
	Play
	<ArrowRight class="size-4" />
</a>
