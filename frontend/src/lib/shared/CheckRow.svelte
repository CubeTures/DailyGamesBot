<!-- @component A checkbox (the first thing in it) and its label, as a row to click. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	let { class: cls, children }: { class?: string; children: Snippet } =
		$props();
</script>

<label
	class={[
		"flex min-h-9 min-w-0 cursor-pointer items-center gap-2.5 rounded-row px-2.5 transition-colors duration-150 hover:bg-hover has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent max-sm:min-h-11 [&_input]:size-4 [&_input]:flex-none [&_input]:accent-accent [&_input]:outline-none",
		cls,
	]}
>
	{@render children()}
</label>
