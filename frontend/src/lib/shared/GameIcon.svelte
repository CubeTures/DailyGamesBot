<script lang="ts">
	import type { Component } from "svelte";
	import type { ClassValue } from "svelte/elements";
	import type { Game } from "./boot.ts";

	interface Props {
		/** A game's icon, or an icon that stands in for one. */
		game?: Game;
		mark?: Component<{ class?: string }>;
		size?: "small" | "strip" | "medium" | "card" | "large";
		class?: ClassValue;
	}
	let { game, mark: Mark, size = "card", class: cls }: Props = $props();

	const SIZES = {
		small: "size-7 rounded-lg text-base",
		strip: "size-[34px] rounded-lg text-lg",
		medium: "size-10 rounded-row text-lg",
		card: "size-13 rounded-xl text-xl",
		large: "size-18 rounded-xl text-xl max-sm:size-14",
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
		{#if Mark}<Mark class="size-5" />{:else}{game?.title.charAt(0)}{/if}
	</span>
{/if}
