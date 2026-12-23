<script lang="ts">
	import '#lib/styles/components.css';
	import { boot } from '#lib/shared/boot.ts';
	import { tintGames } from '#lib/shared/icon-color.ts';

	let { children } = $props();

	tintGames(Object.values(boot.games));
</script>

{@render children()}
