<script lang="ts">
	import Panel from "../parts/Panel.svelte";
	import Stepper from "../parts/Stepper.svelte";
	import type { OwnResult } from "../replies.ts";
	import { getStats } from "../stats.svelte.ts";
	import { isFirst, plural } from "../text.ts";

	interface Props {
		byDay: Map<number, OwnResult[]>;
		/** The day picked. */
		day: number;
		last: number;
	}
	let { byDay, day: picked, last }: Props = $props();

	const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

	const DAY =
		"relative grid h-[58px] items-end justify-items-center rounded-lg border pb-1";
	const DATE = "absolute top-px left-[5px] text-[0.72rem] text-muted";

	const stats = getStats();
	// The month shown, counting back from the latest.
	const latest = $derived(stats.dateOf(last).toPlainYearMonth());
	const month = $derived(latest.subtract({ months: stats.look.month }));
	const mostBack = $derived(
		stats
			.dateOf(0)
			.toPlainYearMonth()
			.until(latest, { largestUnit: "months" }).months
	);
	const first = $derived(month.toPlainDate({ day: 1 }));
	const days = $derived(
		Array.from(
			{ length: month.daysInMonth },
			(_, i) => stats.dayOf(first) + i
		)
	);
	const blanks = $derived(first.dayOfWeek - 1);
	const title = $derived(
		first.toLocaleString("en-US", { month: "long", year: "numeric" })
	);
</script>

{#snippet tools()}
	<Stepper
		unit="month"
		back={stats.look.month}
		most={mostBack}
		onstep={(month) => (stats.look = { ...stats.look, month })}
	/>
{/snippet}

<Panel
	{title}
	info="Games played each day. A double ring is a day with a first place. Pick a day to see it."
	{tools}
>
	<div class="grid grid-cols-7 gap-1">
		{#each WEEKDAYS as name (name)}<span
				class="text-center text-[0.78rem] text-muted"
			>
				{name}
			</span>{/each}
		{#each { length: blanks }, i (i)}<span
				class={[DAY, "border-transparent"]}
			></span>{/each}
		{#each days as day, i (day)}
			{const results = $derived(byDay.get(day))}
			{#if results}
				{const games = $derived(plural(results.length, "game"))}
				{const firsts = $derived(results.filter(isFirst).length)}
				<button
					type="button"
					class={[
						DAY,
						"border-line hover:border-line-strong hover:bg-surface-2 aria-pressed:border-accent aria-pressed:bg-accent-soft",
					]}
					aria-pressed={day === picked}
					data-tip={games +
						(firsts ? ", " + plural(firsts, "first place") : "")}
					onclick={() => (stats.look = { ...stats.look, day })}
				>
					<small
						class={DATE}
						aria-hidden="true"
					>
						{i + 1}
					</small>
					<span class="sr-only">{stats.formatDay(day)}, {games}</span>
					<!-- Stamped by hand, so never quite straight. -->
					<b
						aria-hidden="true"
						class={[
							"grid size-9 place-items-center rounded-full border-done mask-(--ink-mask) text-[0.95rem] font-extrabold text-done",
							firsts ? "border-5 border-double" : "border-2",
						]}
						style:rotate="{((day * 37) % 23) - 11}deg"
					>
						{results.length}
					</b>
				</button>
			{:else}
				<span
					class={[
						DAY,
						"border-line",
						(day < 0 || day > last) && "opacity-40",
					]}
				>
					<small class={DATE}>{i + 1}</small>
				</span>
			{/if}
		{/each}
	</div>
</Panel>
