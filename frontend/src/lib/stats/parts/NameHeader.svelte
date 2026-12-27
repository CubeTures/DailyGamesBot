<!-- @component A table row's header: whose row it is, linked to their page. It
stays put where the table scrolls. -->
<script lang="ts">
	import { getStats } from "../stats.svelte.ts";
	import Name from "./Name.svelte";

	let { player }: { player: string } = $props();

	const stats = getStats();
</script>

<th
	class="max-w-[9.5em] truncate rounded-sm px-1.5 py-[3px] text-left font-medium data-who:bg-[color-mix(in_oklab,var(--who)_11%,var(--color-surface))] max-sm:max-w-[7em] sm:max-md:sticky sm:max-md:left-0 sm:max-md:z-1 not-data-who:sm:max-md:bg-tint-surface"
	data-who={stats.whoIs(player)}
>
	<Name
		{player}
		link
		reach="pad"
	/>
</th>
