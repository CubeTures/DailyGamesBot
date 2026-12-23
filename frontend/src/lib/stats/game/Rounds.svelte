<!-- @component How often each round is passed, by the subject and by everyone else. -->
<script lang="ts">
	import { getStats } from "../stats.svelte.ts";
	import { signed } from "../text.ts";

	interface Props {
		rounds: { name: string; me: number; all: number }[];
		subject: string;
	}
	let { rounds, subject }: Props = $props();

	const stats = getStats();
</script>

<div class="rounds">
	{#each rounds as { name, me, all } (name)}
		<div data-tip="{stats.nameOf(subject)} {me}%, everyone else {all}%">
			<span>{name}</span>
			<span class="track">
				<b style:left="{all}%"></b><b
					class="mine"
					style:left="{me}%"
				></b>
			</span>
			<b>{me}%</b>
			<small class={{ up: me > all, down: me < all }}>
				{me === all ? "even" : signed(me - all)}
			</small>
		</div>
	{/each}
</div>
