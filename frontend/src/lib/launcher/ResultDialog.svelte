<!--
@component
Shows a player's announcement, a game's full scoreboard, or a co-op game's
invite prompt: launcher.dialog.
-->
<script lang="ts">
	import BoardHead from "#lib/shared/BoardHead.svelte";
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

	const HEAD_BUTTON =
		"size-8 flex-none rounded-lg leading-none text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-ink";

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
			body.querySelector<HTMLElement>("a")?.focus();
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
	class={[
		"m-auto max-h-[min(640px,calc(100dvh-32px))] w-[min(460px,calc(100vw-32px))] flex-col paper text-ink shadow-raised backdrop:bg-[rgba(10,12,16,0.5)] open:flex",
		closing
			? "animate-dialog-out backdrop:animate-fade-out"
			: "animate-dialog-in backdrop:animate-fade-in",
	]}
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
	<BoardHead
		title={content?.title ?? ""}
		titleId="dialog-title"
	>
		{#snippet before()}
			{#if back}
				<button
					class={[HEAD_BUTTON, "-mr-1 text-[1.5rem]"]}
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
		{/snippet}
		<button
			class={[HEAD_BUTTON, "text-[1.3rem]"]}
			type="button"
			aria-label="Close"
			onclick={close}
		>
			×
		</button>
	</BoardHead>
	<div
		class="overflow-y-auto p-4"
		bind:this={body}
	>
		{#key content}
			{#if content?.view === "announcement"}
				<Announcement result={content.result} />
			{:else if content?.view === "everyone"}
				{const { game, ranked } = $derived(content)}
				<ol>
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
