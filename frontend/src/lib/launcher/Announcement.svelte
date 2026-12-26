<script lang="ts">
	import { discordHtml } from "#lib/shared/discord-markdown.ts";
	import { getLauncher, gameNamed } from "./launcher.svelte.ts";
	import type { Result } from "./results.ts";

	let { result }: { result: Result } = $props();

	const launcher = getLauncher();
	const html = $derived(
		discordHtml(
			result.announcement ?? "",
			(id) => launcher.mentionName(result, id),
			(role) => gameNamed(role).title
		)
	);

	// Spoilers reveal on a click or Enter or Space, as in Discord.
	function spoilers(message: HTMLElement): () => void {
		const reveal = (e: Event) => {
			const spoiler = (e.target as Element).closest<HTMLElement>(
				"[data-spoiler]:not([data-revealed])"
			);
			if (
				!spoiler ||
				(e instanceof KeyboardEvent &&
					e.key !== "Enter" &&
					e.key !== " ")
			)
				return;
			e.preventDefault();
			spoiler.dataset.revealed = "";
			for (const name of ["role", "tabindex", "title"])
				spoiler.removeAttribute(name);
		};
		message.addEventListener("click", reveal);
		message.addEventListener("keydown", reveal);
		return () => {
			message.removeEventListener("click", reveal);
			message.removeEventListener("keydown", reveal);
		};
	}
</script>

<!-- discordHtml() escapes everything in the text. -->
<div
	class="rounded-xl bg-tint-pill px-3.5 py-3 wrap-anywhere whitespace-pre-wrap"
	{@attach spoilers}
>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html html}
</div>
