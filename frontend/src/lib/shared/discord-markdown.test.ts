import { expect, test } from "vitest";
import { discordHtml } from "./discord-markdown.ts";

/** Without its looks. */
const render = (text: string) =>
	discordHtml(
		text,
		(id) => `<${id}>`,
		(role) => role.toUpperCase()
	).replace(/ class="[^"]*"/g, "");

test("escapes everything that comes from outside", () => {
	const evil = `<img src=x onerror="alert('1')">&`;
	const safe =
		"&lt;img src=x onerror=&quot;alert(&#39;1&#39;)&quot;&gt;&amp;";
	expect(render(evil)).toBe(safe);
	expect(render(`**${evil}**`)).toBe(`<strong>${safe}</strong>`);
	expect(render("<@12>")).toBe("<span>@&lt;12&gt;</span>");
	expect(render('[x](https://a.b/"onclick=1)')).toContain(
		'href="https://a.b/&quot;onclick=1"'
	);
	expect(render("[x](javascript:alert(1))")).not.toContain("<a");
});

test("writes what announcements use", () => {
	expect(render("<@&wordle> :fire: 3")).toBe("<span>@WORDLE</span> 🔥 3");
	expect(render(":no_such_code:")).toBe(":no_such_code:");
	expect(render("*a* _b_ __c__ ~~d~~ `e`")).toBe(
		"<em>a</em> <em>b</em> <u>c</u> <s>d</s> <code>e</code>"
	);
	expect(render("||secret||")).toMatch(/data-spoiler.*<span>secret<\/span>/);
});

test("leaves escaped characters and links alone", () => {
	expect(render("\\*a\\* 1\\. \\<")).toBe("*a* 1. &lt;");
	expect(render("[**a**](<https://a.b/_c_:fire:>)")).toBe(
		'<a href="https://a.b/_c_:fire:" target="_blank" rel="noopener"><strong>a</strong></a>'
	);
});
