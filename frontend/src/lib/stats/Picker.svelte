<script lang="ts">
	import { serverName } from "#lib/shared/format.ts";
	import type { PickableServer } from "./replies.ts";
	import { getStats } from "./stats.svelte.ts";

	const stats = getStats();
	let picker: HTMLElement;
	let opener: HTMLButtonElement;
	let open = $state(false);
	let search = $state("");
	const wanted = $derived(search.trim().toLowerCase());
	/** The servers whose people show: the first, until they're folded. */
	let folded = $state<Record<string, boolean>>({});

	/** Everyone else in a server whose name is searched for. */
	function found(server: PickableServer): string[] {
		return stats
			.othersIn(server)
			.filter((id) => stats.nameOf(id).toLowerCase().includes(wanted))
			.sort(stats.byName);
	}

	function onkeydown(e: KeyboardEvent): void {
		if (e.key !== "Escape" || !open) return;
		open = false;
		opener.focus();
	}
</script>

<svelte:window
	onhashchange={() => (open = false)}
	onpointerdown={(e) => {
		if (!picker.contains(e.target as Node)) open = false;
	}}
	{onkeydown}
/>

<div
	class="picker"
	id="picker"
	bind:this={picker}
	hidden={!stats.servers.length}
>
	<button
		type="button"
		class="control picker-open"
		aria-expanded={open}
		aria-controls="picker-menu"
		bind:this={opener}
		onclick={() => (open = !open)}
	>
		<span>{stats.pickName}</span> <small>▾</small>
	</button>
	<div
		id="picker-menu"
		class="picker-menu"
		hidden={!open}
	>
		<div class="picker-top">
			<input
				class="control"
				type="search"
				placeholder="Find someone"
				aria-label="Find someone"
				bind:value={search}
			/>
			<button
				type="button"
				onclick={() => stats.pickOnly(stats.servers)}
			>
				Everyone
			</button>
		</div>
		<div class="picker-list">
			{#each stats.servers as server, i (server.id)}
				{const name = $derived(serverName(server))}
				{const others = $derived(stats.othersIn(server))}
				{const n = $derived(
					others.filter((id) => stats.picked.has(id)).length
				)}
				{const people = $derived(found(server))}
				{const unfolded = $derived(!(folded[server.id] ?? i > 0))}
				<section hidden={!!wanted && !people.length}>
					<div class="picker-server">
						<label class="check-row">
							<input
								type="checkbox"
								checked={others.length
									? n === others.length
									: stats.isPickedWhole(server)}
								indeterminate={n > 0 && n < others.length}
								onchange={(e) =>
									stats.toggleServer(
										server,
										e.currentTarget.checked
									)}
							/><b>{name}</b>
							{#if server === stats.primaryServer}<span
									class="pill primary"
								>
									Primary
								</span>{/if}
						</label>
						<button
							type="button"
							aria-label="Only {name}"
							onclick={() => stats.pickOnly([server])}
						>
							Only
						</button>
						<button
							type="button"
							class="picker-fold"
							aria-expanded={unfolded}
							aria-label="People in {name}"
							onclick={() => (folded[server.id] = unfolded)}
						>
							<small>{n}/{others.length}</small> <i>▾</i>
						</button>
					</div>
					<div
						class="picker-people"
						hidden={!wanted && !unfolded}
					>
						{#each people as id (id)}
							<label class="check-row">
								<input
									type="checkbox"
									checked={stats.picked.has(id)}
									onchange={(e) =>
										stats.togglePerson(
											id,
											e.currentTarget.checked
										)}
								/><span>{stats.nameOf(id)}</span>
							</label>
						{/each}
					</div>
				</section>
			{/each}
		</div>
		<p class="note">You're always included.</p>
	</div>
</div>
