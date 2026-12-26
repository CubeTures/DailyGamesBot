<!-- @component Whose scores to show, and of which day. -->
<script lang="ts">
	import ChevronLeft from "@lucide/svelte/icons/chevron-left";
	import ChevronRight from "@lucide/svelte/icons/chevron-right";
	import Button from "#lib/shared/Button.svelte";
	import { field } from "#lib/shared/control.ts";
	import Dropdown from "#lib/shared/Dropdown.svelte";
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

<div class="flex items-center gap-1.5 max-sm:w-full">
	{#if launcher.servers.length > 1}
		<Dropdown
			class="max-w-[13em] max-sm:max-w-none max-sm:min-w-0 max-sm:flex-1"
			label="Show scores for server"
			title="Whose scores to show"
			options={[
				[ALL_SERVERS, "All Servers"],
				...launcher.servers.map((server): [string, string] => [
					server.id,
					serverName(server),
				]),
			]}
			value={launcher.server ?? ALL_SERVERS}
			onpick={(server) => launcher.pickServer(server)}
		/>
	{/if}
	<Button
		aria-label="Previous day"
		onclick={() => launcher.setViewDay(addDays(launcher.shownDay, -1))}
	>
		<ChevronLeft />
	</Button>
	<input
		class={[field, "cursor-text max-sm:min-w-0! max-sm:flex-1"]}
		type="date"
		aria-label="Show scores for day"
		value={launcher.shownDay}
		max={launcher.lastDay}
		onchange={pickDay}
	/>
	<Button
		aria-label="Next day"
		disabled={launcher.shownDay >= launcher.lastDay}
		onclick={() => launcher.setViewDay(addDays(launcher.shownDay, 1))}
	>
		<ChevronRight />
	</Button>
	{#if launcher.viewDay}
		<Button
			class="animate-fade-in"
			onclick={() => launcher.setViewDay(null)}
		>
			{launcher.home === launcher.today ? "Today" : "Tomorrow"}
		</Button>
	{/if}
</div>
