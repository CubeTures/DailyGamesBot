<!-- @component How often each round is passed, by the subject and by everyone else. -->
<script lang="ts">
	import { getStats } from "../stats.svelte.ts";
	import { signed } from "../text.ts";

	interface Props {
		rounds: { name: string; me: number; all: number }[];
		subject: string;
	}
	let { rounds, subject }: Props = $props();

	const MARK = "absolute top-1/2 size-3.5 -translate-1/2 rounded-full";

	const stats = getStats();
</script>

<div>
	{#each rounds as { name, me, all } (name)}
		<div
			class="grid grid-cols-[6em_1fr_3em_2.6em] items-center gap-3 py-1 text-[0.92rem]"
			data-tip="{stats.nameOf(subject)} {me}%, everyone else {all}%"
		>
			<span>{name}</span>
			<span class="relative mx-[7px] h-0.5 bg-line-strong">
				<b
					class={[MARK, "border-3 border-muted bg-surface"]}
					style:left="{all}%"
				></b><b
					class={[MARK, "bg-accent outline-2 outline-surface"]}
					style:left="{me}%"
				></b>
			</span>
			<b class="text-right tabular-nums">{me}%</b>
			<small
				class={[
					"text-right text-[0.83em] tabular-nums",
					me > all && "text-done",
					me < all && "text-primary",
				]}
			>
				{me === all ? "even" : signed(me - all)}
			</small>
		</div>
	{/each}
</div>
