// Tints everything showing a game with its icon's dominant color.
import type { Game } from "./boot.ts";

const SIZE = 32;

/** Hue in sixths of a turn, [0, 6). */
function hue(
	r: number,
	g: number,
	b: number,
	max: number,
	chroma: number
): number {
	const h =
		max === r
			? (g - b) / chroma
			: max === g
				? 2 + (b - r) / chroma
				: 4 + (r - g) / chroma;
	return (h + 6) % 6;
}

// The icon is drawn small, its opaque and not-too-grey pixels are binned by
// hue (weighted by saturation), and the heaviest bin's pixels are averaged.
// Returns a CSS hsl() color, or null for a grey icon.
function dominant(img: HTMLImageElement): string | null {
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = SIZE;
	const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
	ctx.drawImage(img, 0, 0, SIZE, SIZE);
	const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
	const bins = Array.from({ length: 12 }, () => ({
		weight: 0,
		r: 0,
		g: 0,
		b: 0,
	}));
	for (let i = 0; i < data.length; i += 4) {
		const [r, g, b, alpha] = data.subarray(i, i + 4) as unknown as [
			number,
			number,
			number,
			number,
		];
		if (alpha < 128) continue;
		const max = Math.max(r, g, b);
		const chroma = max - Math.min(r, g, b);
		if (chroma < 40 || max < 40) continue;
		const bin = bins[Math.floor(hue(r, g, b, max, chroma) * 2)]!;
		const weight = chroma / max;
		bin.weight += weight;
		bin.r += r * weight;
		bin.g += g * weight;
		bin.b += b * weight;
	}
	const best = bins.reduce((a, c) => (c.weight > a.weight ? c : a));
	return best.weight
		? toHsl(
				best.r / best.weight,
				best.g / best.weight,
				best.b / best.weight
			)
		: null;
}

// Keeps the hue and saturation but fixes the lightness, so pale and dark
// icons tint equally.
function toHsl(r: number, g: number, b: number): string {
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const chroma = max - min;
	const sat = chroma / (255 - Math.abs(max + min - 255));
	return `hsl(${Math.round(hue(r, g, b, max, chroma) * 60)} ${Math.round(sat * 100)}% 50%)`;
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
