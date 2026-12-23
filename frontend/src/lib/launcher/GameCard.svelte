<script lang="ts">
	import { gameLink } from "#lib/shared/api.ts";
	import { boot, type Game } from "#lib/shared/boot.ts";
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import Bell from "./Bell.svelte";
	import { resetLabel } from "./days.ts";
	import { getLauncher } from "./launcher.svelte.ts";
	import ModePill from "./ModePill.svelte";
	import type { StackItem } from "./ModeStack.svelte";
	import { formatScore } from "./results.ts";

	interface Props {
		game: Game;
		/** Its stack's modes that show, if it's in one. */
		modes?: string[];
		stackItem?: StackItem;
	}
	let { game, modes, stackItem }: Props = $props();

	const HIDE_LABELS = { shown: "Shown", card: "Hidden", all: "Invisible" };

	const launcher = getLauncher();
	const front = $derived(!stackItem || stackItem["data-depth"] === "0");
	// Only the front item of a stack can be used.
	const tabindex = $derived(front ? undefined : -1);
	const mine = $derived(launcher.mine[game.name]);
	const score = $derived(mine && formatScore(mine));
	const streak = $derived(launcher.streak(game.name));
	const level = $derived(launcher.hideLevel(game.name));
	// Comes round with the days.
	const reset = $derived(launcher.today && resetLabel(game.reset));
	const hideAction = $derived(
		level === "shown"
			? `Hide ${game.fullTitle}`
			: level === "card"
				? `Hide ${game.fullTitle}'s scores too`
				: `Show ${game.fullTitle}`
	);

	function onclick(e: MouseEvent): void {
		// While editing, a click anywhere on the card cycles it.
		if (launcher.editing && !(e.target as Element).closest("button")) {
			launcher.cycleHidden(game.name);
		}
	}

	function open(e: MouseEvent): void {
		// A new-tab or middle click goes straight in, with the saved pick.
		if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
			return;
		if (!launcher.asksInvites(game)) return;
		e.preventDefault();
		launcher.dialog = { view: "invite", game, title: game.fullTitle };
	}
</script>

<!-- A div whose title link covers it, so the bell can be a button inside it.
     The eye does what clicking the card does while editing. -->
<div
	{...stackItem}
	class={[
		"card",
		stackItem?.class,
		{
			done: mine,
			"just-done": launcher.justDone.has(game.name),
			"streak-up": launcher.streakUp.has(game.name),
		},
	]}
	data-game={game.name}
	data-hide={level}
	data-streak={streak?.state}
	{onclick}
>
	<div class="card-top">
		<GameIcon {game} />
		<div class="title-block">
			<h3>
				<a
					class="card-link"
					href={gameLink(game.url)}
					target="_blank"
					rel="noopener"
					aria-label={game.mode ? game.fullTitle : undefined}
					{tabindex}
					onclick={open}
				>
					{game.title}
				</a>
			</h3>
			{#if game.mode}
				<ModePill
					{game}
					modes={modes ?? [game.name]}
					isDone={(mode) => mode in launcher.mine}
					{front}
				/>
			{/if}
		</div>
		<button
			type="button"
			class="icon-btn visibility"
			title={HIDE_LABELS[level]}
			aria-label={hideAction}
			{tabindex}
			onclick={() => launcher.cycleHidden(game.name)}
		>
			<!-- The CSS shows the level's. -->
			<svg
				class="eye"
				viewBox="0 0 24 24"
				aria-hidden="true"
			>
				<path
					d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"
				/><circle
					cx="12"
					cy="12"
					r="3"
				/>
			</svg>
			<svg
				class="eye-off"
				viewBox="0 0 24 24"
				aria-hidden="true"
			>
				<path
					d="M10.73 5.08A10.43 10.43 0 0 1 12 5c4.97 0 8.3 3.6 9.94 6.65a1 1 0 0 1 0 .7 13.2 13.2 0 0 1-1.67 2.68"
				/><path
					d="M6.61 6.61A13.53 13.53 0 0 0 2.06 11.65a1 1 0 0 0 0 .7C3.7 15.4 7.03 19 12 19a9.74 9.74 0 0 0 5.39-1.61"
				/><path d="M14.08 14.16a3 3 0 0 1-4.24-4.24" /><path
					d="m2 2 20 20"
				/>
			</svg>
			<svg
				class="ghost"
				viewBox="0 0 24 24"
				aria-hidden="true"
			>
				<path d="M9 10h.01" /><path d="M15 10h.01" /><path
					d="M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z"
				/>
			</svg>
		</button>
		{#if boot.rolesEnabled && launcher.pings}
			<Bell
				{game}
				pinged={launcher.pings.has(game.name)}
				{tabindex}
			/>
		{/if}
	</div>
	{#if game.description}
		<p class="desc">{game.description}</p>
	{/if}
	<div class="card-foot">
		<div class="tags">
			{#if game.coop}
				<span
					class="pill coop"
					title="Played together: share the game's link to solve it with friends"
				>
					<svg
						viewBox="0 0 24 24"
						aria-hidden="true"
					>
						<path
							d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
						/><circle
							cx="9"
							cy="7"
							r="4"
						/><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path
							d="M16 3.13a4 4 0 0 1 0 7.75"
						/>
					</svg>
					Co-op
				</span>
			{/if}
			{#if reset}
				<span
					class="pill reset"
					title="New puzzle at {reset} your time"
				>
					<svg
						viewBox="0 0 24 24"
						aria-hidden="true"
					>
						<path
							d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"
						/><path d="M3 3v5h5" /><path d="M12 7v5l4 2" />
					</svg>
					<span class="at">{reset}</span>
				</span>
			{/if}
			{#if streak}
				<span class="pill streak">
					<svg
						viewBox="0 0 24 24"
						aria-hidden="true"
					>
						<path
							d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"
						/>
					</svg>
					<span class="days">{streak.days}</span>
				</span>
			{/if}
		</div>
		<span class="play">{mine ? "Open" : "Play"}</span>
		<span class="hide-level">{HIDE_LABELS[level]}</span>
	</div>
	{#if mine}
		<!-- A loss has no score to stamp. -->
		<div class="stamp-body">
			<div class="stamp">
				<b class="stamp-word">Cleared</b><span class="stamp-score">
					{score === "–" ? "---" : score}
				</span>
			</div>
		</div>
	{/if}
</div>
