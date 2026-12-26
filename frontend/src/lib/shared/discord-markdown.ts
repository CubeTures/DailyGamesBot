// Renders announcement text as Discord would show it.

// Discord shortcodes the announcement templates use; any others show as typed.
import SHORTCODES from "./shortcodes.json";

const HTML_ESCAPES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;",
};

function escapeHtml(text: string): string {
	return text.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]!);
}

// Its markup's looks, by what Tailwind finds in this file.
const MENTION = "rounded-sm bg-accent-soft px-[3px] font-semibold text-accent";
const CODE = "rounded-sm bg-line px-1.5 py-px font-mono text-[0.9em]";
const LINK = "font-semibold text-accent hover:underline";
// Hidden, not just transparent, until it's revealed: emoji ignore `color`.
const SPOILER =
	"cursor-pointer rounded-sm box-decoration-clone bg-line-strong px-0.5 transition-colors duration-150 not-data-revealed:hover:bg-muted not-data-revealed:*:invisible data-revealed:cursor-auto data-revealed:bg-line";

function mention(name: string): string {
	return `<span class="${MENTION}">@${escapeHtml(name)}</span>`;
}

/**
 * The text as HTML, safe to put in the page: everything in it is escaped but
 * the markup made here. Only the subset announcements use: user and role
 * mentions, shortcodes, `code`, **bold**, __underline__, *italic*, _italic_,
 * ~~strike~~, ||spoilers||, [masked](https://links) and backslash escapes. A
 * spoiler is a button-like span that Announcement.svelte reveals.
 */
export function discordHtml(
	text: string,
	nameForId: (id: string) => string,
	nameForRole: (role: string) => string
): string {
	// Escaped characters are set aside so no rule below matches them.
	const escaped: string[] = [];
	text = text.replace(
		/\\([^\w\s])/g,
		(_, c: string) => `\uE000${escaped.push(c) - 1}\uE001`
	);
	// Links too, so their URLs aren't read as markdown or shortcodes; their
	// text still is. <> around a URL keeps Discord from previewing it.
	const links: string[] = [];
	text = text.replace(
		/\[([^\]\n]+)\]\((?:<(https?:\/\/[^\s<>]+)>|(https?:\/\/[^\s)]+))\)/g,
		(_, label: string, bracketed?: string, url?: string) =>
			`\uE002${links.push((bracketed ?? url)!) - 1}\uE003${label}\uE004`
	);
	return escapeHtml(text)
		.replace(/&lt;@!?(\d+)&gt;/g, (_, id: string) => mention(nameForId(id)))
		.replace(/&lt;@&amp;([\w-]+)&gt;/g, (_, role: string) =>
			mention(nameForRole(role))
		)
		.replace(
			/:([a-z0-9_+-]+):/g,
			(match, code: string) =>
				(SHORTCODES as Record<string, string>)[code] ?? match
		)
		.replace(/`([^`\n]+)`/g, `<code class="${CODE}">$1</code>`)
		.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
		.replace(/__([^_\n]+)__/g, "<u>$1</u>")
		.replace(
			/\*([^*\n]+)\*|\b_([^_\n]+)_\b/g,
			(_, starred?: string, underscored?: string) =>
				`<em>${starred ?? underscored}</em>`
		)
		.replace(/~~([^~\n]+)~~/g, "<s>$1</s>")
		.replace(
			/\|\|([\s\S]+?)\|\|/g,
			`<span class="${SPOILER}" data-spoiler role="button" tabindex="0" title="Reveal spoiler"><span>$1</span></span>`
		)
		.replace(
			/\uE002(\d+)\uE003([^\uE004]*)\uE004/g,
			(_, i: string, label: string) =>
				`<a href="${escapeHtml(links[+i] ?? "")}" class="${LINK}" target="_blank" rel="noopener">${label}</a>`
		)
		.replace(/\uE000(\d+)\uE001/g, (_, i: string) =>
			escapeHtml(escaped[+i] ?? "")
		);
}
