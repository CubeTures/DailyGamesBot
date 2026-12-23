<!-- @component Whose scores to show, and of which day. -->
<script lang="ts">
	import { serverName } from "#lib/shared/format.ts";
	import { addDays, parseDay } from "./days.ts";
	import { ALL_SERVERS, getLauncher } from "./launcher.svelte.ts";

	const launcher = getLauncher();

	function pickDay(e: Event & { currentTarget: HTMLInputElement }): void {
		const input = e.currentTarget;
		const day = parseDay(input.value);
		if (!day) return;
		launcher.setViewDay(day);
		// It may have been a day without a puzzle yet.
		input.value = launcher.shownDay;
	}
</script>

<div class="day-nav">
	{#if launcher.servers.length > 1}
		<select
			class="control"
			aria-label="Show scores for server"
			title="Whose scores to show"
			value={launcher.server}
			onchange={(e) => launcher.pickServer(e.currentTarget.value)}
		>
			<option value={ALL_SERVERS}>All Servers</option>
			{#each launcher.servers as server (server.id)}
				<option value={server.id}>{serverName(server)}</option>
			{/each}
		</select>
	{/if}
	<button
		type="button"
		class="control"
		aria-label="Previous day"
		onclick={() => launcher.setViewDay(addDays(launcher.shownDay, -1))}
	>
		‹
	</button>
	<input
		class="control"
		type="date"
		aria-label="Show scores for day"
		value={launcher.shownDay}
		max={launcher.lastDay}
		onchange={pickDay}
	/>
	<button
		type="button"
		class="control"
		aria-label="Next day"
		disabled={launcher.shownDay >= launcher.lastDay}
		onclick={() => launcher.setViewDay(addDays(launcher.shownDay, 1))}
	>
		›
	</button>
	{#if launcher.viewDay}
		<button
			type="button"
			class="control"
			id="day-today"
			onclick={() => launcher.setViewDay(null)}
		>
			{launcher.home === launcher.today ? "Today" : "Tomorrow"}
		</button>
	{/if}
</div>
