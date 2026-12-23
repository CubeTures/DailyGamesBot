// Only for `npm run dev`: the pages are served as files otherwise. Fills a
// page in with what the launcher's own server (`python3 -m src.proxy`) put in
// its copy, so a /play link opened on Vite's port works like the real one.
import { dev } from "$app/env";
import type { Handle } from "@sveltejs/kit/hooks";

const LAUNCHER = `http://127.0.0.1:${process.env.DGB_LAUNCHER_PORT || 8090}`;
const PLACEHOLDER = "<!--DGB_BOOT-->";

export const handle: Handle = async ({ event, resolve }) => {
	if (!dev) return resolve(event);
	const { pathname, search } = event.url;
	const theirs = await fetch(LAUNCHER + pathname + search, {
		headers: { cookie: event.request.headers.get("cookie") ?? "" },
	});
	// The page saying to run /play, or that there's no such page.
	if (!theirs.ok) return new Response(theirs.body, theirs);
	const boot =
		/<meta name="dgb-token".*?<\/script>/s.exec(await theirs.text())?.[0] ??
		"";
	const response = await resolve(event, {
		// A function, as a "$" in a string would mean something. The comment
		// stays, as SvelteKit warns of any that go.
		transformPageChunk: ({ html }) =>
			html.replace(PLACEHOLDER, () => PLACEHOLDER + boot),
	});
	const cookie = theirs.headers.get("set-cookie");
	if (cookie) response.headers.append("set-cookie", cookie);
	return response;
};
