<!-- @component Headline numbers. -->
<script lang="ts">
	let {
		items,
	}: {
		items: [
			label: string,
			value: string | number,
			detail?: string | null,
		][];
	} = $props();
</script>

<dl
	class="grid grid-cols-[repeat(auto-fit,minmax(135px,1fr))] gap-4 max-sm:grid-cols-2"
>
	{#each items as [label, value, detail] (label)}
		<div>
			<dt class="text-base text-muted">{label}</dt>
			<dd class="text-2xl leading-tight font-bold">{value}</dd>
			<dd class="text-sm text-muted empty:hidden">{detail}</dd>
		</div>
	{/each}
</dl>
