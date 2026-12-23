<script lang="ts">
	import { getStats } from "../stats.svelte.ts";
	import Dropdown from "./Dropdown.svelte";

	interface Props {
		label: string;
		players: string[];
		value: string;
		/** An option for nobody, whose value is ''. */
		none?: string;
		onpick: (player: string) => void;
	}
	let { label, players, value, none, onpick }: Props = $props();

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
/>
