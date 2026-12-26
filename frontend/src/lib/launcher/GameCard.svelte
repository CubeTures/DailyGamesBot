<script lang="ts">
	import ArrowRight from "@lucide/svelte/icons/arrow-right";
	import Eye from "@lucide/svelte/icons/eye";
	import EyeOff from "@lucide/svelte/icons/eye-off";
	import Flame from "@lucide/svelte/icons/flame";
	import Ghost from "@lucide/svelte/icons/ghost";
	import History from "@lucide/svelte/icons/rotate-ccw-clock";
	import Users from "@lucide/svelte/icons/users";
	import CardArt from "#lib/seasons/CardArt.svelte";
	import { gameLink } from "#lib/shared/api.ts";
	import { boot, type Game } from "#lib/shared/boot.ts";
	import GameIcon from "#lib/shared/GameIcon.svelte";
	import IconButton from "#lib/shared/IconButton.svelte";
	import Pill from "#lib/shared/Pill.svelte";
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
		/** Among the cards, for the month's decorations; none if it has none. */
		place?: number;
	}
	let { game, modes, stackItem, place }: Props = $props();

	const HIDE_LABELS = { shown: "Shown", card: "Hidden", all: "Invisible" };
	const HIDE_ICONS = { shown: Eye, card: EyeOff, all: Ghost };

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
		"group/card relative flex-col gap-3.5 paper p-5",
		stackItem?.class ?? "transition duration-150",
		level === "shown" || launcher.editing ? "flex" : "hidden",
		launcher.editing && "cursor-pointer",
		level === "shown" ? "shadow-card" : "border-dashed",
		level === "card" && "opacity-60 hover:opacity-80",
		level === "all" && "opacity-40 hover:opacity-80",
		"hover:border-[color-mix(in_oklab,var(--tint,var(--color-line-strong))_18%,var(--color-line-strong))]",
		"has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent",
		front &&
			"hover:-translate-y-0.5 hover:shadow-raised has-[a:active]:translate-y-0 has-[a:active]:scale-[0.985] has-[a:active]:shadow-card has-[a:active]:duration-80",
		launcher.justDone.has(game.name) && "animate-card-done",
	]}
	data-game={game.name}
	{onclick}
>
	<div class="flex items-center gap-3.5">
		<GameIcon
			{game}
			class={[
				front &&
					"transition-transform duration-250 ease-spring group-hover/card:scale-106 group-hover/card:-rotate-4",
			]}
		/>
		<div class="flex min-w-0 flex-1 flex-col items-start gap-[5px]">
			<h3 class="text-lg font-bold">
				<!-- Covers the whole card, under its buttons. -->
				<a
					class={[
						"outline-none after:absolute after:inset-0 after:rounded-2xl",
						launcher.editing && "pointer-events-none",
					]}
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
		{#if launcher.editing}
			{const Icon = $derived(HIDE_ICONS[level])}
			<IconButton
				class={[level === "shown" && "bg-accent-soft! text-accent!"]}
				title={HIDE_LABELS[level]}
				aria-label={hideAction}
				{tabindex}
				onclick={() => launcher.cycleHidden(game.name)}
			>
				<Icon />
			</IconButton>
		{:else if boot.rolesEnabled && launcher.pings}
			<Bell
				{game}
				pinged={launcher.pings.has(game.name)}
				{tabindex}
			/>
		{/if}
	</div>
	{#if game.description}
		<p class="line-clamp-3 text-base text-muted">{game.description}</p>
	{/if}
	<div
		class="mt-auto flex items-center justify-between border-t border-tint-line pt-3.5 text-base font-semibold"
	>
		<div class="flex items-center gap-1.5">
			{#if game.coop}
				<Pill
					title="Played together: share the game's link to solve it with friends"
				>
					<Users />
					Co-op
				</Pill>
			{/if}
			<!-- For a game that resets in a fixed timezone, not the player's own. -->
			{#if reset}
				<Pill title="New puzzle at {reset} your time">
					<History />
					<span>{reset}</span>
				</Pill>
			{/if}
			<!-- Lit once today's is played, plain while it ended yesterday and can
			     still be kept going. -->
			{#if streak}
				<Pill
					tone={streak.state === "live" ? "fire" : "quiet"}
					class={[
						launcher.streakUp.has(game.name) && "animate-streak-up",
					]}
					data-streak={streak.state}
				>
					<Flame />
					<span>{streak.days}</span>
				</Pill>
			{/if}
		</div>
		{#if launcher.editing}
			<span class="text-base text-muted">{HIDE_LABELS[level]}</span>
		{:else}
			<span class="inline-flex items-center gap-1 text-accent">
				{mine ? "Open" : "Play"}
				<ArrowRight
					class="size-4 transition-transform duration-150 group-hover/card:translate-x-[3px]"
				/>
			</span>
		{/if}
	</div>
	{#if mine}
		<!-- A big tilted ink stamp across the card's middle, over its buttons, which
		     still take clicks through it. The halo (::before) blurs and lightens the
		     text it covers so the ink reads; it's outside the stamp so the ink's mask
		     doesn't cut it, and feathered on every side. No mix-blend-mode on the
		     ink: it stops the halo's backdrop-filter from blurring. -->
		<div
			class={[
				"pointer-events-none absolute top-1/2 left-1/2 z-2 transform-[translate(-50%,-50%)_rotate(-8deg)]",
				"before:absolute before:-inset-3 before:bg-tint-surface/60 before:mask-y-from-[calc(100%-20px)] before:mask-x-from-[calc(100%-20px)] before:backdrop-blur-[1.5px]",
				launcher.justDone.has(game.name) &&
					"animate-stamp before:animate-fade-in",
			]}
		>
			<div
				class="flex flex-col items-center rounded-xl border-6 border-double border-done mask-(--ink-mask) px-5.5 pt-1.5 pb-[5px] leading-[1.05] font-extrabold tracking-[0.12em] whitespace-nowrap text-done uppercase opacity-85"
			>
				<b class="text-2xl">Cleared</b>
				<!-- A loss has no score to stamp. -->
				<span
					class="text-xl tracking-[0.08em] tabular-nums empty:hidden"
				>
					{score === "–" ? "---" : score}
				</span>
			</div>
		</div>
	{/if}
	{#if place !== undefined}
		<CardArt {place} />
	{/if}
</div>
