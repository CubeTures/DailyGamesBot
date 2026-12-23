<!--
@component
Names the mode an item of a stack is for, even when it's the only one, so a
lone mode isn't mistaken for the game. The others are just a badge each, a
green check once played. ModeStack hears the clicks and keys.
-->
<script lang="ts">
	import type { Game } from "#lib/shared/boot.ts";
	import { gameNamed } from "./launcher.svelte.ts";

	interface Props {
		game: Game;
		modes: string[];
		isDone: (game: string) => boolean;
		/** Whether the item is on top. */
		front: boolean;
	}
	let { game, modes, isDone, front }: Props = $props();
</script>

<div
	class="modes"
	role="tablist"
	aria-label="{game.title} modes"
	hidden={!modes.length}
>
	{#each modes as mode (mode)}
		{const current = $derived(mode === game.name)}
		{const done = $derived(isDone(mode))}
		{const name = $derived(gameNamed(mode).mode ?? "")}
		{const label = $derived(name + (done ? ", played" : ""))}
		<button
			type="button"
			class={["mode", { "is-current": current, "is-done": done }]}
			data-mode={mode}
			role="tab"
			aria-selected={current}
			tabindex={current && front ? 0 : -1}
			title={label}
			aria-label={label}
		>
			<span class="badge">
				<svg
					viewBox="0 0 24 24"
					aria-hidden="true"
				>
					<path d="M5 12.5l4.5 4.5L19 7.5" />
				</svg>
			</span><span class="label">{name}</span>
		</button>
	{/each}
</div>
