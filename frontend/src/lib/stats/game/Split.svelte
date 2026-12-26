<!-- @component How results divide into a few kinds: the subject's, and everyone else's. -->
<script lang="ts">
	import Legend from "../parts/Legend.svelte";
	import Name from "../parts/Name.svelte";

	interface Props {
		parts: { label: string; color: string }[];
		mine: number[];
		rest: number[];
		subject: string;
	}
	let { parts, mine, rest, subject }: Props = $props();

	/** A color of the game's own, or the name of one of the theme's shades. */
	function cssColor(color: string): string {
		return color.startsWith("#") ? color : `var(--color-${color})`;
	}
</script>

{#snippet bar(shares: number[])}
	<div class="mt-1 mb-3.5 flex h-7 gap-0.5 max-sm:h-9">
		{#each parts as { label, color }, i (label)}
			{const share = $derived(shares[i]!)}
			{#if share > 0}
				<i
					class={[
						"flex min-w-[3px] items-center rounded-sm pl-[7px] text-[0.78rem] font-semibold not-italic",
						color === "shade5" ? "text-white" : "text-[#0b0b0b]",
					]}
					style:flex={share}
					style:background={cssColor(color)}
					data-tip="{label}: {Math.round(share)}%"
				>
					{share >= 12 ? Math.round(share) + "%" : ""}
				</i>
			{/if}
		{/each}
	</div>
{/snippet}

<p class="text-[0.88rem]"><Name player={subject} /></p>
{@render bar(mine)}
<p class="text-[0.88rem]">Everyone else</p>
{@render bar(rest)}
<Legend
	items={parts.map(({ label, color }) => ({ label, color: cssColor(color) }))}
/>
