// Valentine's Day: hearts on a string, a card that gives a little shake, and lovebirds perched between two heart-shaped trees.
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
	swags,
	type Month,
} from "../draw.ts";
import { grass, heart, leaf } from "../things.ts";

const rose = (c: string, d: string) =>
	line("M0 1V-19", "#6b9a62", 1.9) +
	at(0, -6, leaf("#7dab6e"), 0.5, 55) +
	at(0, -10, leaf("#7dab6e"), 0.45, -55) +
	dot(0, -23, 6, c) +
	line("M-3 -23A3 3 0 1 1 1 -20.500M-5 -21Q-1 -17 4 -20", d, 1.4);
const heartTree = (c: string, d: string) =>
	box(-2, -22, 4, 23, "#a37a64") + at(0, -32, heart(c, d), 2.5);
const mailbox = () =>
	box(-2, -26, 4, 27, "#a37a64") +
	p("M-14 -26V-36A7 7 0 0 1 -7 -43H8A7 7 0 0 1 15 -36V-26Z", "#c94f6d") +
	p("M-14 -26V-36A7 7 0 0 1 0 -36V-26Z", "#e8708a") +
	at(-7, -33, heart("#fff6f4", "#fbe3e4"), 0.55) +
	line("M9 -34V-46", "#8a6a50", 1.6) +
	box(9, -47, 7, 5, "#f3b83f", 1) +
	at(
		-19,
		-35,
		box(-6, -4, 11, 8, "#fffaf7", 1, 'stroke="#e5c4c8" stroke-width=".8"') +
			line("M-6 -4L-0.500 1L5 -4", "#e5c4c8", 0.9),
		1,
		-10
	);

const TREES: [string, string][] = [
	["#e8899d", "#dd7a90"],
	["#f2a3b3", "#ea91a4"],
];
const ROSES: [string, string][] = [
	["#d9546f", "#b84260"],
	["#f2a3b3", "#dd7a90"],
	["#fff4f2", "#e9c3c6"],
];

const letter = () =>
	box(-14, -9, 28, 18, "#fffaf7", 2, 'stroke="#e5c4c8"') +
	p(
		"M-14 -8L0 3L14 -8",
		"#fbe6e8",
		'stroke="#e5c4c8" stroke-linejoin="round"'
	) +
	at(0, 2, heart("#d9546f", "#c64461"), 0.55);
const lovebird = (c: string) =>
	p("M-9 -7L-19 -3L-9 -2Z", c) +
	oval(-1, -8, 10, 7, c) +
	dot(6, -15, 5.5, c) +
	p("M11 -16L16 -14L11 -13Z", "#eeb04a") +
	dot(8, -16, 1.1, "#333") +
	oval(-3, -8, 5.5, 3.8, "#0002") +
	line("M-2 -1V1M2 -1V1", "#8a6a50", 1.3);

export default {
	strip: (w) =>
		swags(w, 230, 9, 5, "#c98a98", (i) =>
			anim(
				"hang",
				line("M0 0V5", "#c98a98", 1) +
					at(
						0,
						13,
						heart(
							["#e8708a", "#f2a3b3", "#c94f6d"][i % 3]!,
							["#d95f7b", "#ea91a4", "#b84260"][i % 3]!
						),
						1
					),
				i * 0.7
			)
		),
	symbol: () =>
		svg(
			96,
			78,
			`<g class="a-shake">` +
				at(
					48,
					44,
					box(-36, -23, 72, 48, "#fffaf7", 4, 'stroke="#e5c4c8"') +
						line("M-35 24L-8 2M35 24L8 2", "#e5c4c8", 1.3) +
						p(
							"M-36 -20Q-36 -23 -33 -23H33Q36 -23 36 -20L3 7Q0 9 -3 7Z",
							"#fbe6e8",
							'stroke="#e5c4c8"'
						) +
						at(0, 6, heart("#d9546f", "#c64461"), 1.4),
					1,
					-7
				) +
				"</g>"
		),
	footer: (w) => {
		const mid = w / 2,
			bird = (dx: number, c: string, s: number) =>
				`<g transform="translate(${mid + dx} 77) scale(${s * 1.15} 1.150)">${p("M-9 -3L-20 1L-9 2Z", c) + oval(-1, -6, 10, 7.5, c) + dot(6, -13, 6, c) + p("M11 -14L16 -12L11 -11Z", "#eeb04a") + dot(8, -14, 1.1, "#333") + oval(-3, -6, 5.5, 4, "#0002") + line("M-2 1V4M2 1V4", "#8a6a50", 1.3)}</g>`;
		return ground(
			w,
			13,
			"#f0c3cd",
			strew(w, 47, 31, (x, i, r) =>
				(Math.abs(x - mid) < 135 && Math.abs(x - mid) > 70) ||
				Math.abs(x - mid + 172) < 34
					? ""
					: at(
							x,
							101,
							i % 5 === 2 && Math.abs(x - mid) > 210
								? heartTree(...TREES[i % 2]!)
								: i % 5 === 4
									? grass("#8fb884", 4)
									: anim(
											"sway",
											rose(...ROSES[i % 3]!),
											r * 5
										),
							0.8 + r * 0.35
						)
			) +
				at(mid - 172, 100, mailbox()) +
				at(mid - 102, 101, heartTree("#e8708a", "#d95f7b"), 1.1) +
				at(mid + 102, 101, heartTree("#e8708a", "#d95f7b"), 1.1) +
				line(
					`M${mid - 101} 74Q${mid} 90 ${mid + 101} 74`,
					"#b98d8f",
					1.5
				) +
				bird(-17, "#7d9cc6", 1) +
				bird(17, "#e08a9c", -1) +
				at(mid, 46, anim("bob", heart("#e8708a", "#d95f7b")))
		);
	},
	cards: {
		0: corner(
			"right:16px;top:3px",
			at(0, 0, heart("#e8708a", "#d95f7b"), 1.4, 14)
		),
		4: corner(
			"left:7px;top:5px",
			at(0, 0, heart("#f2a3b3", "#ea91a4"), 1.3, -20)
		),
		8: corner(
			"right:9px;bottom:9px",
			at(0, 0, heart("#c94f6d", "#b84260"), 1.5, 12) +
				at(-17, 5, heart("#f2a3b3", "#ea91a4"), 0.8, -10)
		),
		12: corner(
			"left:9px;top:4px",
			at(0, 0, heart("#e8708a", "#d95f7b"), 1.3, -14)
		),
		16: corner(
			"right:12px;top:4px",
			at(0, 0, heart("#f2a3b3", "#ea91a4"), 1.4, 18)
		),
		2: perch(70, lovebird("#7d9cc6")),
		5: corner("left:12px;top:4px", at(0, 0, letter(), 0.95, -12)),
		10: perch(
			76,
			at(0, 0, rose("#d9546f", "#b84260"), 0.85) +
				at(12, 0, rose("#f2a3b3", "#dd7a90"), 0.65)
		),
		14: corner("right:14px;top:4px", at(0, 0, letter(), 0.95, 10)),
		17: perch(30, `<g transform="scale(-1 1)">${lovebird("#e08a9c")}</g>`),
	},
	particles: () => ({
		kind: "drift",
		n: 16,
		speed: -34,
		sway: 22,
		sprites: (
			[
				["#f2a3b3", "#ea91a4"],
				["#e8899d", "#dd7a90"],
				["#f7c3cd", "#f2b3c0"],
			] as const
		).map(([c, d]) => svg(20, 20, at(10, 11, heart(c, d)))),
	}),
} satisfies Month;
