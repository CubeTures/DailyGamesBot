<!-- @component A round button with just an icon, such as a card's bell. -->
<script lang="ts">
	import type { HTMLButtonAttributes } from "svelte/elements";

	let {
		children,
		class: cls,
		...attributes
	}: HTMLButtonAttributes = $props();
</script>

<button
	type="button"
	{...attributes}
	class={[
		"relative z-1 grid size-9 flex-none animate-fade-in place-items-center rounded-full border border-transparent text-muted transition duration-150 hover:border-line hover:bg-surface-2 hover:text-ink active:scale-90 aria-pressed:bg-accent-soft aria-pressed:text-accent max-sm:size-10 [&_svg]:size-4.5",
		cls,
	]}
>
	{@render children?.()}
</button>
