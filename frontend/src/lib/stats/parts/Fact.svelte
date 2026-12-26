<!-- @component An award or a record: what it is, whose or how much, and more on it. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	interface Props {
		label: string;
		value: Snippet;
		children: Snippet;
	}
	let { label, value, children }: Props = $props();
</script>

<div class="grid min-w-0 content-start wrap-anywhere">
	<small class="text-sm text-muted">{label}</small>
	<b class="text-xl leading-[1.35]">{@render value()}</b>
	<span class="text-base">{@render children()}</span>
</div>
