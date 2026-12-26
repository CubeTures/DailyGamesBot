// Light showers under a bank of cloud, with frogs, ducklings, paper boats and rainbows on the cards and puddles below.
import {
	anim,
	at,
	box,
	corner,
	dot,
	ground,
	line,
	oval,
	p,
	perch,
	strew,
	svg,
	type Month,
} from "../draw.ts";
import { blade, blush, eye, grass, leaf } from "../things.ts";

const CLOUD =
	"M-34 10A11 11 0 0 1 -28 -10A17 17 0 0 1 4 -16A14 14 0 0 1 27 -8A9.500 9.500 0 0 1 32 10Z";
const cloud = (c: string) => p(CLOUD, c);
/** One that's lit from above, with an edge to stand out on a card. */
const puff = () =>
	p(CLOUD, "var(--cloud)", 'stroke="var(--cloud-edge)" stroke-width="1.6"') +
	p(
		"M-34 10A11 11 0 0 1 -39 5Q-26 8 -14 3Q-2 9 10 3Q22 8 36 3A9.500 9.500 0 0 1 32 10Z",
		"var(--cloud-edge)",
		'opacity=".55"'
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
								"M0 0Q-3.700 5 -3.200 7.500A3.200 3.200 0 0 0 3.200 7.500Q3.700 5 0 0Z",
								"#6fa9d6"
							) +
								line(
									"M-1.300 6.500Q-1.500 8 -0.500 8.900",
									"#fffc",
									1
								),
							i
						)
					: p(
							"M-3.500 0Q-1.800 0.800 -1.800 2.800A1.800 1.800 0 0 0 1.800 2.800Q1.800 0.800 3.500 0Z",
							"#6fa9d6"
						) + dot(-0.5, 2.5, 0.6, "#fffc")
			)
		)
		.join("");
const frog = () =>
	[-1, 1]
		.map(
			(s) =>
				`<g transform="scale(${s} 1)">${
					p(
						"M6 0C6 -7 11 -10 14.500 -6.500C17 -3.500 15.500 0 13 0Z",
						"#5f9c47"
					) +
					line("M13 -0.300H17M13 -0.600L16.500 -2", "#5f9c47", 1.6)
				}</g>`
		)
		.join("") +
	p("M-11 0C-13 -5 -12.500 -14 0 -14C12.500 -14 13 -5 11 0Z", "#86c467") +
	p(
		"M4 -13.700C12.500 -12.500 13 -5 11 0H6C9 -5 9 -10 4 -13.700Z",
		"#0000001a"
	) +
	oval(0, -2.5, 6.5, 3, "#d9ecba") +
	dot(-5.8, -14, 4, "#86c467") +
	dot(5.8, -14, 4, "#86c467") +
	dot(-5.8, -14.3, 2.9, "#fffef2") +
	dot(5.8, -14.3, 2.9, "#fffef2") +
	`<g class="a-blink">${eye(-5.4, -14.2, 1.9) + eye(5.4, -14.2, 1.9)}</g>` +
	line("M-5.500 -8.500Q0 -4.500 5.500 -8.500", "#4d7a38", 1.2) +
	line("M-1.200 -10.800V-10.700M1.200 -10.800V-10.700", "#4d7a38", 0.9) +
	blush(-8.3, -8.3) +
	blush(8.3, -8.3) +
	[-6, 6]
		.map((x) =>
			line(
				`M${x} -3.500V-0.500M${x} -0.600L${x - 2.2} 0.300M${x} -0.600V0.500M${x} -0.600L${x + 2.2} 0.300`,
				"#6fae52",
				1.5
			)
		)
		.join("");
