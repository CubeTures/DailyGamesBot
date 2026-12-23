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

	const stats = getStats();
	// The month shown, counting back from the latest.
	const end = $derived(stats.utcDate(last));
	const start = $derived(stats.utcDate(0));
	const first = $derived(
		new Date(
			Date.UTC(
				end.getUTCFullYear(),
				end.getUTCMonth() - stats.look.month,
				1
			)
		)
	);
	const mostBack = $derived(
		(end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
			end.getUTCMonth() -
			start.getUTCMonth()
	);
	const length = $derived(
		new Date(
			Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)
		).getUTCDate()
	);
	const days = $derived(
		Array.from({ length }, (_, i) => stats.dayOf(first) + i)
	);
	const blanks = $derived((first.getUTCDay() + 6) % 7);
	const title = $derived(
		first.toLocaleDateString("en-US", {
			month: "long",
			year: "numeric",
			timeZone: "UTC",
		})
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
	<div class="calendar">
		{#each WEEKDAYS as name (name)}<span class="weekday">
				{name}
			</span>{/each}
		{#each { length: blanks }, i (i)}<span></span>{/each}
		{#each days as day, i (day)}
			{const results = $derived(byDay.get(day))}
			{#if results}
				{const games = $derived(plural(results.length, "game"))}
				{const firsts = $derived(results.filter(isFirst).length)}
				<button
					type="button"
					aria-pressed={day === picked}
					aria-label="{stats.formatDay(day)}, {games}"
					data-tip={games +
						(firsts ? ", " + plural(firsts, "first place") : "")}
					onclick={() => (stats.look = { ...stats.look, day })}
				>
					<small>{i + 1}</small>
					<!-- Stamped by hand, so never quite straight. -->
					<b
						class={{ first: firsts }}
						style:rotate="{((day * 37) % 23) - 11}deg"
					>
						{results.length}
					</b>
				</button>
			{:else}
				<span class={{ outside: day < 0 || day > last }}>
					<small>{i + 1}</small>
				</span>
			{/if}
		{/each}
	</div>
</Panel>
