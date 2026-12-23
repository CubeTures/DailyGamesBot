<script lang="ts">
	import "#lib/styles/stats.css";
	import { onMount } from "svelte";
	import GamePage from "#lib/stats/game/GamePage.svelte";
	import GroupPage from "#lib/stats/group/GroupPage.svelte";
	import Name from "#lib/stats/parts/Name.svelte";
	import PageHead from "#lib/stats/parts/PageHead.svelte";
	import Panel from "#lib/stats/parts/Panel.svelte";
	import Tooltip from "#lib/stats/parts/Tooltip.svelte";
	import Picker from "#lib/stats/Picker.svelte";
	import PlayerPage from "#lib/stats/player/PlayerPage.svelte";
	import { setStats, Stats } from "#lib/stats/stats.svelte.ts";

	const stats = setStats(new Stats());

	onMount(() => {
		stats.start();
	});
</script>

<svelte:head><title>{stats.title}</title></svelte:head>
<svelte:window onhashchange={() => stats.follow()} />

<main>
	<!-- A page load, so only the launcher's styles apply there. -->
	<a
		class="home-link"
		href="/"
		data-sveltekit-reload
	>
		‹ Daily Games
	</a>
	<div class="topbar">
		<nav
			id="nav"
			aria-label="Pages"
		>
			{#each stats.nav as { page, href, label, current } (page)}<a
					{href}
					aria-current={current ? "page" : undefined}
				>
					{label}
				</a>{/each}
		</nav>
		<Picker />
	</div>
	<div
		id="view"
		class={stats.shown && "page-" + stats.shown.reply.page}
	>
		{#if stats.error}
			<p class="empty">{stats.error}</p>
		{:else if !stats.shown}
			<p class="empty loading">Loading…</p>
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
					{#snippet title()}<Name player={reply.player} />{/snippet}
				</PageHead>
				<Panel>
					<p>
						{stats.isMe(reply.player)
							? "You haven't"
							: stats.nameOf(reply.player) + " hasn't"} finished a puzzle
						yet.
					</p>
				</Panel>
			{:else}
				<PlayerPage {reply} />
			{/if}
		{/if}
	</div>
</main>
<Tooltip />
