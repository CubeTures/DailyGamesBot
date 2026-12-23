// Tints everything showing a game with its icon's dominant color.
import { getPaletteSync, type Color } from "colorthief";
import type { Game } from "./boot.ts";

/** How much of a palette's color there is, more so the more vivid; none if it's nearly grey. */
function weight(color: Color): number {
	const { r, g, b } = color.rgb();
	const max = Math.max(r, g, b);
	const chroma = max - Math.min(r, g, b);
	return chroma < 40 ? 0 : (color.population * chroma) / max;
}

// Returns a CSS hsl() color, or null for a grey icon. It has the color's hue
// and saturation but a fixed lightness, so pale and dark icons tint equally.
function dominant(img: HTMLImageElement): string | null {
	const palette = getPaletteSync(img, { colorCount: 20, quality: 1 }) ?? [];
	const best = palette
		.filter(weight)
		.sort((a, b) => weight(b) - weight(a))[0];
	if (!best) return null;
	const { h, s } = best.hsl();
	return `hsl(${h} ${s}% 50%)`;
}

/**
 * Gives every element with a game's data-game a --tint, those added later
 * included. The CSS mixes it into their surfaces, so it stays muted in
 * either theme.
 */
export function tintGames(games: Game[]): void {
	const rules = document.head.appendChild(document.createElement("style"));
	for (const { name, icon } of games) {
		if (!icon) continue;
		const img = new Image();
		img.addEventListener("load", () => {
			try {
				const color = dominant(img);
				if (color)
					rules.append(
						`[data-game="${name}"] { --tint: ${color}; }\n`
					);
			} catch {
				// Leave it untinted.
			}
		});
		img.src = icon;
	}
}
