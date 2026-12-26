<script lang="ts">
	import Button from "#lib/shared/Button.svelte";
	import CheckRow from "#lib/shared/CheckRow.svelte";
	import { field } from "#lib/shared/control.ts";
	import { serverName } from "#lib/shared/format.ts";
	import Pill from "#lib/shared/Pill.svelte";
	import type { PickableServer } from "./replies.ts";
	import { getStats } from "./stats.svelte.ts";

	const stats = getStats();
	let picker: HTMLElement;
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

	const TEXT_BUTTON =
		"min-h-8 rounded-lg px-2 text-[0.85rem] font-semibold whitespace-nowrap hover:bg-accent-soft";
	const ROW = "min-h-9 flex-1 px-2 hover:bg-hover max-sm:min-h-11";

	function onkeydown(e: KeyboardEvent): void {
		if (e.key !== "Escape" || !open) return;
		open = false;
		picker.querySelector("button")?.focus();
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
	class="relative pb-1.5 max-sm:w-full max-sm:pb-0"
	id="picker"
	bind:this={picker}
	hidden={!stats.servers.length}
>
	<Button
		class="max-w-[18em] gap-2 font-semibold max-sm:h-11! max-sm:w-full max-sm:max-w-none max-sm:justify-between!"
		aria-expanded={open}
		aria-controls="picker-menu"
		onclick={() => (open = !open)}
	>
		<span class="truncate">{stats.pickName}</span>
		<small class="text-[0.83em]">▾</small>
	</Button>
	<div
		id="picker-menu"
		class="absolute top-full right-0 z-20 w-[330px] rounded-[14px] border border-line-strong bg-surface p-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.22)] max-sm:left-0 max-sm:w-auto"
		hidden={!open}
	>
		<div class="flex gap-2">
			<input
				class={[field, "min-w-0! flex-1 cursor-text"]}
				type="search"
				placeholder="Find someone"
				aria-label="Find someone"
				bind:value={search}
			/>
			<button
				type="button"
				class={[TEXT_BUTTON, "text-accent"]}
				onclick={() => stats.pickOnly(stats.servers)}
			>
				Everyone
			</button>
		</div>
		<div
			class="mt-2 max-h-[min(50vh,420px)] overflow-y-auto overscroll-contain"
		>
			{#each stats.servers as server, i (server.id)}
				{const name = $derived(serverName(server))}
				{const others = $derived(stats.othersIn(server))}
				{const n = $derived(
					others.filter((id) => stats.picked.has(id)).length
				)}
				{const people = $derived(found(server))}
				{const unfolded = $derived(!(folded[server.id] ?? i > 0))}
				<section
					class="not-first:mt-1 not-first:border-t not-first:border-line not-first:pt-1"
					hidden={!!wanted && !people.length}
				>
					<div class="flex items-center">
						<CheckRow class={ROW}>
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
							/><b class="truncate">{name}</b>
							{#if server === stats.primaryServer}<Pill
									tone="primary"
								>
									Primary
								</Pill>{/if}
						</CheckRow>
						<button
							type="button"
							class={[TEXT_BUTTON, "text-accent max-sm:min-h-11"]}
							aria-label="Only {name}"
							onclick={() => stats.pickOnly([server])}
						>
							Only
						</button>
						<button
							type="button"
							class={[TEXT_BUTTON, "text-muted max-sm:min-h-11"]}
							aria-expanded={unfolded}
							aria-label="{n}/{others.length} people in {name}"
							onclick={() => (folded[server.id] = unfolded)}
						>
							<small class="text-[0.83em]">
								{n}/{others.length}
							</small>
							<i
								aria-hidden="true"
								class={[
									"inline-block not-italic transition-[rotate] duration-150",
									!unfolded && "-rotate-90",
								]}
							>
								▾
							</i>
						</button>
					</div>
					<div
						class="pl-5 text-[0.92rem]"
						hidden={!wanted && !unfolded}
					>
						{#each people as id (id)}
							<CheckRow class={ROW}>
								<input
									type="checkbox"
									checked={stats.picked.has(id)}
									onchange={(e) =>
										stats.togglePerson(
											id,
											e.currentTarget.checked
										)}
								/><span class="truncate">
									{stats.nameOf(id)}
								</span>
							</CheckRow>
						{/each}
					</div>
				</section>
			{/each}
		</div>
		<p class="mx-2 mt-2 text-[0.8rem] text-muted">
			You're always included.
		</p>
	</div>
</div>
