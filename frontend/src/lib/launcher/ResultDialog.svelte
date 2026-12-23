<!--
@component
Shows a player's announcement, a game's full scoreboard, or a co-op game's
invite prompt: launcher.dialog.
-->
<script lang="ts">
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import Announcement from "./Announcement.svelte";
	import BoardRow from "./BoardRow.svelte";
	import InviteForm from "./InviteForm.svelte";
	import { getLauncher } from "./launcher.svelte.ts";

	const launcher = getLauncher();
	const content = $derived(launcher.dialog);
	const back = $derived(
		content?.view === "announcement" ? content.back : undefined
	);

	let dialog: HTMLDialogElement;
	let body: HTMLElement;
	// Playing the closing animation (instant under reduced motion).
	let closing = $state(false);

	function close(): void {
		if (dialog.open) closing = true;
	}

	$effect(() => {
		if (!content) return;
		closing = false;
		if (!dialog.open) dialog.showModal();
		body.scrollTop = 0;
		if (content.view === "invite") {
			body.querySelector<HTMLElement>(".play-btn")?.focus();
		} else if (content.view === "everyone") {
			// The row of whoever's announcement this is back from, or else the
			// viewer's own.
			const player = content.focus ?? launcher.viewer;
			const row = body.querySelector(`[data-player="${player}"]`);
			row?.scrollIntoView({ block: "center" });
			if (content.focus) {
				row?.querySelector<HTMLElement>("button")?.focus({
					preventScroll: true,
				});
			}
		}
	});
</script>

<!-- A click on the backdrop lands on the dialog itself; Escape closes it too. -->
<dialog
	bind:this={dialog}
	class={{ closing }}
	data-game={content?.game.name}
	aria-labelledby="dialog-title"
	onclick={(e) => e.target === dialog && close()}
	oncancel={(e) => {
		e.preventDefault();
		close();
	}}
	onanimationend={(e) => {
		if (e.target !== dialog || !closing) return;
		closing = false;
		dialog.close();
	}}
>
	<div class="dialog-head">
		{#if back}
			<button
				class="back"
				type="button"
				aria-label="Back to all scores"
				onclick={back}
			>
				‹
			</button>
		{/if}
		{#if content}<GameIcon
				game={content.game}
				size="small"
			/>{/if}
		<h3 id="dialog-title">{content?.title}</h3>
		<button
			class="close"
			type="button"
			aria-label="Close"
			onclick={close}
		>
			×
		</button>
	</div>
	<div
		class="dialog-body"
		bind:this={body}
	>
		{#key content}
			{#if content?.view === "announcement"}
				<Announcement result={content.result} />
			{:else if content?.view === "everyone"}
				{const { game, ranked } = $derived(content)}
				<ol class="ranks">
					{#each ranked as result, rank (result.discord_id)}
						<BoardRow
							{result}
							{rank}
							onopen={() =>
								launcher.showAnnouncement(result, () =>
									launcher.showEveryone(
										game,
										ranked,
										result.discord_id
									)
								)}
						/>
					{/each}
				</ol>
			{:else if content?.view === "invite"}
				<InviteForm
					game={content.game}
					onplay={close}
				/>
			{/if}
		{/key}
	</div>
</dialog>
