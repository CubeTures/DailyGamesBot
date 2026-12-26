<!-- @component A button in a page's or panel's head, or a link that looks like one. -->
<script lang="ts">
	import type {
		HTMLAnchorAttributes,
		HTMLButtonAttributes,
	} from "svelte/elements";
	import { button } from "./control.ts";

	type Props =
		| ({ href: string } & HTMLAnchorAttributes)
		| ({ href?: undefined } & HTMLButtonAttributes);
	let props: Props = $props();
</script>

{#if props.href !== undefined}
	<a
		{...props}
		class={[button, props.class]}
	>
		{@render props.children?.()}
	</a>
{:else}
	<button
		type="button"
		{...props}
		class={[button, props.class]}
	>
		{@render props.children?.()}
	</button>
{/if}
