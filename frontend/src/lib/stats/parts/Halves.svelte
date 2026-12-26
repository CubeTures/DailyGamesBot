<!-- @component Two panels side by side, where there's room. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	let { children }: { children: Snippet } = $props();
</script>

<div
	class="mt-4 grid grid-cols-2 gap-4 max-md:grid-cols-1"
	data-halves
>
	{@render children()}
</div>
