<!-- @component Bars side by side, one or a pair to a bin. It fills its panel. -->
<script lang="ts">
	interface Props {
		bins: {
			label: string;
			tip: string;
			/** Of the chart's height, in percent. */
			bars: { height: number; color: string }[];
		}[];
		/** The widest a bar gets. */
		bar: string;
	}
	let { bins, bar }: Props = $props();
</script>

<div class="flex min-h-[170px] flex-[1_1_200px] gap-0.5">
	{#each bins as { label, tip, bars }, i (i)}
		<div
			class="flex min-w-0 flex-1 flex-col rounded-sm hover:bg-hover"
			data-tip={tip}
		>
			<span class="flex min-h-0 flex-1 items-end justify-center gap-0.5">
				{#each bars as { height, color }, j (j)}
					<i
						class="rounded-t-sm"
						style:width={bar}
						style:height="{height}%"
						style:background={color}
					></i>
				{/each}
			</span>
			<span
				class="flex h-[1.9em] flex-none justify-center border-t border-line-strong pt-1 text-[0.75rem] whitespace-nowrap text-muted"
			>
				{label}
			</span>
		</div>
	{/each}
</div>
