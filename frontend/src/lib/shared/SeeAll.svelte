<!-- @component The foot of a cut-off list, which opens the rest of it. -->
<script lang="ts">
	import type { HTMLButtonAttributes } from "svelte/elements";

	interface Props extends HTMLButtonAttributes {
		/** Players from the viewer's primary server are below the cut. */
		hasPrimary?: boolean;
		/** Something below it is new. */
		fresh?: boolean;
	}
	let {
		hasPrimary = false,
		fresh = false,
		children,
		...attributes
	}: Props = $props();
</script>

<!-- The divider spans the board; the button inside is shaped like a row. Its
     hover is a faint wash of its own color, quieter than the rows'. -->
<div class="border-t border-tint-line p-1.5">
	<button
		type="button"
		{...attributes}
		class={[
			"block w-full rounded-[9px] px-2.5 py-[7px] text-[0.85rem] font-semibold transition-colors duration-150 hover:bg-current/7 focus-visible:-outline-offset-2 active:bg-current/12",
			hasPrimary ? "text-primary" : "text-accent",
			fresh && "animate-fresh",
		]}
	>
		{@render children?.()}
	</button>
</div>
