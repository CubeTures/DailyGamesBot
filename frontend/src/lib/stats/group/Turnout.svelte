<script lang="ts">
	import NameHeader from "../parts/NameHeader.svelte";
	import Panel from "../parts/Panel.svelte";
	import type { GroupReply } from "../replies.ts";
	import { getStats } from "../stats.svelte.ts";
	import { count, plural } from "../text.ts";

	let { turnout }: { turnout: GroupReply["turnout"] } = $props();

	const stats = getStats();
	const days = $derived.by(() => {
		const { from, to } = turnout;
		const first = stats.phone ? Math.max(from, to - 13) : from;
		return Array.from({ length: to - first + 1 }, (_, i) => first + i);
	});
	const all = $derived(
		turnout.rows
			.map(({ player, days: played }) => {
				const games = days.map((day) => played[day] ?? 0);
				return {
					player,
					games,
					total: games.reduce((a, b) => a + b, 0),
				};
			})
			.filter((r) => r.total)
			.sort((a, b) => b.total - a.total)
	);
	const most = $derived(Math.max(1, ...all.flatMap((r) => r.games)));
	const rows = $derived(stats.shorten("turnout", all, 12, (r) => r.player));

	const isMonday = (day: number) => stats.dateOf(day).dayOfWeek === 1;

	// Opens on the latest days.
	function scrollToEnd(scroller: HTMLElement): void {
		void days;
		scroller.scrollLeft = scroller.scrollWidth;
	}
</script>

<Panel
	title="Turnout"
	info="Games finished each day over {stats.phone
		? 2
		: 4} weeks. Darker is more."
	more={{
		list: "turnout",
		total: all.length,
		shown: rows.length,
		what: "player",
	}}
>
	<div
		class="relative overflow-x-auto"
		{@attach scrollToEnd}
	>
		<table
			class="w-full border-separate border-spacing-0 text-[0.88rem] max-sm:table-fixed"
		>
			<thead>
				<tr>
					<td class="max-sm:w-[7.2em]"></td>
					{#each days as day (day)}
						<th
							class="h-5 px-[1.5px] text-left text-[0.76rem] font-normal whitespace-nowrap text-muted"
						>
							{#if isMonday(day)}<span class="block w-0">
									{stats.formatDay(day)}
								</span>{:else}<span class="sr-only">
									{stats.formatDay(day)}
								</span>{/if}
						</th>
					{/each}
					<th class="max-sm:w-[2.8em]">
						<span class="sr-only">Total</span>
					</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as { player, games, total } (player)}
					<tr>
						<NameHeader {player} />
						{#each games as n, i (days[i])}
							<td
								class="min-w-[18px] p-[1.5px] max-sm:min-w-0"
								data-tip="{stats.nameOf(
									player
								)}, {stats.formatDay(days[i]!)}: {plural(
									n,
									'game'
								)}"
							>
								<i
									class="block h-5 rounded-sm bg-[color-mix(in_oklab,var(--color-accent)_var(--v),var(--color-surface-2))] max-sm:h-6"
									style:--v="{n ? 22 + (n / most) * 78 : 0}%"
								></i>
								<span class="sr-only">{n}</span>
							</td>
						{/each}
						<td
							class="p-[1.5px] pl-2.5 text-right text-muted tabular-nums max-sm:pl-1"
						>
							{count(total)}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</Panel>
