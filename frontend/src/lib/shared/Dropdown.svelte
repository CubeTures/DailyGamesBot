<script lang="ts">
	import { field } from "./control.ts";

	interface Props {
		label: string;
		title?: string;
		options: [value: string, text: string][];
		value: string;
		onpick: (value: string) => void;
		class?: string;
	}
	let {
		label,
		title,
		options,
		value,
		onpick,
		class: cls = "max-w-[13em]",
	}: Props = $props();
</script>

<select
	class={[field, "text-ellipsis", cls]}
	aria-label={label}
	{title}
	{value}
	onchange={(e) => onpick(e.currentTarget.value)}
>
	{#each options as [option, text] (option)}
		<option value={option}>{text}</option>
	{/each}
</select>
