import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// The launcher's own server (DGB_LAUNCHER_PORT), which `npm run dev` asks for
// everything that isn't a page's code; see src/hooks.server.ts.
const launcher = `http://127.0.0.1:${process.env.DGB_LAUNCHER_PORT || 8090}`;
// Shared with the capture script, so it lives with the games; see
// src/lib/shared/game-day.ts.
const gameDay = fileURLToPath(
	new URL("../src/games/game_day.js", import.meta.url)
);

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			adapter: adapter(),
			// Pages are also sent for paths below their own, such as /stats/.
			paths: { relative: false },
			// A new version is picked up by reloading; there's nothing to poll.
			version: { pollInterval: 0 },
		}),
	],
	server: {
		proxy: { "/api": launcher, "/join": launcher },
		fs: { allow: [gameDay] },
	},
	test: { include: ["src/**/*.test.ts"] },
});
