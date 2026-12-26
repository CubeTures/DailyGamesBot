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
		"inline-flex gap-0.5 rounded-[10px] bg-line p-[3px]",
		grow && "max-sm:flex-1 max-sm:*:flex-1",
	]}
	role="group"
	aria-label={label}
>
	{#each options as [option, text] (option)}
		<button
			type="button"
			class="rounded-lg px-3 py-1 text-[0.85rem] whitespace-nowrap aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:shadow-card max-sm:min-h-[38px] max-sm:text-[0.88rem]"
			aria-pressed={option === value}
			onclick={() => onpick(option)}
		>
			{text}
		</button>
	{/each}
</div>
