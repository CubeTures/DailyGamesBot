<!-- @component One of a few options. -->
<script
	lang="ts"
	generics="T extends string"
>
	interface Props {
		label: string;
		options: [value: T, text: string][];
		value: T;
		onpick: (value: T) => void;
	}
	let { label, options, value, onpick }: Props = $props();
</script>

<div
	class="segmented"
	role="group"
	aria-label={label}
>
	{#each options as [option, text] (option)}
		<button
			type="button"
			aria-pressed={option === value}
			onclick={() => onpick(option)}
		>
			{text}
		</button>
	{/each}
</div>
