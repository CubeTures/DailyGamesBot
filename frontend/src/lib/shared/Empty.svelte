<!-- @component In place of what there's none of, or isn't yet. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	let {
		loading = false,
		children,
	}: { loading?: boolean; children: Snippet } = $props();
</script>

<p
	class={[
		"my-[1em] rounded-2xl border border-dashed border-line-strong px-5 py-8 text-center text-muted",
		loading ? "animate-pulse" : "animate-fade-in",
	]}
>
	{@render children()}
</p>
