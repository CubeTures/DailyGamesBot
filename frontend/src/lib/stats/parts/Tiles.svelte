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

<dl class="tiles">
	{#each items as [label, value, detail] (label)}
		<div>
			<dt>{label}</dt>
			<dd>{value}</dd>
			<small>{detail}</small>
		</div>
	{/each}
</dl>
