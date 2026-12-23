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

	// A color of the game's own, or the name of one of the page's shades.
	const colored = $derived(
		parts.map(({ label, color }) =>
			color.startsWith("#") ? { label, color } : { label, cls: color }
		)
	);
</script>

{#snippet bar(shares: number[])}
	<div class="split">
		{#each colored as { label, cls, color }, i (label)}
			{const share = $derived(shares[i]!)}
			{#if share > 0}
				<i
					class={cls}
					style:flex={share}
					style:--c={color}
					data-tip="{label}: {Math.round(share)}%"
				>
					{share >= 12 ? Math.round(share) + "%" : ""}
				</i>
			{/if}
		{/each}
	</div>
{/snippet}

<p class="split-name"><Name player={subject} /></p>
{@render bar(mine)}
<p class="split-name">Everyone else</p>
{@render bar(rest)}
<Legend items={colored} />
