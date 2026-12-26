<!-- @component Who beats whom. -->
<script lang="ts">
	import Dropdown from "#lib/shared/Dropdown.svelte";
	import Empty from "#lib/shared/Empty.svelte";
	import NameHeader from "../parts/NameHeader.svelte";
	import Panel from "../parts/Panel.svelte";
	import type { GroupReply } from "../replies.ts";
	import { getStats, titleOf } from "../stats.svelte.ts";
	import { plural } from "../text.ts";

	let { matrix, game }: { matrix: GroupReply["matrix"]; game: string } =
		$props();

	/** Meetings, for a pair to have a number. */
	const NEEDED = 3;

	/** As tall as a thumb needs on a phone, where the columns are even. */
	const CELL =
		"h-9 min-w-[52px] rounded-sm p-px text-center tabular-nums max-sm:h-[42px] max-sm:min-w-0 max-sm:text-md";

	const stats = getStats();
	const shown = $derived(
		matrix.players.filter(
			(id, i) => i < (stats.phone ? 5 : 10) || stats.isMe(id)
		)
	);
	const games = $derived([
		["", "All games"] as [string, string],
		...stats.games.map((g): [string, string] => [g, titleOf(g)]),
	]);
	const info = $derived(
		"How often the player on the left beats the one above. Blue is winning, orange losing." +
			(matrix.all > shown.length
				? " Only those who've met the most are shown."
				: "")
	);
</script>

{#snippet tools()}
	<Dropdown
		label="Game"
		options={games}
		value={game}
		onpick={(matrix) => stats.ask({ matrix })}
	/>
{/snippet}

{#snippet cell(a: string, b: string)}
	{const record = $derived(matrix.cells[a]?.[b])}
	{#if a === b}
		<td class={CELL}></td>
	{:else if !record || record.met < NEEDED || record.share === null}
		<td
			class={[CELL, "text-muted"]}
			data-tip={plural(record?.met ?? 0, "meeting")}
		>
			·
		</td>
	{:else}
		{const { share, won, drawn, lost } = $derived(record)}
		<td
			class={[
				CELL,
				share! > 50
					? "bg-[color-mix(in_oklab,var(--color-accent)_var(--v),var(--color-surface-2))]"
					: share! < 50
						? "bg-[color-mix(in_oklab,var(--color-fire)_var(--v),var(--color-surface-2))]"
						: "bg-surface-2",
			]}
			style:--v="{Math.min(64, Math.abs(share! - 50) * 1.7)}%"
			data-tip="{stats.nameOf(a)} against {stats.nameInSentence(
				b
			)}: won {won}, tied {drawn}, lost {lost}"
		>
			{share}
		</td>
	{/if}
{/snippet}

<Panel
	title="Who beats whom"
	{info}
	{tools}
>
	{#if shown.length < 2}
		<Empty inside>Too few meetings{game ? " in this game" : ""}.</Empty>
	{:else}
		<div class="overflow-x-auto">
			<table
				class="w-full border-separate border-spacing-0.5 text-base max-sm:table-fixed"
			>
				<thead>
					<tr>
						<td class="max-sm:w-[7em]"></td>
						{#each shown as id (id)}
							<th
								class="max-w-[70px] truncate rounded-sm px-1 py-1.5 text-sm font-semibold data-who:bg-[color-mix(in_oklab,var(--who)_11%,var(--color-surface))] data-who:text-who max-sm:h-[104px] max-sm:max-w-none max-sm:px-0 max-sm:py-1 max-sm:align-bottom"
								data-who={stats.whoIs(id)}
							>
								<!-- On its side on a phone. -->
								<span
									class="max-sm:inline-block max-sm:max-h-[98px] max-sm:rotate-180 max-sm:overflow-hidden max-sm:text-ellipsis max-sm:[writing-mode:vertical-rl]"
								>
									{stats.nameOf(id)}
								</span>
							</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each shown as a (a)}
						<tr>
							<NameHeader player={a} />
							{#each shown as b (b)}{@render cell(a, b)}{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</Panel>
