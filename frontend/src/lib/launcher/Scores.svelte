<script lang="ts">
	import Board from "./Board.svelte";
	import { getLauncher } from "./launcher.svelte.ts";
	import ModeStack, { type StackItem } from "./ModeStack.svelte";
	import ScoreNav from "./ScoreNav.svelte";

	const launcher = getLauncher();
</script>

<section>
	<div class="section-head scores-head">
		{#key launcher.title && launcher.moves}
			<h2
				id="scores-title"
				class={{ swap: launcher.moves }}
			>
				{launcher.title}
			</h2>
		{/key}
		<span class="note"></span>
		<ScoreNav />
	</div>
	<div
		class="boards"
		id="boards"
		style:--dx="{launcher.slide * 16}px"
	>
		{#if launcher.boards === null}
			<p class="empty loading">Loading…</p>
		{:else if typeof launcher.boards === "string"}
			<p class="empty">{launcher.boards}</p>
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
