<!-- @component Who beats whom. -->
<script lang="ts">
	import Dropdown from "../parts/Dropdown.svelte";
	import Name from "../parts/Name.svelte";
	import Panel from "../parts/Panel.svelte";
	import type { GroupReply } from "../replies.ts";
	import { getStats, titleOf } from "../stats.svelte.ts";
	import { plural } from "../text.ts";

	let { matrix, game }: { matrix: GroupReply["matrix"]; game: string } =
		$props();

	/** Meetings, for a pair to have a number. */
	const NEEDED = 3;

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
		<td class="self"></td>
	{:else if !record || record.met < NEEDED || record.share === null}
		<td
			class="few"
			data-tip={plural(record?.met ?? 0, "meeting")}
		>
			·
		</td>
	{:else}
		{const { share, won, drawn, lost } = $derived(record)}
		<td
			class={{ up: share! > 50, down: share! < 50 }}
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
		<p>Too few meetings{game ? " in this game" : ""}.</p>
	{:else}
		<div class="scroll">
			<table class="matrix">
				<thead>
					<tr>
						<th></th>
						{#each shown as id (id)}
							<th class={stats.whoClass(id)}>
								<span>{stats.nameOf(id)}</span>
							</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each shown as a (a)}
						<tr class={stats.whoClass(a)}>
							<th>
								<Name
									player={a}
									link
								/>
							</th>
							{#each shown as b (b)}{@render cell(a, b)}{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</Panel>
