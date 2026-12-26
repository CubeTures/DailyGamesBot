<script lang="ts">
	import "./layout.css";
	import { boot } from "#lib/shared/boot.ts";
	import { tintGames } from "#lib/shared/icon-color.ts";

	let { children } = $props();

	tintGames(Object.values(boot.games));
</script>

{@render children()}
