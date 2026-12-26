<script lang="ts">
	import ChevronDown from "@lucide/svelte/icons/chevron-down";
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

<span class={["relative inline-flex", cls]}>
	<select
		class={[field, "w-full appearance-none truncate pr-7!"]}
		aria-label={label}
		{title}
		{value}
		onchange={(e) => onpick(e.currentTarget.value)}
	>
		{#each options as [option, text] (option)}
			<option value={option}>{text}</option>
		{/each}
	</select>
	<ChevronDown
		class="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-muted"
	/>
</span>
