<script lang="ts">
	interface Props {
		label: string;
		options: [value: string, text: string][];
		value: string;
		onpick: (value: string) => void;
	}
	let { label, options, value, onpick }: Props = $props();
</script>

<select
	class="control"
	aria-label={label}
	{value}
	onchange={(e) => onpick(e.currentTarget.value)}
>
	{#each options as [option, text] (option)}
		<option value={option}>{text}</option>
	{/each}
</select>
