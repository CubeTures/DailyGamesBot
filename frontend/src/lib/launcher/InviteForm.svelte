<!--
@component
Asks which servers the bot should post a link in when the viewer starts a
co-op game. The pick is remembered for each game.
-->
<script lang="ts">
	import type { Game } from "#lib/shared/boot.ts";
	import CheckRow from "#lib/shared/CheckRow.svelte";
	import { serverName } from "#lib/shared/format.ts";
	import PlayButton from "#lib/shared/PlayButton.svelte";
	import { getLauncher } from "./launcher.svelte.ts";

	let { game, onplay }: { game: Game; onplay: () => void } = $props();

	const launcher = getLauncher();
	// svelte-ignore state_referenced_locally
	let picked = $state(launcher.invited(game.name));

	function play(): void {
		launcher.saveInvites(game.name, picked);
		onplay();
	}
</script>

<form onsubmit={(e) => e.preventDefault()}>
	<p class="mb-2 text-[0.8rem] text-muted">
		Which servers should receive an invite to join you?
	</p>
	<fieldset
		class="mb-3.5 grid gap-1"
		aria-label="Servers to invite"
	>
		{#each launcher.servers as server (server.id)}
			<CheckRow class="bg-tint-pill px-3 py-[9px] hover:bg-line">
				<input
					type="checkbox"
					value={server.id}
					bind:group={picked}
				/><span class="truncate">{serverName(server)}</span>
			</CheckRow>
		{/each}
	</fieldset>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<span class="text-[0.8rem] text-muted">Remembered for next time.</span>
		<PlayButton
			{game}
			onclick={play}
		/>
	</div>
</form>
