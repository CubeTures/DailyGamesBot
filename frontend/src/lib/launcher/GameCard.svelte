<script lang="ts">
	import Eye from "@lucide/svelte/icons/eye";
	import EyeOff from "@lucide/svelte/icons/eye-off";
	import Flame from "@lucide/svelte/icons/flame";
	import Ghost from "@lucide/svelte/icons/ghost";
	import History from "@lucide/svelte/icons/rotate-ccw-clock";
	import Users from "@lucide/svelte/icons/users";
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
			<Eye class="eye" />
			<EyeOff class="eye-off" />
			<Ghost class="ghost" />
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
					<Users />
					Co-op
				</span>
			{/if}
			{#if reset}
				<span
					class="pill reset"
					title="New puzzle at {reset} your time"
				>
					<History />
					<span class="at">{reset}</span>
				</span>
			{/if}
			{#if streak}
				<span class="pill streak">
					<Flame />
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
