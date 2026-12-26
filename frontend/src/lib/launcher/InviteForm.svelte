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
	<p class="mb-2 text-sm text-muted">
		Which servers should receive an invite to join you?
	</p>
	<fieldset
		class="-mx-2.5 mb-3.5 grid"
		aria-label="Servers to invite"
	>
		{#each launcher.servers as server (server.id)}
			<CheckRow>
				<input
					type="checkbox"
					value={server.id}
					bind:group={picked}
				/><span class="truncate">{serverName(server)}</span>
			</CheckRow>
		{/each}
	</fieldset>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<span class="text-sm text-muted">Remembered for next time.</span>
		<PlayButton
			{game}
			onclick={play}
		/>
	</div>
</form>
