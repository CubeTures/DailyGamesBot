<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";

	interface Props extends HTMLAttributes<HTMLSpanElement> {
		tone?: "quiet" | "fire" | "primary";
	}
	let {
		tone = "quiet",
		children,
		class: cls,
		...attributes
	}: Props = $props();

	const TONES = {
		quiet: "bg-tint-pill text-muted",
		fire: "bg-[color-mix(in_oklab,var(--color-fire)_var(--tint-pill-amount),var(--tint-pill-base))] text-fire-ink",
		primary: "bg-primary-soft text-primary",
	};
</script>

<span
	{...attributes}
	class={[
		"inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[0.8rem] font-semibold tracking-normal whitespace-nowrap tabular-nums transition-colors duration-300 has-[svg]:pl-2 [&_svg]:size-3 [&_svg]:stroke-[2.75]",
		TONES[tone],
		cls,
	]}
>
	{@render children?.()}
</span>
