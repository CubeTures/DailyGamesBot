<!-- @component In place of what there's none of, or isn't yet. One `inside` a panel has no
box of its own. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	let {
		loading = false,
		inside = false,
		children,
	}: { loading?: boolean; inside?: boolean; children: Snippet } = $props();
</script>

<p
	class={[
		"text-center text-muted",
		inside
			? "m-auto py-4"
			: "col-span-full rounded-2xl border border-dashed border-line-strong px-5 py-8",
		loading ? "animate-pulse" : "animate-fade-in",
	]}
>
	{@render children()}
</p>
