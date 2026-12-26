<!-- @component A player's rivals, and their record against the one picked, game by game. -->
<script lang="ts">
	import { lift, link } from "#lib/shared/control.ts";
	import Empty from "#lib/shared/Empty.svelte";
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import { COLORS } from "../chart.ts";
	import Legend from "../parts/Legend.svelte";
	import MeetingDots from "../parts/MeetingDots.svelte";
	import Name from "../parts/Name.svelte";
	import Panel from "../parts/Panel.svelte";
	import PlayerDropdown from "../parts/PlayerDropdown.svelte";
	import RecordBar from "../parts/RecordBar.svelte";
	import type { Duel } from "../replies.ts";
	import { GAMES, getStats, titleOf } from "../stats.svelte.ts";
	import { plural, wonLost } from "../text.ts";

	let { player, duels }: { player: string; duels: Duel[] } = $props();

	const RECORD = "text-right whitespace-nowrap tabular-nums";

	const stats = getStats();
	const chosen = $derived(
		duels.find((d) => d.player === stats.look.rival) ??
			duels.find((d) => stats.isMe(d.player)) ??
			duels[0]
	);
	const rivals = $derived(duels.filter((d, i) => i < 10 || d === chosen));
	const mine = $derived(stats.isMe(player));

	function pick(rival: string): void {
		stats.look = { ...stats.look, rival };
	}
</script>

{#snippet rivalPicker()}
	<PlayerDropdown
		label="Rival"
		players={duels.map((d) => d.player)}
		value={chosen!.player}
		onpick={pick}
	/>
{/snippet}

{#if !chosen}
	<Panel
		title="Head to head"
		wide
	>
		<Empty inside>
			Nobody has met {stats.nameInSentence(player)} five times yet.
		</Empty>
	</Panel>
{:else}
	<Panel
		title="Head to head"
		info="The dots are the last five meetings. Pick a rival to compare game by game."
		tools={duels.length > 11 ? rivalPicker : undefined}
	>
		<div class="-m-2.5 mb-0">
			{#each rivals as duel (duel.player)}
				{const who = $derived(stats.whoIs(duel.player))}
				{const picked = $derived(duel === chosen)}
				<!-- On a phone the bar gets a line of its own. -->
				<button
					type="button"
					class={[
						lift,
						"grid min-h-9.5 w-full items-center gap-2.5 rounded-row px-2.5 py-1 text-left text-md max-sm:grid-cols-[minmax(0,1fr)_auto_auto] max-sm:gap-y-1.5 max-sm:py-[9px]",
						duels[0]!.met >= 1000
							? "grid-cols-[minmax(0,7.5em)_52px_minmax(30px,1fr)_6.6em]"
							: "grid-cols-[minmax(0,8em)_52px_minmax(40px,1fr)_4.6em]",
						who
							? "bg-who-soft font-semibold text-who aria-pressed:shadow-[inset_0_0_0_2px_var(--who)]"
							: picked
								? "bg-accent-soft"
								: "",
					]}
					data-who={who}
					aria-pressed={picked}
					onclick={() => pick(duel.player)}
				>
					<span class="truncate">{stats.nameOf(duel.player)}</span>
					<MeetingDots meetings={duel.last} />
					<RecordBar
						class="max-sm:[grid-area:2/1/3/4]"
						record={duel}
					/>
					<b class={RECORD}>{wonLost(duel)}</b>
				</button>
			{/each}
		</div>
		<Legend
			items={[
				{ color: COLORS.won, label: "Won" },
				{ color: COLORS.tied, label: "Tied" },
				{ color: COLORS.lost, label: "Lost" },
			]}
		/>
	</Panel>

	{const lead = $derived(chosen.won - chosen.lost)}
	{const verb = $derived(
		lead > 0 ? " lead " : lead < 0 ? " trail " : "’re level at "
	)}
	{const ties = $derived(
		chosen.drawn ? " with " + plural(chosen.drawn, "tie") : ""
	)}
	{const games = $derived(stats.shorten("duel", chosen.games, 10))}
	{#snippet title()}{#if mine}You{:else}<Name {player} />{/if} and {#if stats.isMe(chosen.player)}you{:else}<Name
				player={chosen.player}
			/>{/if}{/snippet}
	{#snippet theirPage()}
		<a
			class={[link, "text-base whitespace-nowrap"]}
			href="#player-{chosen.player}"
		>
			See {stats.isMe(chosen.player) ? "your" : "their"} page
		</a>
	{/snippet}
	<Panel
		{title}
		tools={theirPage}
		more={{
			list: "duel",
			total: chosen.games.length,
			shown: games.length,
			what: "game",
		}}
	>
		<p class="mb-3 text-lg font-semibold">
			{mine ? "You" : "They"}{verb}{wonLost(chosen)}{ties}.
		</p>
		<div>
			{#each games as record (record.game)}
				<div
					class="grid grid-cols-[28px_minmax(0,9.6em)_minmax(40px,1fr)_4.6em] items-center gap-3 py-1 text-md max-sm:grid-cols-[28px_minmax(0,1fr)_auto] max-sm:gap-y-1 max-sm:py-[7px]"
				>
					<GameIcon
						class="max-sm:row-span-2"
						game={GAMES[record.game]!}
						size="small"
					/>
					<span class="truncate">{titleOf(record.game)}</span>
					<RecordBar
						class="max-sm:[grid-area:2/2/3/4]"
						{record}
					/>
					<b class={RECORD}>{wonLost(record)}</b>
				</div>
			{/each}
		</div>
	</Panel>
{/if}
