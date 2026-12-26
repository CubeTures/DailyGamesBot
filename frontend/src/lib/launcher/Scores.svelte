<script lang="ts">
	import Empty from "#lib/shared/Empty.svelte";
	import Board from "./Board.svelte";
	import { getLauncher } from "./launcher.svelte.ts";
	import ModeStack, { type StackItem } from "./ModeStack.svelte";
	import ScoreNav from "./ScoreNav.svelte";

	const launcher = getLauncher();
</script>

<section class="mt-12">
	<div class="mb-4 flex items-baseline gap-3 max-sm:flex-wrap">
		{#key launcher.title && launcher.moves}
			<h2
				class={[
					"text-[1.15rem] font-bold tracking-[-0.01em]",
					launcher.moves && "animate-fade-in",
				]}
			>
				{launcher.title}
			</h2>
		{/key}
		<span class="flex-1"></span>
		<ScoreNav />
	</div>
	<div
		class="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] items-start gap-4"
		style:--dx="{launcher.slide * 16}px"
	>
		{#if launcher.boards === null}
			<Empty loading>Loading…</Empty>
		{:else if typeof launcher.boards === "string"}
			<Empty>{launcher.boards}</Empty>
		{:else}
			<!-- Another day's come in anew. -->
			{#key launcher.moves}
				{#each launcher.boards as { name, isStack, boards } (name)}
					{#if isStack}
						{const modes = $derived(
							boards.map((board) => board.game.name)
						)}
						{const find = $derived((game: string) =>
							boards.find((board) => board.game.name === game)!
						)}
						{#snippet item(game: string, stackItem: StackItem)}
							<Board
								board={find(game)}
								{modes}
								isDone={(mode) => find(mode).hasMine}
								{stackItem}
							/>
						{/snippet}
						<ModeStack
							group={name}
							games={modes}
							{modes}
							{item}
						/>
					{:else}
						<Board board={boards[0]!} />
					{/if}
				{/each}
			{/key}
		{/if}
	</div>
</section>
