<!-- @component A player's page (src/stats/player.py). -->
<script lang="ts">
	import Name from "../parts/Name.svelte";
	import PageHead from "../parts/PageHead.svelte";
	import Panel from "../parts/Panel.svelte";
	import PlayerDropdown from "../parts/PlayerDropdown.svelte";
	import RecordBar from "../parts/RecordBar.svelte";
	import Tiles from "../parts/Tiles.svelte";
	import type { OwnResult, PlayerPage } from "../replies.ts";
	import { getStats, titleOf } from "../stats.svelte.ts";
	import { count, ordinal, percent, plural, wonLost } from "../text.ts";
	import Achievements from "./Achievements.svelte";
	import Calendar from "./Calendar.svelte";
	import DayPanel from "./DayPanel.svelte";
	import GamesTable from "./GamesTable.svelte";
	import HeadToHead from "./HeadToHead.svelte";
	import Hours from "./Hours.svelte";

	let { reply }: { reply: PlayerPage } = $props();

	const stats = getStats();
	const id = $derived(reply.player);
	const byDay = $derived(Map.groupBy(reply.results, (r: OwnResult) => r.day));
	// The latest, until one is picked.
	const day = $derived(
		stats.look.day !== null && byDay.has(stats.look.day)
			? stats.look.day
			: Math.max(...byDay.keys())
	);
	const tagline = $derived(
		(reply.since
			? "Playing since " + stats.formatDay(reply.since)
			: "Here from the start") +
			`, mostly ${reply.favourites.map(titleOf).join(" and ")}`
	);
	const recordsHeld = $derived(
		reply.achievements.reduce((n, a) => n + a.records.length, 0)
	);
</script>

{#snippet title()}<Name player={id} />{/snippet}

{#snippet details()}
	{#if reply.against && reply.against.won + reply.against.lost > 0}
		<p class="against">
			<span>You against <Name player={id} /></span><RecordBar
				record={reply.against}
			/><b>{wonLost(reply.against)}</b>
		</p>
	{/if}
{/snippet}

{#snippet controls()}
	<PlayerDropdown
		label="Player"
		players={reply.menu}
		value={id}
		onpick={(player) => (location.hash = "player-" + player)}
	/>
{/snippet}

<PageHead
	{title}
	{tagline}
	{details}
	{controls}
/>
<Panel>
	<Tiles
		items={[
			[
				"Rivals beaten",
				percent(reply.share),
				reply.rank
					? `${ordinal(reply.rank)} of ${reply.rated} ranked`
					: "not enough puzzles yet",
			],
			[
				"Puzzles finished",
				count(reply.finished),
				"on " + plural(byDay.size, "day"),
			],
			[
				"First places",
				count(reply.firsts),
				`of ${count(reply.company)} with company`,
			],
			[
				"Longest streak",
				plural(reply.longest.days, "day"),
				titleOf(reply.longest.game),
			],
			[
				"Achievements",
				recordsHeld,
				`of ${reply.record_count} group records`,
			],
		]}
	/>
</Panel>
<div class="halves">
	<Calendar
		{byDay}
		{day}
		last={reply.last}
	/>
	<DayPanel
		player={id}
		{day}
		results={byDay.get(day)!}
	/>
</div>
<GamesTable games={reply.games} />
<div class="halves">
	<HeadToHead
		player={id}
		duels={reply.duels}
	/>
</div>
{#if reply.hours}
	<div class="halves">
		<Achievements
			player={id}
			achievements={reply.achievements}
		/>
		<Hours hours={reply.hours} />
	</div>
{:else}
	<Achievements
		player={id}
		achievements={reply.achievements}
	/>
{/if}
