<script lang="ts">
	import PenLine from "@lucide/svelte/icons/pen-line";
	import { placesOf } from "#lib/seasons/places.ts";
	import SeasonSymbol from "#lib/seasons/SeasonSymbol.svelte";
	import { boot } from "#lib/shared/boot.ts";
	import IconButton from "#lib/shared/IconButton.svelte";
	import GameCard from "./GameCard.svelte";
	import { gameNamed, getLauncher } from "./launcher.svelte.ts";
	import ModeStack, { type StackItem } from "./ModeStack.svelte";

	const launcher = getLauncher();
	// The same while editing, so the month's decorations stay where they are.
	const places = $derived(
		placesOf(boot.stacks, (game) => launcher.hideLevel(game) === "shown")
	);

	/** A stack has the modes the viewer hasn't hidden, or all of them while editing. */
	function shownModes(stack: string[]): string[] {
		return stack.filter(
			(game) => launcher.editing || launcher.hideLevel(game) === "shown"
		);
	}
</script>

<section>
	<div class="mb-4 flex items-center gap-3">
		<h2 class="text-xl font-bold tracking-[-0.01em]">Games</h2>
		{#if launcher.editing}
			<span class="flex-1 animate-fade-in text-sm text-muted">
				Click a game once to hide its card, twice to hide its scores
				too, and again to show it.
			</span>
		{/if}
		<div class="ml-auto flex items-center">
			{#if !launcher.editing}<SeasonSymbol place="games" />{/if}
			{#if launcher.viewer}
				<IconButton
					aria-pressed={launcher.editing}
					aria-label="Choose which games you see"
					title={launcher.editing
						? "Done choosing games"
						: "Choose which games you see"}
					onclick={() => (launcher.editing = !launcher.editing)}
				>
					<PenLine />
				</IconButton>
			{/if}
		</div>
	</div>
	<div class="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
		{#each boot.stacks as stack (stack[0])}
			{#if stack.length > 1}
				{const modes = $derived(shownModes(stack))}
				{#snippet item(game: string, stackItem: StackItem)}
					<GameCard
						game={gameNamed(game)}
						{modes}
						{stackItem}
					/>
				{/snippet}
				<ModeStack
					group={stack[0]!}
					games={stack}
					{modes}
					draggable={!launcher.editing}
					{item}
				/>
			{:else}
				<GameCard
					game={gameNamed(stack[0]!)}
					place={places.get(stack[0]!)}
				/>
			{/if}
		{/each}
	</div>
</section>
