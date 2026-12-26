<!--
@component
A game's page (src/stats/game.py). Its charts follow the `subject`: the viewer,
or whoever leads until they've played it.
-->
<script lang="ts">
	import Empty from "#lib/shared/Empty.svelte";
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import PlayButton from "#lib/shared/PlayButton.svelte";
	import { scoreCell, timeCell } from "#lib/shared/ranks.ts";
	import FormBars from "../parts/FormBars.svelte";
	import Halves from "../parts/Halves.svelte";
	import Name from "../parts/Name.svelte";
	import PageHead from "#lib/shared/PageHead.svelte";
	import Panel from "../parts/Panel.svelte";
	import Standings from "../parts/Standings.svelte";
	import Tiles from "../parts/Tiles.svelte";
	import type { GameReply, GameRow } from "../replies.ts";
	import { GAMES, getStats, titleOf } from "../stats.svelte.ts";
	import { count, duration, ordinal, percent } from "../text.ts";
	import GameStrip from "./GameStrip.svelte";
	import Inside from "./Inside.svelte";
	import Recent from "./Recent.svelte";
	import Records from "./Records.svelte";
	import Spread from "./Spread.svelte";
	import Trend from "./Trend.svelte";

	let { reply }: { reply: GameReply } = $props();

	const TODAY_NOTE = "text-base text-muted";

	const stats = getStats();
	const name = $derived(reply.game);
	const game = $derived(GAMES[name]!);
	const page = $derived(reply.empty ? null : reply);
	const ranked = $derived(page?.standings.rows.filter((r) => r.rank) ?? []);
	const myRow = $derived(
		page?.standings.rows.find((r) => stats.isMe(r.player))
	);
</script>

{#snippet title()}{game.fullTitle}{/snippet}
{#snippet icon()}<GameIcon
		{game}
		size="large"
	/>{/snippet}

<!-- The viewer's result today, or a link to go and get one. -->
{#snippet todayBox()}
	{const { today, streak } = $derived(page!.mine)}
	<p class="grid justify-items-end max-sm:justify-items-start">
		{#if today}
			<small class={TODAY_NOTE}>Today</small>
			<b class="text-2xl leading-[1.15]">
				{stats.resultScore(today)}
			</b>
			<small class={TODAY_NOTE}>
				{today.field > 1
					? `${ordinal(today.place)} of ${today.field} so far`
					: "first to play"}
			</small>
		{:else}
			<PlayButton
				{game}
				class="mb-1"
			/>
			<small class={TODAY_NOTE}>
				{streak > 1
					? `to keep your ${streak}-day streak`
					: "not played today"}
			</small>
		{/if}
	</p>
{/snippet}

{#snippet cells(row: GameRow)}
	<FormBars
		class="max-sm:hidden"
		results={row.form}
	/>
	<span class={[scoreCell, "min-w-[2.8em] text-right"]}>
		{percent(row.value)}
	</span>
	<span class={[timeCell, "min-w-[4.4em]"]}>
		{stats.formatScore(name, row.usual)} usual
	</span>
{/snippet}

<GameStrip current={name} />
<PageHead
	{title}
	tagline={game.description}
	before={icon}
	controls={page ? todayBox : undefined}
/>
{#if !page}
	<Panel game={name}>
		<Empty inside>Nobody picked has played {titleOf(name)} yet.</Empty>
	</Panel>
{:else}
	{const { mine, others, subject } = $derived(page)}
	<Panel game={name}>
		{#if mine.played}
			<Tiles
				items={[
					[
						"Your usual",
						stats.formatScore(name, mine.usual),
						"everyone else: " +
							stats.formatScore(name, others.usual),
					],
					[
						"Your best",
						mine.best ? stats.resultScore(mine.best) : "–",
						mine.best && stats.formatDay(mine.best.day),
					],
					[
						"Rivals beaten",
						percent(myRow?.value ?? null),
						myRow?.rank
							? `${ordinal(myRow.rank)} of ${ranked.length} ranked`
							: "not enough puzzles yet",
					],
					[
						"Usual time",
						duration(mine.time),
						"everyone else: " + duration(others.time),
					],
					["Streak", mine.streak, "longest " + mine.longest],
					[
						"Played",
						count(mine.played),
						`of ${count(page.total)} in the group`,
					],
				]}
			/>
		{:else}
			<p>
				You haven't played {titleOf(name)} yet. Here's how the group does;
				the charts follow <Name player={subject} />{ranked.some(
					(r) => r.player === subject
				)
					? ", who tops the standings"
					: ""}.
			</p>
		{/if}
	</Panel>
	<Halves>
		<Standings
			table={page.standings}
			{cells}
			columns="grid-cols-[1.8rem_minmax(0,1fr)_auto_auto_auto] max-sm:grid-cols-[1.8rem_minmax(0,1fr)_auto_auto]"
			game={name}
			info={"Ranked by rivals beaten: how often each player beats someone on the same puzzle." +
				(stats.phone ? "" : " The bars are their last seven results.")}
		/>
		<Spread
			game={name}
			spread={page.spread}
			played={mine.played > 0}
		/>
	</Halves>
	<Recent
		game={name}
		puzzles={page.recent}
		{subject}
	/>
	<Halves>
		{#if page.inside}<Inside
				game={name}
				inside={page.inside}
				{subject}
			/>{/if}
		<Trend reply={page} />
	</Halves>
	<Records
		game={name}
		records={page.records}
		toughest={page.toughest}
	/>
{/if}
