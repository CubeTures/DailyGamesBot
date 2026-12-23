<script lang="ts">
	let { text }: { text: string } = $props();
</script>

<button
	type="button"
	class="info"
	aria-label="What is this?"
	data-tip={text}
>
	i
</button>
