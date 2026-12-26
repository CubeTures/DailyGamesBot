<!--
@component
Names the mode an item of a stack is for, even when it's the only one, so a
lone mode isn't mistaken for the game. The others are just a badge each, a
green check once played. ModeStack hears the clicks and keys.
-->
<script lang="ts">
	import Check from "@lucide/svelte/icons/check";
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
	class="relative z-1 inline-flex max-w-full items-center gap-0.5 rounded-full bg-tint-pill p-0.5"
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
			class={[
				// Easier to hit than it looks.
				"relative after:absolute after:-inset-x-px after:-inset-y-1",
				"inline-flex min-w-0 items-center gap-[5px] rounded-full py-0.5 pl-[3px] text-[0.78rem] leading-[1.4] font-medium whitespace-nowrap transition duration-150",
				current ? "bg-hover pr-[9px]" : "pr-[3px]",
				current ? "text-ink" : done ? "text-done" : "text-muted",
				// With one mode showing, the pill just names it.
				modes.length > 1
					? "hover:text-ink active:scale-92"
					: "cursor-default!",
				modes.length > 1 &&
					(current ? "hover:bg-ink/12" : "hover:bg-hover"),
			]}
			data-mode={mode}
			role="tab"
			aria-selected={current}
			tabindex={current && front ? 0 : -1}
			title={label}
			aria-label={label}
		>
			<!-- A light ring, so an unplayed mode's badge shows on the chip. -->
			<span
				class={[
					"grid size-[15px] flex-none place-items-center rounded-full border-2",
					done
						? "border-done bg-done text-on-done"
						: current
							? "border-mode-ring"
							: "border-line-strong",
				]}
			>
				{#if done}<Check class="size-[9px] stroke-4" />{/if}
			</span>
			{#if current}<span class="truncate">{name}</span>{/if}
		</button>
	{/each}
</div>
