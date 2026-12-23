<script lang="ts">
	import { boot } from "#lib/shared/boot.ts";
	import GameCard from "./GameCard.svelte";
	import { gameNamed, getLauncher } from "./launcher.svelte.ts";
	import ModeStack, { type StackItem } from "./ModeStack.svelte";

	const launcher = getLauncher();

	/** A stack has the modes the viewer hasn't hidden, or all of them while editing. */
	function shownModes(stack: string[]): string[] {
		return stack.filter(
			(game) => launcher.editing || launcher.hideLevel(game) === "shown"
		);
	}
</script>

<section>
	<div class="section-head games-head">
		<h2>Games</h2>
		{#if launcher.editing}
			<span class="note">
				Click a game once to hide its card, twice to hide its scores
				too, and again to show it.
			</span>
		{/if}
		{#if launcher.viewer}
			<button
				type="button"
				class="icon-btn"
				id="edit-games"
				aria-pressed={launcher.editing}
				aria-label="Choose which games you see"
				title={launcher.editing
					? "Done choosing games"
					: "Choose which games you see"}
				onclick={() => (launcher.editing = !launcher.editing)}
			>
				<svg
					viewBox="0 0 24 24"
					aria-hidden="true"
				>
					<path d="M12 20h9" /><path
						d="M16.38 3.62a2.12 2.12 0 0 1 3 3L7.37 18.64a2 2 0 0 1-.86.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.86z"
					/>
				</svg>
			</button>
		{/if}
	</div>
	<div
		class={["games", { editing: launcher.editing }]}
		id="games"
	>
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
				<GameCard game={gameNamed(stack[0]!)} />
			{/if}
		{/each}
	</div>
</section>
