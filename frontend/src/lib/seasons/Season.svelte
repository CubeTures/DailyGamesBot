<!-- @component Dresses the page in it for the month: its colors and particles, and
     with `scenery` the week's light, a strip along the top and a scene along the bottom.
     (SeasonSymbol.svelte is placed by the page.) -->
<script lang="ts">
	import type { Snippet } from "svelte";
	import { MediaQuery } from "svelte/reactivity";
	import Art from "./Art.svelte";
	import { FOOTER_HEIGHT, STRIP_HEIGHT } from "./draw.ts";
	import SeasonSwitcher from "./SeasonSwitcher.svelte";
	import Particles from "./Particles.svelte";
	import WeekLight from "#lib/week/WeekLight.svelte";
	import { getSeason } from "./season.svelte.ts";
	import "./seasons.css";

	let {
		scenery = false,
		children,
	}: { scenery?: boolean; children: Snippet } = $props();

	const season = getSeason();
	const dark = new MediaQuery("prefers-color-scheme: dark");
	const particles = $derived(season.art?.particles(dark.current));
	// In px, without a scrollbar. The art is redrawn when it changes, but not
	// with the height: a phone's changes as its toolbar hides.
	let width = $state(0);
	const zoom = $derived(width > 600 ? 1 : 0.72);

	// Before the page is drawn, so it doesn't flash its usual color.
	$effect.pre(() => {
		document.documentElement.dataset.month = season.month;
		return () => delete document.documentElement.dataset.month;
	});
</script>

<!-- Isolated, so what's behind the page's content is still above its color. The
     padding is room for the strip and the scene, beyond what Page.svelte leaves. -->
<div
	class={[
		"relative isolate min-h-dvh",
		scenery && "pt-6 pb-[86px] max-sm:pt-7 max-sm:pb-[102px]",
	]}
	bind:clientWidth={width}
>
	<div
		class="season-wash absolute inset-x-0 top-0 -z-2 h-[460px]"
		aria-hidden="true"
	></div>
	{#if scenery}<WeekLight />{/if}
	{#if particles}<Particles {particles} />{/if}
	{#if scenery && season.art && width}
		<Art
			part="strip"
			class="absolute inset-x-0 top-0 -z-1 overflow-clip"
			style="zoom: {zoom}; height: {season.art.stripHeight ??
				STRIP_HEIGHT}px"
			drawing={season.art.strip(Math.ceil(width / zoom))}
		/>
		<Art
			part="footer"
			class="absolute inset-x-0 bottom-0 -z-1 overflow-hidden"
			style="height: {FOOTER_HEIGHT}px"
			drawing={season.art.footer(width)}
		/>
	{/if}
	{@render children()}
	{#if import.meta.env.DEV}<SeasonSwitcher />{/if}
</div>
