<script lang="ts">
	import type { ClassValue } from "svelte/elements";
	import type { Game } from "./boot.ts";

	interface Props {
		/** A game's icon, or a character that stands in for one. */
		game?: Game;
		mark?: string;
		size?: "small" | "strip" | "medium" | "card" | "large";
		class?: ClassValue;
	}
	let { game, mark, size = "card", class: cls }: Props = $props();

	const SIZES = {
		small: "size-7 rounded-[7px] text-[0.9rem]",
		strip: "size-[34px] rounded-lg text-[1.1rem]",
		medium: "size-10 rounded-[10px] text-[1.1rem]",
		card: "size-13 rounded-xl text-[1.4rem]",
		large: "size-18 rounded-xl text-[1.4rem] max-sm:size-14",
	};
</script>

{#if game?.icon}
	<img
		class={["flex-none bg-surface-2 object-cover", SIZES[size], cls]}
		src={game.icon}
		alt=""
	/>
{:else}
	<span
		class={[
			"grid flex-none place-items-center bg-accent-soft font-bold text-accent",
			SIZES[size],
			cls,
		]}
		aria-hidden="true"
	>
		{mark ?? game?.title.charAt(0)}
	</span>
{/if}
