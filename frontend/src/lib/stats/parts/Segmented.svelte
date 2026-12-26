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
		/** Fills the row on a phone. */
		grow?: boolean;
	}
	let { label, options, value, onpick, grow = false }: Props = $props();
</script>

<div
	class={[
		"inline-flex gap-0.5 rounded-lg bg-line p-[3px]",
		grow && "max-sm:flex-1 max-sm:*:flex-1",
	]}
	role="group"
	aria-label={label}
>
	{#each options as [option, text] (option)}
		<button
			type="button"
			class="h-6.5 rounded-sm px-3 text-base whitespace-nowrap transition-colors duration-150 not-aria-pressed:hover:bg-hover aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:shadow-card max-sm:h-8.5"
			aria-pressed={option === value}
			onclick={() => onpick(option)}
		>
			{text}
		</button>
	{/each}
</div>
