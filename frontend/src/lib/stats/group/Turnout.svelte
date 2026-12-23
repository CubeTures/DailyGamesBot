<script lang="ts">
	import Name from "../parts/Name.svelte";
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

	const isMonday = (day: number) => stats.utcDate(day).getUTCDay() === 1;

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
		class="scroll"
		{@attach scrollToEnd}
	>
		<table class="turnout">
			<thead>
				<tr>
					<th></th>
					{#each days as day (day)}
						<th>
							{#if isMonday(day)}<span>
									{stats.formatDay(day)}
								</span>{/if}
						</th>
					{/each}
					<th></th>
				</tr>
			</thead>
			<tbody>
				{#each rows as { player, games, total } (player)}
					<tr class={stats.whoClass(player)}>
						<th>
							<Name
								{player}
								link
							/>
						</th>
						{#each games as n, i (days[i])}
							<td
								data-tip="{stats.nameOf(
									player
								)}, {stats.formatDay(days[i]!)}: {plural(
									n,
									'game'
								)}"
							>
								<i style:--v="{n ? 22 + (n / most) * 78 : 0}%"
								></i>
							</td>
						{/each}
						<td class="total">{count(total)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</Panel>
