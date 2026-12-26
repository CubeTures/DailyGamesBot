<script lang="ts">
	import Dropdown from "#lib/shared/Dropdown.svelte";
	import { getStats } from "../stats.svelte.ts";

	interface Props {
		label: string;
		players: string[];
		value: string;
		/** An option for nobody, whose value is ''. */
		none?: string;
		onpick: (player: string) => void;
		class?: string;
	}
	let { label, players, value, none, onpick, class: cls }: Props = $props();

	const stats = getStats();
	const options = $derived([
		...(none ? [["", none] as [string, string]] : []),
		...players
			.toSorted(stats.byName)
			.map((id): [string, string] => [id, stats.nameOf(id)]),
	]);
</script>

<Dropdown
	{label}
	{options}
	{value}
	{onpick}
	class={cls}
/>
