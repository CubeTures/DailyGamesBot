<script lang="ts">
	import ChevronLeft from "@lucide/svelte/icons/chevron-left";
	import { onMount } from "svelte";
	import Season from "#lib/seasons/Season.svelte";
	import { SeasonState, setSeason } from "#lib/seasons/season.svelte.ts";
	import Button from "#lib/shared/Button.svelte";
	import { isoDate } from "#lib/shared/game-day.ts";
	import Page from "#lib/shared/Page.svelte";
	import Empty from "#lib/shared/Empty.svelte";
	import GamePage from "#lib/stats/game/GamePage.svelte";
	import GroupPage from "#lib/stats/group/GroupPage.svelte";
	import Name from "#lib/stats/parts/Name.svelte";
	import PageHead from "#lib/shared/PageHead.svelte";
	import Panel from "#lib/stats/parts/Panel.svelte";
	import Tooltip from "#lib/stats/parts/Tooltip.svelte";
	import Picker from "#lib/stats/Picker.svelte";
	import PlayerPage from "#lib/stats/player/PlayerPage.svelte";
	import { setStats, Stats } from "#lib/stats/stats.svelte.ts";

	const stats = setStats(new Stats());
	const today = isoDate(new Date());
	setSeason(new SeasonState(() => today));

	onMount(() => {
		stats.start();
	});
</script>

<svelte:head><title>{stats.title}</title></svelte:head>
<svelte:window onhashchange={() => stats.follow()} />

<Season>
	<Page>
		<!-- A page load, so the server checks the token. -->
		<Button
			href="/"
			class="mb-2"
			data-sveltekit-reload
		>
			<ChevronLeft />
			Daily Games
		</Button>
		<div
			class="mb-6 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-b border-line max-sm:pb-3"
		>
			<nav
				class="flex gap-6"
				aria-label="Pages"
			>
				{#each stats.nav as { page, href, label, current } (page)}<a
						class="relative -mb-px border-b-2 border-transparent py-3 font-semibold text-muted transition-colors duration-150 after:absolute after:-inset-x-3 after:inset-y-0 hover:text-ink aria-[current]:border-accent aria-[current]:text-accent"
						{href}
						aria-current={current ? "page" : undefined}
					>
						{label}
					</a>{/each}
			</nav>
			<Picker />
		</div>
		<div>
			{#if stats.error}
				<Empty>{stats.error}</Empty>
			{:else if !stats.shown}
				<Empty loading>Loading…</Empty>
			{:else}
				{const { reply, asked } = $derived(stats.shown)}
				{#if reply.page === "group"}
					<GroupPage
						{reply}
						{asked}
					/>
				{:else if reply.page === "game"}
					<GamePage {reply} />
				{:else if reply.empty}
					<PageHead>
						{#snippet title()}<Name
								player={reply.player}
							/>{/snippet}
					</PageHead>
					<Panel>
						<Empty inside>
							{stats.isMe(reply.player)
								? "You haven't"
								: stats.nameOf(reply.player) + " hasn't"} finished
							a puzzle yet.
						</Empty>
					</Panel>
				{:else}
					<PlayerPage {reply} />
				{/if}
			{/if}
		</div>
	</Page>
</Season>
<Tooltip />
