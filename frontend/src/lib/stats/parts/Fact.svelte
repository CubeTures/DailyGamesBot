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
	<small class="text-[0.82rem] text-muted">{label}</small>
	<b class="text-[1.15rem] leading-[1.35]">{@render value()}</b>
	<span class="text-[0.88rem]">{@render children()}</span>
</div>
