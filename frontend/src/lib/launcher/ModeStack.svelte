<!--
@component
A game's modes as a stack of cards or scoreboards: the mode showing on top, the
next one peeking out behind, the rest hidden. However many modes there are, the
stack is two deep: switching quietly makes the one behind the mode picked, then
shuffles the front one behind it.

Ways to switch: the pill (ModePill; the mode showing goes on to the next), a
click on the item peeking out behind, the arrow keys on the pill, and dragging
the front item away.
-->
<script
	lang="ts"
	module
>
	/** What an item puts on its outermost element. */
	export interface StackItem {
		"data-depth": "0" | "1" | "none";
		"aria-hidden": boolean;
		class: { dragging: boolean; flying: boolean };
	}
</script>

<script lang="ts">
	import { flushSync, onMount, type Snippet } from "svelte";
	import { prefersReducedMotion } from "svelte/motion";
	import { getLauncher } from "./launcher.svelte.ts";

	interface Props {
		/** The game the others are modes of. */
		group: string;
		/** Every item in the stack, by its game. */
		games: string[];
		/** Those to show, in order: with one it's a plain card, with none nothing. */
		modes: string[];
		draggable?: boolean;
		item: Snippet<[game: string, attributes: StackItem]>;
	}
	let { group, games, modes, draggable = true, item }: Props = $props();

	const launcher = getLauncher();
	let stack: HTMLElement;

	const stacked = $derived(modes.length > 1);
	const front = $derived(launcher.top(group, modes));
	// While shuffling, what's behind isn't yet the mode after the front one.
	let shuffled = $state<string | null>(null);
	const behind = $derived(
		!stacked
			? null
			: shuffled && shuffled !== front && modes.includes(shuffled)
				? shuffled
				: after(1)
	);

	/** The mode `step` places on from the front one. */
	function after(step: 1 | -1): string {
		return modes[
			(modes.indexOf(front!) + step + modes.length) % modes.length
		]!;
	}

	function element(game: string | undefined): HTMLElement | undefined {
		return [...stack.children].find(
			(node): node is HTMLElement =>
				node instanceof HTMLElement && node.dataset.game === game
		);
	}

	// ---------- Shuffling ----------

	let flying = $state<string | null>(null);
	let animation: Animation | null = null;

	function settle(leaving: HTMLElement): void {
		animation = null;
		flying = null;
		leaving.style.transition = "";
	}

	function shuffle(game: string, direction: 1 | -1): (() => void) | null {
		const leaving = element(front);
		const coming = element(game);
		if (!modes.includes(game) || !leaving || !coming || leaving === coming)
			return null;
		const hasFocus = stack.contains(
			document.activeElement?.closest(".mode") ?? null
		);
		// Focus follows a switch made from the pill.
		const focus = () => {
			if (!hasFocus) return;
			coming
				.querySelector<HTMLElement>('.mode[aria-selected="true"]')
				?.focus({
					preventScroll: true,
				});
		};
		const start = getComputedStyle(leaving).transform;
		animation?.cancel();
		shuffled = null;
		dragging = null;
		leaving.style.transform = "";
		if (prefersReducedMotion.current) return focus;

		// Set dressing: whatever was behind becomes the mode picked.
		if (coming.dataset.depth !== "1") {
			coming.style.transition = "none";
			shuffled = game;
			flushSync();
			void coming.offsetWidth;
			coming.style.transition = "";
		}
		leaving.style.transition = "none";
		shuffled = front!;
		flying = front!;
		return () => {
			const end = getComputedStyle(leaving).transform;
			const out = `translate(${-direction * 70}%, -18px) rotate(${-direction * 10}deg)`;
			const flight = leaving.animate(
				[
					{
						transform: start,
						zIndex: 3,
						easing: "cubic-bezier(0.3, 0.6, 0.35, 1)",
					},
					{ transform: out, zIndex: 3, offset: 0.44 },
					{
						transform: out,
						zIndex: 0,
						offset: 0.45,
						easing: "cubic-bezier(0.25, 0.9, 0.3, 1.05)",
					},
					{ transform: end, zIndex: 0 },
				],
				{ duration: 620 }
			);
			animation = flight;
			flight.onfinish = () => {
				if (animation !== flight) return;
				settle(leaving);
				shuffled = null;
			};
			focus();
		};
	}

	onMount(() => {
		const shuffler = { group, shuffle };
		launcher.stacks.add(shuffler);
		return () => launcher.stacks.delete(shuffler);
	});

	// ---------- Switching ----------

	// Before anything in an item hears of it.
	function onclickcapture(e: MouseEvent): void {
		if (!stacked || !(e.target instanceof Element)) return;
		const pick = (game: string) => {
			stop(e);
			launcher.pickMode(group, game, 1);
		};
		if (dragged) return stop(e);
		const depth =
			e.target.closest<HTMLElement>("[data-depth]")?.dataset.depth;
		if (depth === "1") return pick(after(1));
		const mode = e.target.closest<HTMLElement>(".mode")?.dataset.mode;
		if (mode) pick(mode === front ? after(1) : mode);
	}

	function stop(e: Event): void {
		e.preventDefault();
		e.stopPropagation();
	}

	function onkeydown(e: KeyboardEvent): void {
		if (
			!stacked ||
			!(e.target instanceof Element) ||
			!e.target.closest(".modes")
		)
			return;
		const step =
			e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : null;
		if (!step) return;
		e.preventDefault();
		launcher.pickMode(group, after(step), step);
	}

	// ---------- Dragging ----------

	let drag: {
		node: HTMLElement;
		pointer: number;
		x: number;
		dx: number;
	} | null = null;
	let dragging = $state<string | null>(null);
	// Set until the click that ends a drag has come.
	let dragged = false;

	function onpointerdown(e: PointerEvent): void {
		if (
			!stacked ||
			!draggable ||
			e.button !== 0 ||
			!(e.target instanceof Element)
		)
			return;
		const node = e.target.closest<HTMLElement>("[data-depth='0']");
		if (!node || e.target.closest(".modes, .ping, .icon-btn")) return;
		drag = { node, pointer: e.pointerId, x: e.clientX, dx: 0 };
	}

	function onpointermove(e: PointerEvent): void {
		if (e.pointerId !== drag?.pointer) return;
		const { node, x } = drag;
		const dx = (drag.dx = e.clientX - x);
		if (!dragging && Math.abs(dx) > 6) {
			dragging = front!;
			try {
				node.setPointerCapture(e.pointerId);
			} catch {
				// Drags without it.
			}
		}
		if (dragging) {
			node.style.transform = `translate(${dx}px, ${-Math.abs(dx) * 0.06}px) rotate(${dx / 28}deg)`;
		}
	}

	function onpointerend(e: PointerEvent): void {
		if (e.pointerId !== drag?.pointer) return;
		const { node, dx } = drag;
		drag = null;
		if (!dragging) return;
		dragged = true;
		setTimeout(() => (dragged = false), 0);
		if (Math.abs(dx) > Math.min(90, node.offsetWidth * 0.25)) {
			// Like the arrow keys: thrown left brings up the next mode, right
			// the one before.
			const step = dx < 0 ? 1 : -1;
			launcher.pickMode(group, after(step), step);
		} else {
			dragging = null;
			node.style.transform = "";
		}
	}
</script>

<svelte:window
	{onpointermove}
	onpointerup={onpointerend}
	onpointercancel={onpointerend}
/>

<!-- Its items hold the controls; this only hears of what happens to them. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={stack}
	class={["stack", { stacked }]}
	data-group={group}
	hidden={!modes.length}
	{onclickcapture}
	{onkeydown}
	{onpointerdown}
	ondragstart={(e) => stacked && e.preventDefault()}
>
	{#each games as game (game)}
		{@render item(game, {
			"data-depth": game === front ? "0" : game === behind ? "1" : "none",
			"aria-hidden": game !== front,
			class: { dragging: game === dragging, flying: game === flying },
		})}
	{/each}
</div>
