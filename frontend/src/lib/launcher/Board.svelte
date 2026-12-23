<script lang="ts">
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import BoardRow from "./BoardRow.svelte";
	import { getLauncher, type BoardData } from "./launcher.svelte.ts";
	import ModePill from "./ModePill.svelte";
	import type { StackItem } from "./ModeStack.svelte";
	import { playerCount } from "./results.ts";

	interface Props {
		board: BoardData;
		/** Its stack's modes, if it's in one, and which the viewer has played. */
		modes?: string[];
		isDone?: (game: string) => boolean;
		stackItem?: StackItem;
	}
	let { board, modes, isDone, stackItem }: Props = $props();

	const launcher = getLauncher();
	const { game, ranked, rows, hiddenNew, hiddenPrimary } = $derived(board);
	const truncated = $derived(rows.length < ranked.length);
	const front = $derived(!stackItem || stackItem["data-depth"] === "0");
	const tabindex = $derived(front ? undefined : -1);

	const showEveryone = () => launcher.showEveryone(game, ranked);
</script>

<div
	{...stackItem}
	class={["board", stackItem?.class, { entering: board.entering }]}
	data-game={game.name}
	style:--i={board.index}
>
	<div class="board-head">
		<GameIcon
			{game}
			size="small"
		/>
		<h3>{game.title}</h3>
		{#if modes && isDone}
			<ModePill
				{game}
				{modes}
				{isDone}
				{front}
			/>
		{/if}
		<!-- In a stack of modes, the pill stands in for the count. -->
		{#if truncated}
			<!-- A new result below the cut can't flash its row, so this does. -->
			<button
				type="button"
				class={["count", { fresh: hiddenNew }]}
				title="Show everyone's scores"
				{tabindex}
				onclick={showEveryone}
			>
				{playerCount(ranked.length)}
			</button>
		{:else}
			<span class="count">{playerCount(ranked.length)}</span>
		{/if}
	</div>
	<ol class="ranks">
		{#each rows as { result, rank, isNew } (result.discord_id)}
			<BoardRow
				{result}
				{rank}
				{isNew}
				{tabindex}
				onopen={() => launcher.showAnnouncement(result)}
			/>
		{/each}
	</ol>
	{#if truncated}
		<div class="see-all-bar">
			<!-- Tinted if some of the primary server's players are below the cut. -->
			<button
				type="button"
				class={[
					"see-all",
					{ "has-primary": hiddenPrimary, fresh: hiddenNew },
				]}
				title={hiddenPrimary
					? `${hiddenPrimary} more from ${launcher.primaryName || "your primary server"}`
					: undefined}
				{tabindex}
				onclick={showEveryone}
			>
				See all {ranked.length}
			</button>
		</div>
	{/if}
</div>