const duckling = () =>
	p(
		"M-13 -5C-15 -9 -15.500 -12 -14 -13.500Q-10 -9.500 -4 -10.500H4C9.500 -10 10 -4 7 -1.500Q5 0 0 0H-5C-10 0 -12 -2 -13 -5Z",
		"#f9d957"
	) +
	p(
		"M-12.500 -4C-8 -1.500 2 -1.500 8.800 -5Q8.500 0 0 0H-5C-9.500 0 -11.500 -1.500 -12.500 -4Z",
		"#e9bb35"
	) +
	dot(5, -14.5, 6.3, "#f9d957") +
	line(
		"M3.500 -20.500Q3 -23 1 -23.500M5 -20.700Q5.500 -22.800 4.500 -24",
		"#f0c53f",
		1.3
	) +
	p(
		"M10 -16.500Q14 -16.700 16.500 -14.500Q14 -13 10.500 -13.300Z",
		"#f2a144"
	) +
	p("M10.500 -13.300Q13 -13 14.800 -13.500Q13 -11 10 -11.700Z", "#d9822b") +
	eye(7.3, -16, 1.5) +
	blush(6, -12) +
	p(
		"M-8 -7.500C-4 -10 2 -9 3 -6.500C2 -3 -4 -2.300 -6.500 -3.800L-9.500 -4.300Q-8.500 -5.500 -8 -7.500Z",
		"#eec13a"
	) +
	line("M-4.500 -5.500Q-2 -4.700 0 -6", "#d9a92a", 0.9);
const paperBoat = () =>
	p("M0 -23L11 -9H-11Z", "#fff", 'stroke="#a9bbc9"') +
	p("M0 -23L11 -9H0Z", "#dbe5ec") +
	p("M-16 -10L0 -7L16 -10L9.500 0H-9.500Z", "#fff", 'stroke="#a9bbc9"') +
	p("M0 -7L16 -10L9.500 0H3Z", "#e6edf2") +
	line("M-16 -10L0 -7L16 -10M0 -7L-4 0M0 -23V-9", "#a9bbc9", 0.8);
const puddle = (r: number) =>
	oval(0, 0, r, 3.5, "#8fbbdc") +
	oval(-r * 0.1, -0.5, r * 0.78, 2.1, "#a9cde8") +
	line(`M${-r * 0.7} -0.500Q${-r * 0.5} -2 ${-r * 0.2} -2.100`, "#fffb", 0.9);
const seedling = () =>
	oval(0, 0.2, 5, 1.6, "#a5805d") +
	line("M0 0Q0 -7 1 -12", "#6da35c", 2) +
	at(1, -11, leaf("#93cb7a"), 0.66, -62) +
	at(1, -11, leaf("#7ab562"), 0.66, 58);
/** Rain boots, side by side. */
const boot = () =>
	p(
		"M-8 -33Q-1 -35.500 6 -33L6.500 -13C8 -11 16 -11.500 17.500 -5Q18 -2 17 -1H-8.500Q-7.500 -16 -8 -33Z",
		"#e55d52"
	) +
	p(
		"M1 -34.300L6 -33L6.500 -13C8 -11 16 -11.500 17.500 -5L17 -1H9C11 -7 3 -8 2 -13Z",
		"#0000001a"
	) +
	line("M-5 -28V-9", "#fff7", 1.8) +
	line("M9 -8Q12 -7.500 13.500 -5.500", "#fff7", 1.6) +
	box(-9.5, -35.5, 17, 5.5, "#f3887b", 2.7) +
	p(
		"M-9.500 -3H18.500Q19 0.500 17 0.500H3L2 -0.500H-1L-2 0.500H-8Q-9.700 0.500 -9.500 -3Z",
		"#a93a33"
	);
const tulip = (c: string, d: string) =>
	line("M0 1V-18", "#6da35c", 2) +
	blade(-1, -7, -12, "#7fb56c", 1.8) +
	blade(1, 7, -14, "#7fb56c", 1.8) +
	p(
		"M0 -16C-6 -16 -8 -21 -6.500 -28L-3 -24.500L0 -29L3 -24.500L6.500 -28C8 -21 6 -16 0 -16Z",
		c
	) +
	p("M0 -16C-4 -18 -4 -24 0 -29C4 -24 4 -18 0 -16Z", d);
