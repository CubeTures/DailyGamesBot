<!-- @component A checkbox (the first thing in it) and its label, as a row to click. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	let { class: cls, children }: { class: string; children: Snippet } =
		$props();
</script>

<label
	class={[
		"flex min-w-0 cursor-pointer items-center gap-2.5 rounded-[10px] transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent [&_input]:size-4 [&_input]:flex-none [&_input]:accent-accent [&_input]:outline-none",
		cls,
	]}
>
	{@render children()}
</label>
