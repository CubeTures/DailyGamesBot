<!--
@component
Asks which servers the bot should post a link in when the viewer starts a
co-op game. The pick is remembered for each game.
-->
<script lang="ts">
	import { gameLink } from "#lib/shared/api.ts";
	import type { Game } from "#lib/shared/boot.ts";
	import { serverName } from "#lib/shared/format.ts";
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

<form
	class="invite"
	onsubmit={(e) => e.preventDefault()}
>
	<p class="note">Which servers should receive an invite to join you?</p>
	<fieldset
		class="servers"
		aria-label="Servers to invite"
	>
		{#each launcher.servers as server (server.id)}
			<label class="check-row">
				<input
					type="checkbox"
					value={server.id}
					bind:group={picked}
				/><span>{serverName(server)}</span>
			</label>
		{/each}
	</fieldset>
	<div class="invite-foot">
		<span class="note">Remembered for next time.</span>
		<!-- A real link, so opening the game is never blocked as a popup. -->
		<a
			class="play-btn"
			href={gameLink(game.url)}
			target="_blank"
			rel="noopener"
			onclick={play}
		>
			Play
		</a>
	</div>
</form>
