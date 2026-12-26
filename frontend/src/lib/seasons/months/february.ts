// Valentine's Day: hearts on a string, a card that gives a little shake, and lovebirds perched between two heart-shaped trees.
import {
	anim,
	at,
	box,
	corner,
	dot,
	ground,
	line,
	p,
	perch,
	strew,
	svg,
	swags,
	type Month,
} from "../draw.ts";
import { blush, eye, grass, heart, leaf } from "../things.ts";

const rose = (c: string, d: string) =>
	line("M0 1V-18", "#6b9a62", 1.9) +
	at(0, -5, leaf("#7dab6e"), 0.5, 55) +
	at(0, -9, leaf("#7dab6e"), 0.45, -55) +
	p("M-4 -17Q0 -14 4 -17L2.500 -20H-2.500Z", "#6b9a62") +
	p(
		"M-7 -24C-7.500 -29 -3 -31 0 -30C3 -31 7.500 -29 7 -24C7 -19 3 -16.500 0 -16.500C-3 -16.500 -7 -19 -7 -24Z",
		d
	) +
	p(
		"M-4.300 -26C-4.500 -31.500 4.500 -31.500 4.300 -26C4 -22 -4 -22 -4.300 -26Z",
		c
	) +
	line("M-2.200 -27.200Q0 -30 2 -27.500Q2 -25.300 0 -25.500", d, 1) +
	p(
		"M-7 -25Q-2.500 -26 0.500 -21Q3.500 -25.500 7 -25C8 -19.500 3.500 -16 0 -16C-3.500 -16 -8 -19.500 -7 -25Z",
		c
	) +
	line("M0.500 -21Q0.500 -18.500 -1 -17", d, 0.9);
const heartTree = (c: string, d: string) =>
	p("M-2 1Q-1.500 -12 -2 -20H2Q1.500 -12 2.500 1Z", "#a37a64") +
	at(0, -32, heart(c, d), 2.5) +
	line("M-15 -46Q-12.500 -49.500 -9 -49", "#fff6", 2);
const mailbox = () =>
	box(-2, -26, 4, 27, "#a37a64") +
	p("M-14 -26V-36A7 7 0 0 1 -7 -43H8A7 7 0 0 1 15 -36V-26Z", "#c94f6d") +
	p("M0 -36A7 7 0 0 0 -7 -43H8A7 7 0 0 1 15 -36V-34H0Z", "#d9607d") +
	p("M-14 -26V-36A7 7 0 0 1 0 -36V-26Z", "#f08da2") +
	p("M-12 -26V-36A5 5 0 0 1 -2 -36V-26Z", "#7d3348") +
	at(
		-13,
		-32,
		box(
			-7,
			-4.5,
			13,
			9,
			"#fffaf7",
			1,
			'stroke="#e5c4c8" stroke-width=".8"'
		) +
			line("M-7 -4.500L-0.500 1L6 -4.500", "#e5c4c8", 0.9) +
			at(-0.5, 0.8, heart("#e8708a", "#d95f7b"), 0.25),
		1,
		-10
	) +
	line("M9 -34V-46", "#8a6a50", 1.6) +
	box(9, -47, 7, 5, "#f3b83f", 1) +
	dot(9, -34, 1.3, "#8a6a50");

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
const lovebird = (c: string, dark: string, belly: string) =>
	line("M-2 -2L-2.500 1M2 -2L2.500 1", "#8a6a50", 1.2) +
	p("M-7 -8L-20 -4.500Q-21 -2.500 -19 -2L-7 -3Z", dark) +
	p(
		"M-12 -5C-11 -11 -6 -14 -1 -15C0 -21 6 -23.500 10.500 -21C15 -18 14 -12 12 -8C9 -2 3 -0.500 -2 -1C-7 -1 -12 -2 -12 -5Z",
		c
	) +
	p(
		"M13.200 -11.500C10 -3 5 -0.500 -2 -1C3 -3.500 5 -7 7 -11Q10.500 -13.500 13.200 -11.500Z",
		belly
	) +
	p(
		"M-11 -6.500C-8 -12.500 0 -13 2.500 -9C1.500 -4.500 -4 -3 -9 -4L-13 -3.500Q-12 -5 -11 -6.500Z",
		dark
	) +
	line("M-7 -6.500Q-4 -5.500 -2 -7M-4 -9Q-2 -8 0 -9.500", "#fff5", 0.9) +
	p(
		"M13.200 -18Q17.500 -16.500 18.500 -14.800Q16 -13.500 13.400 -13.800Z",
		"#f0b44c"
	) +
	eye(9.5, -17, 1.5) +
	blush(8.5, -13.8);
type Colors = [string, string, string];
const BLUE: Colors = ["#86a6d0", "#6484b4", "#dfe9f6"];
const PINK: Colors = ["#e893a4", "#cc6d83", "#fbe3e4"];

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
			bird = (dx: number, colors: Colors, s: number) =>
				`<g transform="translate(${mid + dx} 81) scale(${s * 1.15} 1.150)">${lovebird(...colors)}</g>`;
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
				bird(-20.5, BLUE, 1) +
				bird(20.5, PINK, -1) +
				at(mid, 43, anim("bob", heart("#e8708a", "#d95f7b")))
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
		2: perch(70, lovebird(...BLUE)),
		5: corner("left:12px;top:4px", at(0, 0, letter(), 0.95, -12)),
		10: perch(
			76,
			at(0, 0, rose("#d9546f", "#b84260"), 0.85) +
				at(12, 0, rose("#f2a3b3", "#dd7a90"), 0.65)
		),
		14: corner("right:14px;top:4px", at(0, 0, letter(), 0.95, 10)),
		17: perch(30, `<g transform="scale(-1 1)">${lovebird(...PINK)}</g>`),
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
