// Washing on the line, a kite, ribbons of wind, shamrocks and first shoots, with Easter eggs and a bunny in the grass.
import {
	anim,
	at,
	box,
	corner,
	dot,
	ground,
	line,
	mist,
	oval,
	p,
	perch,
	strew,
	svg,
	type Month,
} from "../draw.ts";
import { flower, grass, heart } from "../things.ts";

const crocus = (c: string, d: string) =>
	line("M0 1V-10", "#6da35c", 2) +
	line("M-1 1Q-5 -5 -7 -10M1 1Q5 -5 7 -9", "#7fb56c", 2) +
	p("M-6 -20Q-7 -10 0 -9Q7 -10 6 -20L3 -15L0 -22L-3 -15Z", c) +
	p("M-3 -15L0 -22L3 -15L0 -9Z", d);
const daffodil = () =>
	line("M0 1V-16", "#6da35c", 2) +
	line("M1 1Q5 -8 6 -13", "#7fb56c", 2) +
	at(0, -19, flower("#f9dc5c", "#ee9f2d", 6), 0.9);
const egg = (c: string, d: string, e: string) =>
	p(
		"M0 0C-7 0 -9 -6 -8 -10C-7 -16 -3 -20 0 -20C3 -20 7 -16 8 -10C9 -6 7 0 0 0Z",
		c
	) +
	line("M-7.500 -8L-4 -11L0 -8L4 -11L7.500 -8", d, 2) +
	dot(-3, -15, 1.3, e) +
	dot(3, -15, 1.3, e) +
	dot(0, -4, 1.3, e);
const EGGS: [string, string, string][] = [
	["#f7b6c8", "#fff", "#e58aa8"],
	["#a9d5ee", "#fdf0b0", "#fff"],
	["#f8de7e", "#b79ade", "#fff"],
	["#c4aeea", "#fff", "#f8de7e"],
];
const bunny = () =>
	oval(-6, -7, 11, 8, "#dcc4ab") +
	dot(-17, -8, 4, "#fff") +
	oval(6, -25, 2.6, 9, "#dcc4ab", 'transform="rotate(-14 6 -18)"') +
	`<g class="a-twitch" style="transform-origin:9px -18px">${oval(11, -25, 2.6, 9, "#dcc4ab", 'transform="rotate(8 11 -18)"') + oval(11, -25, 1.2, 6, "#f3b9c4", 'transform="rotate(8 11 -18)"')}</g>` +
	dot(8, -14, 7, "#dcc4ab") +
	dot(10.5, -15, 1.1, "#3a2c25") +
	dot(15, -13, 1.2, "#e58aa8") +
	oval(-11, -1.5, 6, 2.5, "#cdb196") +
	oval(4, -1.5, 4, 2, "#cdb196");

const shamrock = (c = "#5aa564") =>
	line("M0 0Q1 6 4 9", c, 2) +
	[-90, 0, 90]
		.map(
			(a) =>
				`<g transform="rotate(${a}) translate(0 -5.500) scale(.72)">${heart(c, "#4b9356")}</g>`
		)
		.join("");
const ears = () =>
	oval(
		-4,
		-9,
		3.5,
		11,
		"#dcc4ab",
		'transform="rotate(-10)" stroke="#c0a488"'
	) +
	oval(4, -9, 3.5, 11, "#dcc4ab", 'transform="rotate(12)" stroke="#c0a488"') +
	oval(-4, -8, 1.6, 7, "#f3b9c4", 'transform="rotate(-10)"') +
	oval(4, -8, 1.6, 7, "#f3b9c4", 'transform="rotate(12)"') +
	p("M-9 0A9 7 0 0 1 9 0Z", "#dcc4ab", 'stroke="#c0a488"');

