// Light showers under a bank of cloud, with frogs, ducklings, paper boats and rainbows on the cards and puddles below.
import {
	anim,
	at,
	box,
	corner,
	dot,
	line,
	oval,
	p,
	perch,
	strew,
	svg,
	type Month,
} from "../draw.ts";
import { leaf } from "../things.ts";

const cloud = (c: string) =>
	p(
		"M-34 10A11 11 0 0 1 -28 -10A17 17 0 0 1 4 -16A14 14 0 0 1 27 -8A9.500 9.500 0 0 1 32 10Z",
		c
	);

/** Drops gathering under a card, one of them falling. */
const drops = (i: number) =>
	[0, 11, 30]
		.map((x, k) =>
			at(
				x,
				1,
				k === i % 3
					? anim(
							"drip",
							p(
								"M0 0Q-3.500 5 -3 7A3 3 0 0 0 3 7Q3.500 5 0 0Z",
								"#6fa9d6"
							),
							i
						)
					: p("M-2.500 0Q-2 4 0 4Q2 4 2.500 0Z", "#6fa9d6")
			)
		)
		.join("");
const frog = () =>
	oval(-9, -3, 6, 3.5, "#6aa84f") +
	oval(9, -3, 6, 3.5, "#6aa84f") +
	p("M-11 0Q-13 -13 0 -13Q13 -13 11 0Z", "#82bf64") +
	oval(0, -3.5, 6.5, 3.5, "#cfe6b0") +
	dot(-5.5, -13, 3.8, "#82bf64") +
	dot(5.5, -13, 3.8, "#82bf64") +
	`<g class="a-blink">${dot(-5.5, -13.5, 1.7, "#2f3a26") + dot(5.5, -13.5, 1.7, "#2f3a26")}</g>` +
	line("M-4 -8Q0 -5.500 4 -8", "#4d7a38", 1.2);
const duckling = () =>
	p(
		"M-12 -6Q-15 -10 -13 -12Q-8 -9 -4 -10H4Q9 -8 8 -4Q7 0 0 0H-5Q-11 0 -12 -6Z",
		"#f8d552"
	) +
	dot(5, -14, 6, "#f8d552") +
	p("M10 -15L16 -13L10 -11Z", "#ef9a3c") +
	dot(7, -15.5, 1.1, "#333") +
	oval(-3, -5.5, 5, 2.8, "#eec13a");
const paperBoat = () =>
	p("M-15 -9H15L9 0H-9Z", "#fff", 'stroke="#aebfcc"') +
	p("M0 -22L10 -9H-10Z", "#f2f6f9", 'stroke="#aebfcc"') +
	line("M0 -22V-9", "#aebfcc", 1);
const puddle = (r: number) => oval(0, 0, r, 3.5, "#8fbbdc");
const seedling = () =>
	line("M0 1Q0 -7 1 -12", "#6da35c", 2) +
	at(1, -11, leaf("#8cc474"), 0.62, -62) +
	at(1, -11, leaf("#7ab562"), 0.62, 58);
/** Comes out from behind a cloud on the card's corner, and down its edge. */
const rainbow = () =>
	["#ef8a7f", "#f6c86a", "#9ccf8b", "#8fbfe6"]
		.map((c, i) =>
			line(
				`M${-48 + i * 4} 1A${44 - i * 4} ${36 - i * 4} 0 0 1 -4 ${-25 + i * 4 - 10}`,
				c,
				4,
				'style="stroke-linecap:butt"'
			)
		)
		.join("") + at(1, -16, cloud("var(--cloud)"), 0.52);

export default {
	strip: (w) => {
		const row = (c: string, seed: number, y: number, size: number) =>
			strew(w + 60, 128, seed, (x, i, r) =>
				at(
					x,
					y,
					anim(
						"float",
						`<g transform="scale(1 -1)">${cloud(c)}</g>`,
						r * 14
					),
					size + r * 0.6
				)
			);
		return svg(
			w,
			60,
			row("var(--cloud-far)", 9, 9, 1.3) + row("var(--cloud)", 27, 0, 1.2)
		);
	},
	symbol: () =>
		svg(
			96,
			88,
			anim(
				"sway",
				line("M48 12V74Q48 82 41 82Q35 82 35 76", "#8a6a50", 3.2) +
					p(
						"M10 46A38 36 0 0 1 86 46Q80 39 73.500 46Q67 39 60.500 46Q54 39 48 46Q42 39 35.500 46Q29 39 22.500 46Q16 39 10 46Z",
						"#f0b93f"
					) +
					p(
						"M35.500 46Q34 22 48 10Q62 22 60.500 46Q54 39 48 46Q42 39 35.500 46Z",
						"#f8d067"
					) +
					dot(48, 9, 2.3, "#8a6a50")
			)
		),
	footer: (w) =>
		svg(
			w,
			110,
			strew(w, 260, 4, (x, i, r) =>
				at(
					x + 60,
					92,
					oval(0, 0, 62 + r * 40, 9, "#8fb8d8", 'opacity=".55"') +
						[0, 1]
							.map(
								(k) =>
									`<ellipse class="a-ripple" style="animation-delay:${-r * 3 - k * 1.6}s" cx="${k * 28 - 14}" rx="22" ry="4.500" fill="none" stroke="#fff" stroke-width="1.300"/>`
							)
							.join("")
				)
			) +
				[0, 24]
					.map((dx) =>
						at(
							w / 2 + dx - 12,
							92,
							p("M-8 -32H6V-12Q16 -11 17 -3V0H-8Z", "#e2574c") +
								box(-9, -34, 16, 5, "#ee7a6d", 2) +
								box(-8, -2, 25, 3, "#b8423a", 1)
						)
					)
					.join("")
		),
	cards: {
		0: corner("right:3px;top:3px", rainbow()),
		4: perch(68, frog()),
		8: perch(66, puddle(24) + at(-2, -1, anim("bob", paperBoat()), 0.92)),
		10: corner("left:52%;bottom:0", drops(3)),
		12: perch(30, puddle(20) + at(0, -1, anim("bob", duckling(), 2), 0.95)),
		17: perch(72, seedling() + at(13, 0, seedling(), 0.75)),
		3: corner("left:58%;bottom:0", drops(1)),
		7: perch(74, seedling() + at(-12, 0, seedling(), 0.8)),
		14: perch(28, frog()),
		15: corner("right:3px;top:3px", rainbow()),
	},
	particles: () => ({ kind: "rain", n: 55 }),
} satisfies Month;
