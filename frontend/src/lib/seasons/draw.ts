// What the months are drawn with: each function gives a piece of SVG. The
// strings end up as innerHTML (art.ts), so nothing a player or a game is
// called may go in one.

import type { Particles } from "./particles/spec.ts";

/** What's on a card. It's drawn around the point that `where`, as CSS, puts it at. */
export interface Ornament {
	where: string;
	art: string;
}

/** A month's look. What's drawn to the page's width is given it in px. */
export interface Month {
	/** Hangs from the top edge of the page, behind the title. */
	strip: (width: number) => string;
	/** In px, if it hangs lower than most. */
	stripHeight?: number;
	/** By the title. */
	symbol: () => string;
	/** A flat scene along the bottom of the page. */
	footer: (width: number) => string;
	/** On the edges of about half the cards, by place (places.ts). */
	cards: Record<number, Ornament>;
	/** Drawn along the whole top edge of some more. */
	caps?: { places: number[]; draw: (width: number, place: number) => string };
	/** Behind the page, all over it. */
	particles: (dark: boolean) => Particles;
}

/** As high as a strip is, unless it says. */
export const STRIP_HEIGHT = 60;
export const FOOTER_HEIGHT = 110;

export const svg = (w: number, h: number, inner: string) =>
	`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
export const at = (x: number, y: number, inner: string, scale = 1, turn = 0) =>
	`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${inner}</g>`;
/** A filled path. */
export const p = (d: string, fill: string, more = "") =>
	`<path d="${d}" fill="${fill}" ${more}/>`;
export const line = (d: string, color: string, width = 1.5, more = "") =>
	`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const dot = (x: number, y: number, r: number, fill: string, more = "") =>
	`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
export const oval = (
	x: number,
	y: number,
	rx: number,
	ry: number,
	fill: string,
	more = ""
) =>
	`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
export const box = (
	x: number,
	y: number,
	w: number,
	h: number,
	fill: string,
	r = 0,
	more = ""
) =>
	`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
export const range = (n: number, f: (i: number) => string) =>
	Array.from({ length: n }, (_, i) => f(i)).join("");
/** Moves `inner` by the class a-`name` of seasons.css, `delay` seconds in. */
export const anim = (name: string, inner: string, delay = 0) =>
	`<g class="a-${name}" style="animation-delay:${-delay}s">${inner}</g>`;

/** Random numbers from 0 to 1, but the same on every visit. */
export const dice = (seed: number) => () =>
	((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/** Smoke, steam and string: a shade off the page. */
export const mist =
	"color-mix(in oklab, var(--color-muted) 34%, var(--color-page))";

/** A strip of `thing`s hung along a cord, `per` to each swag `span` wide. */
export const swags = (
	w: number,
	span: number,
	sag: number,
	per: number,
	color: string,
	thing: (i: number) => string
) => {
	let cord = "M0 2",
		things = "";
	for (let x = 0, i = 0; x < w; x += span) {
		cord += `Q${x + span / 2} ${2 + sag * 2} ${x + span} 2`;
		for (let k = 0; k < per; k++, i++) {
			const t = (k + 0.5) / per;
			things += at(
				x + span * t,
				2 + 4 * sag * t * (1 - t),
				thing(i),
				1,
				(t - 0.5) * -14
			);
		}
	}
	return svg(w, STRIP_HEIGHT, line(cord, color, 1.3) + things);
};

/** A footer of hills `h` high, with things standing on them. They go on past the
    page's edge: when that's between two pixels, what's behind them would show. */
export const ground = (w: number, h: number, color: string, things: string) =>
	svg(
		w,
		FOOTER_HEIGHT,
		things +
			p(
				`M0 130V${110 - h}Q${w * 0.2} ${98 - h} ${w * 0.45} ${108 - h}T${w} ${104 - h}V130Z`,
				color
			)
	);

/** Things scattered along the width, about `gap` apart. `f` also gets a random
    number from 0 to 1 to vary them by. */
export const strew = (
	w: number,
	gap: number,
	seed: number,
	f: (x: number, i: number, r: number) => string
) => {
	const roll = dice(seed);
	return range(Math.ceil(w / gap), (i) =>
		f(i * gap + roll() * gap * 0.8, i, roll())
	);
};

/** Stands on a card's top edge, at `share` percent of its width. */
export const perch = (share: number, inner: string): Ornament =>
	corner(`left:${share}%;top:0`, inner);
export const corner = (where: string, inner: string): Ornament => ({
	where,
	art: svg(1, 1, inner),
});
