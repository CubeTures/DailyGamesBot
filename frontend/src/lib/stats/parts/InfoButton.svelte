<script lang="ts">
	import Info from "@lucide/svelte/icons/info";

	let { text }: { text: string } = $props();
</script>

<button
	type="button"
	class="relative ml-1.5 cursor-help! rounded-full align-[-3px] text-muted after:absolute after:-inset-3 hover:text-accent"
	aria-label="What is this?"
	data-tip={text}
>
	<Info class="size-4" />
</button>
