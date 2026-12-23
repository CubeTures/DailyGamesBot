<!-- @component A player's rivals, and their record against the one picked, game by game. -->
<script lang="ts">
	import GameIcon from "#lib/shared/GameIcon.svelte";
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
		cls="wide"
	>
		<p>Nobody has met {stats.nameInSentence(player)} five times yet.</p>
	</Panel>
{:else}
	<Panel
		title="Head to head"
		info="The dots are the last five meetings. Pick a rival to compare game by game."
		tools={duels.length > 11 ? rivalPicker : undefined}
	>
		<div class={["records", { thousands: duels[0]!.met >= 1000 }]}>
			{#each rivals as duel (duel.player)}
				<button
					type="button"
					class={stats.whoClass(duel.player)}
					aria-pressed={duel === chosen}
					onclick={() => pick(duel.player)}
				>
					<span class="name">{stats.nameOf(duel.player)}</span>
					<MeetingDots meetings={duel.last} />
					<RecordBar record={duel} />
					<b>{wonLost(duel)}</b>
				</button>
			{/each}
		</div>
		<Legend
			items={[
				{ cls: "won", label: "Won" },
				{ cls: "tied", label: "Tied" },
				{ cls: "lost", label: "Lost" },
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
	{#snippet link()}
		<a
			class="more"
			href="#player-{chosen.player}"
		>
			See {stats.isMe(chosen.player) ? "your" : "their"} page
		</a>
	{/snippet}
	<Panel
		{title}
		tools={link}
		more={{
			list: "duel",
			total: chosen.games.length,
			shown: games.length,
			what: "game",
		}}
	>
		<p class="lede">
			{mine ? "You" : "They"}{verb}{wonLost(chosen)}{ties}.
		</p>
		<div class="records by-game">
			{#each games as record (record.game)}
				<div>
					<GameIcon
						game={GAMES[record.game]!}
						size="small"
					/>
					<span class="name">{titleOf(record.game)}</span>
					<RecordBar {record} />
					<b>{wonLost(record)}</b>
				</div>
			{/each}
		</div>
	</Panel>
{/if}
