<!-- @component What a page is in: its width and margins. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	let { children }: { children: Snippet } = $props();
</script>

<!-- Clip, not hide, so it isn't a scroll container: a done card's stamp starts
     at twice its size and mustn't widen the page. -->
<main
	class="mx-auto max-w-[1040px] overflow-x-clip px-6 pt-8 pb-16 max-sm:px-4 max-sm:pt-5 max-sm:pb-12"
>
	{@render children()}
</main>