export default {
	strip: (w) => {
		const wash: ((c: string) => string)[] = [
			(c) =>
				p(
					"M-10 0L-16 5L-13 9L-9 7V21H9V7L13 9L16 5L10 0Q0 5 -10 0Z",
					c
				),
			(c) =>
				p(
					"M-3.500 0H4V12Q10 13 9 17Q8 19 3 19H0Q-3.500 19 -3.500 15Z",
					c
				) + line("M-3.500 3H4", "#fff9", 2),
			(c) => p("M-9 0H9L10 22H2L0 8L-2 22H-10Z", c),
			(c) =>
				box(-13, 0, 26, 17, c) +
				line("M-13 4H13M-13 13H13", "#fff9", 2),
		];
		let cord = "M0 2",
			hung = "";
		for (let x = 0, i = 0; x < w; x += 320) {
			cord += `Q${x + 160} 14 ${x + 320} 2`;
			for (let k = 0; k < 6; k++, i++) {
				const s = (k + 0.5) / 6;
				hung += at(
					x + 320 * s,
					2 + 24 * s * (1 - s),
					wash[(i * 3 + (i >> 2)) % 4]!(
						["#8fc0dc", "#f3cf6a", "#7dba85", "#f0a28e", "#fffaf0"][
							i % 5
						]!
					) +
						box(-6, -3, 2, 6, "#b98d5c", 0.5) +
						box(3, -3, 2, 6, "#b98d5c", 0.5),
					1,
					(0.5 - s) * -8
				);
			}
		}
		return svg(w, 60, line(cord, "#a58a6a", 1.3) + hung);
	},
	symbol: () =>
		svg(
			110,
			92,
			anim(
				"bob",
				line("M57 58Q40 66 46 76T32 92", mist, 1.3) +
					at(48, 71, p("M-6 -3L0 0L-6 3ZM6 -3L0 0L6 3Z", "#efb73e")) +
					at(40, 84, p("M-6 -3L0 0L-6 3ZM6 -3L0 0L6 3Z", "#58a6a0")) +
					at(
						70,
						32,
						p("M0 -30L-20 -4L0 0Z", "#ef7f5a") +
							p("M0 -30L20 -4L0 0Z", "#f6c04d") +
							p("M-20 -4L0 30L0 0Z", "#58a6a0") +
							p("M20 -4L0 30L0 0Z", "#7cc0d8") +
							line("M0 -30V30M-20 -4L0 0L20 -4", "#0002", 1),
						1,
						24
					)
			)
		),
	footer: (w) =>
		ground(
			w,
			16,
			"#a5cc8d",
			at(w * 0.64, 95, bunny(), 1.15) +
				strew(w, 58, 11, (x, i, r) =>
					at(
						x,
						99,
						anim(
							"sway",
							i % 3 === 0
								? daffodil()
								: i % 3 === 1
									? crocus("#9a7bc8", "#b79ade")
									: grass("#7fb56c", 5),
							r * 4
						),
						1.1 + r * 0.6
					)
				) +
				strew(
					w,
					210,
					15,
					(x, i, r) =>
						at(
							x + 40,
							96,
							egg(...EGGS[i % 4]!),
							0.95,
							r * 24 - 12
						) + at(x + 51, 98, grass("#6da35c", 4))
				)
		),
	cards: {
		0: corner("right:13px;top:5px", at(0, 0, shamrock(), 1.05, 14)),
		1: perch(
			74,
			at(0, 0, grass("#7fb56c")) + at(12, 0, crocus("#9a7bc8", "#b79ade"))
		),
		3: perch(
			20,
			at(-9, 0, grass("#6da35c", 5)) +
				at(5, 1, egg(...EGGS[0]!), 0.85, 8) +
				at(16, 0, grass("#7fb56c"), 0.8)
		),
		5: perch(
			62,
			at(0, 0, crocus("#e9b93c", "#f5d267")) +
				at(12, 0, grass("#7fb56c"), 0.8)
		),
		7: perch(78, ears()),
		8: corner("left:9px;top:5px", at(0, 0, shamrock(), 1, -16)),
		9: perch(
			24,
			at(0, 0, crocus("#9a7bc8", "#b79ade")) +
				at(14, 0, crocus("#c9b4ea", "#e0d3f5"), 0.8)
		),
		11: corner("right:12px;bottom:9px", at(0, 0, shamrock(), 1.05, 10)),
		13: perch(
			70,
			at(0, 1, egg(...EGGS[1]!), 0.85, -8) +
				at(14, 0, grass("#6da35c", 5))
		),
		15: perch(30, at(0, 0, crocus("#e9b93c", "#f5d267"))),
		17: corner("right:12px;top:5px", at(0, 0, shamrock(), 1, 18)),
	},
	particles: () => ({ kind: "gust", n: 7 }),
} satisfies Month;
