<script lang="ts">
	import { onMount } from "svelte";
	import Empty from "#lib/shared/Empty.svelte";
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

<main
	class="mx-auto max-w-[1040px] overflow-x-clip px-6 pt-6 pb-16 max-sm:px-4 max-sm:pb-12"
>
	<!-- A page load, so the server checks the token. -->
	<a
		class="mb-1 inline-block py-1 text-[0.88rem] font-semibold text-muted hover:text-accent"
		href="/"
		data-sveltekit-reload
	>
		‹ Daily Games
	</a>
	<div
		class="mb-7 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b border-line max-sm:mb-5 max-sm:pb-2.5"
	>
		<nav
			class="flex"
			aria-label="Pages"
		>
			{#each stats.nav as { page, href, label, current } (page)}<a
					class="-mb-px border-b-2 border-transparent px-4 py-3 font-semibold text-muted hover:text-ink aria-[current]:border-accent aria-[current]:text-accent"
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
