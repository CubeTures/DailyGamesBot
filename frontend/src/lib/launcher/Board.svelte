<script lang="ts">
	import BoardHead from "#lib/shared/BoardHead.svelte";
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import SeeAll from "#lib/shared/SeeAll.svelte";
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
	class={[
		"overflow-hidden paper shadow-card",
		stackItem?.class,
		board.entering && "animate-board-in",
	]}
	data-game={game.name}
	style:--i={board.index}
>
	<BoardHead title={game.title}>
		{#snippet before()}
			<GameIcon
				{game}
				size="small"
			/>
		{/snippet}
		{#if modes && isDone}
			<ModePill
				{game}
				{modes}
				{isDone}
				{front}
			/>
		{/if}
		<!-- In a stack of modes, the pill stands in for the count. -->
		{#if !(modes && modes.length > 1) && truncated}
			<!-- A new result below the cut can't flash its row, so this does. -->
			<button
				type="button"
				class={[
					"-mx-1.5 -my-0.5 rounded-md px-1.5 py-0.5 text-[0.8rem] text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-ink",
					hiddenNew && "animate-fresh",
				]}
				title="Show everyone's scores"
				{tabindex}
				onclick={showEveryone}
			>
				{playerCount(ranked.length)}
			</button>
		{:else if !(modes && modes.length > 1)}
			<span class="text-[0.8rem] text-muted">
				{playerCount(ranked.length)}
			</span>
		{/if}
	</BoardHead>
	<ol class="p-1.5">
		{#each rows as { result, rank, isNew } (result.discord_id)}
			<BoardRow
				{result}
				{rank}
				{isNew}
				entering={board.entering}
				{tabindex}
				onopen={() => launcher.showAnnouncement(result)}
			/>
		{/each}
	</ol>
	{#if truncated}
		<SeeAll
			hasPrimary={!!hiddenPrimary}
			fresh={hiddenNew}
			title={hiddenPrimary
				? `${hiddenPrimary} more from ${launcher.primaryName || "your primary server"}`
				: undefined}
			{tabindex}
			onclick={showEveryone}
		>
			See all {ranked.length}
		</SeeAll>
	{/if}
</div>