/** Comes out from behind a cloud on the card's corner, and down its edge. */
const rainbow = () =>
	["#ee8379", "#f5ad63", "#f7d978", "#9ed08c", "#86bce6", "#b49ddc"]
		.map((c, i) => {
			// Each a little wider than its band, so that no gap shows between.
			const r = 32 - i * 3;
			return line(
				`M${-17 - r} -1V-3A${r} ${r} 0 0 1 ${-17 + r} -3V-1`,
				c,
				3.3
			);
		})
		.join("") +
	at(-41, -1, puff(), 0.33) +
	at(8, -2, puff(), 0.4);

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
				line("M48 12V74", "#b9c3cb", 2.4) +
					line("M48 66V74Q48 82 41 82Q35 82 35 76", "#8a5f42", 4) +
					line("M46.900 67V74Q46.500 79 43 80.500", "#b98a68", 1.1) +
					p(
						"M10 46A38 36 0 0 1 86 46Q80 39 73.500 46Q67 39 60.500 46Q54 39 48 46Q42 39 35.500 46Q29 39 22.500 46Q16 39 10 46Z",
						"#f0b93f"
					) +
					p(
						"M35.500 46Q34 22 48 10Q62 22 60.500 46Q54 39 48 46Q42 39 35.500 46Z",
						"#f9d674"
					) +
					p(
						"M48 10A38 36 0 0 1 86 46Q80 39 73.500 46Q73 22 48 10Z",
						"#dfa02c"
					) +
					line("M22.500 46Q24 24 48 10", "#d99a2a", 0.9) +
					line(
						"M35.500 46Q34 22 48 10Q62 22 60.500 46",
						"#e0a63a",
						0.9
					) +
					line("M16 34Q20 22 30 16", "#fff8", 2.4) +
					p(
						"M46.300 11Q46.500 5 48 3.500Q49.500 5 49.700 11Z",
						"#8a6a50"
					)
			)
		),
	footer: (w) => {
		const small = w < 600;
		const pools = strew(w, small ? 230 : 260, 4, (x, i, r) =>
			at(
				x + 60,
				98,
				oval(0, 0, 50 + r * 34, 7.5, "#7fae8a") +
					oval(0, 0.8, 47 + r * 34, 6.4, "#9cc6e2") +
					oval(-6, -0.4, 32 + r * 26, 3.6, "#b4d6ec") +
					[0, 1]
						.map(
							(k) =>
								`<ellipse class="a-ripple" style="animation-delay:${-r * 3 - k * 1.6}s" cx="${k * 28 - 14}" cy="0.500" rx="20" ry="3.800" fill="none" stroke="#fff" stroke-width="1.300"/>`
						)
						.join("") +
					(i % 2
						? at(16, 0, anim("bob", duckling(), r * 3), 0.9)
						: "")
			)
		);
		const clear = (x: number) => Math.abs(x - w / 2) > 34;
		return ground(
			w,
			18,
			"#a3c795",
			strew(w, small ? 44 : 38, 31, (x, i, r) =>
				clear(x)
					? at(
							x,
							96,
							i % 4 === 1
								? anim(
										"sway",
										i % 8 === 1
											? tulip("#ef8f86", "#f6b3aa")
											: tulip("#f0c04a", "#f8da83"),
										r * 5
									)
								: grass(
										i % 2 ? "#7fb56c" : "#8fbf7c",
										3 + (i % 3)
									),
							0.85 + r * 0.35
						)
					: ""
			)
		).replace(
			"</svg>",
			pools +
				at(w / 2 - 13, 101, boot(), 1.05) +
				at(w / 2 + 11, 103, boot(), 1.05) +
				at(w / 2 - 27, 104, grass("#7fb56c", 4), 0.8) +
				"</svg>"
		);
	},
	cards: {
		// Clear of the edit button, which is above the card on a phone.
		0: corner("left:64%;top:3px", rainbow()),
		4: perch(68, frog()),
		8: perch(66, puddle(24) + at(-2, -1, anim("bob", paperBoat()), 0.92)),
		10: corner("left:52%;bottom:0", drops(3)),
		12: perch(30, puddle(20) + at(0, -1, anim("bob", duckling(), 2), 0.95)),
		17: perch(72, seedling() + at(13, 0, seedling(), 0.75)),
		3: corner("left:58%;bottom:0", drops(1)),
		7: perch(74, seedling() + at(-12, 0, seedling(), 0.8)),
		14: perch(28, frog()),
		15: corner("right:12px;top:3px", rainbow()),
	},
	particles: () => ({ kind: "rain", n: 55 }),
} satisfies Month;
