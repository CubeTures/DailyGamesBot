// A day at the shore: a striped awning, a sailboat, popsicles and shells on the cards, the tide below and fireworks for the Fourth.
import {
	anim,
	at,
	box,
	corner,
	dot,
	line,
	p,
	perch,
	range,
	svg,
	type Month,
} from "../draw.ts";

const starfish = () =>
	p(
		"M0 -11L3 -4L11 -3L5 2L7 10L0 6L-7 10L-5 2L-11 -3L-3 -4Z",
		"#f0955f",
		'stroke="#f0955f" stroke-width="4" stroke-linejoin="round"'
	) +
	dot(0, -5, 1, "#fff9") +
	dot(4, 0, 1, "#fff9") +
	dot(-4, 0, 1, "#fff9") +
	dot(2, 5, 1, "#fff9") +
	dot(-2, 5, 1, "#fff9");
const shell = () =>
	p("M0 8L-11 -2C-11 -10 11 -10 11 -2Z", "#f6c6b8") +
	line("M0 7L-7 -5M0 7L-2.500 -7M0 7L2.500 -7M0 7L7 -5", "#df9c8b", 1.2) +
	box(-3, 6, 6, 3, "#eeb0a0", 1.5);

const popsicle = () =>
	box(-1.8, 8, 3.6, 10, "#dcb98a", 1.5) +
	p("M-7 -4H7V2H-7Z", "#fff") +
	p("M-7 -4V-9A7 7 0 0 1 7 -9V-4Z", "#f2766b") +
	p("M-7 2H7V8Q7 10 5 10H-5Q-7 10 -7 8Z", "#f7b84b") +
	line("M-3.500 -9V6", "#fff8", 1.6);
const beachBall = () =>
	dot(0, -11, 11, "#fff", 'stroke="#d5dfe3" stroke-width=".8"') +
	p("M0 -11L-8 -18.500A11 11 0 0 1 2 -21.800Z", "#f07f6b") +
	p("M0 -11L9.500 -16.500A11 11 0 0 1 10 -6.500Z", "#f6c451") +
	p("M0 -11L5 -1.200A11 11 0 0 1 -5 -1.200Z", "#58b7c6") +
	p("M0 -11L-10.300 -7A11 11 0 0 1 -10.500 -14Z", "#9ccf8b") +
	dot(0, -11, 2, "#fff");

export default {
	strip: (w) =>
		svg(
			w,
			60,
			range(Math.ceil(w / 26), (i) =>
				p(
					`M${i * 26} -1H${i * 26 + 26}V6A13 7.500 0 0 1 ${i * 26} 6Z`,
					i % 2 ? "var(--awning-pale)" : "var(--awning)"
				)
			)
		),
	symbol: () =>
		svg(
			100,
			88,
			anim(
				"bob",
				line("M50 8V66", "#8a6a50", 2.5) +
					p("M47 12V58H18Q40 40 47 12Z", "#fff", 'stroke="#cfdfe4"') +
					p("M53 18Q72 40 78 58H53Z", "#f07f6b") +
					p("M50 6L64 10L50 14Z", "#f6c451") +
					p("M16 63H84Q78 80 68 80H32Q21 80 16 63Z", "#3f69ad") +
					line("M19 67H82", "#fff", 2)
			) +
				line(
					"M4 82Q12 76 20 82T36 82T52 82T68 82T84 82T98 80",
					"#3fa7bb",
					2.5
				)
		),
	footer: (w) => {
		const wave = (
			y: number,
			c: string,
			drift: number,
			tide: number,
			delay: number
		) =>
			`<g class="a-tide" style="animation-duration:${tide}s;animation-delay:${-delay}s"><g class="a-waves" style="animation-duration:${drift}s">${p(`M-10 ${y}` + range(Math.ceil(w / 60) + 6, () => "q15 -9 30 0t30 0") + "V130H-10Z", c)}</g></g>`;
		return svg(
			w,
			110,
			wave(50, "#c4e9ef", 25, 7.3, 1) +
				wave(60, "#9dd8e3", 18, 5.7, 3) +
				wave(70, "#74c5d5", 13, 4.3, 2) +
				// Its outline goes on past the page's edges.
				p(
					`M-10 120V92H0Q${w * 0.25} 82 ${w * 0.5} 90T${w} 88H${w + 10}V120Z`,
					"#f3e0b5",
					'stroke="#fff" stroke-width="4"'
				) +
				at(w * 0.2, 100, starfish(), 0.8, 14) +
				at(w * 0.72, 100, shell(), 0.9, -12)
		);
	},
	cards: {
		0: corner("right:14px;top:4px", at(0, 0, popsicle(), 1, 18)),
		1: corner("right:12px;bottom:8px", at(0, 0, starfish(), 1, 12)),
		3: corner("left:8px;top:5px", at(0, 0, shell(), 0.95, -22)),
		7: corner("right:12px;top:4px", at(0, 0, shell(), 0.95, 16)),
		8: corner("left:9px;top:3px", at(0, 0, popsicle(), 0.95, -18)),
		11: corner("left:9px;top:6px", at(0, 0, starfish(), 0.85, -14)),
		14: corner(
			"right:13px;bottom:8px",
			at(0, 0, shell(), 1.05, 10) + at(-20, 4, starfish(), 0.5)
		),
		16: corner("right:14px;top:4px", at(0, 0, popsicle(), 1, 16)),
		18: corner("right:12px;bottom:8px", at(0, 0, starfish(), 1, -8)),
		5: perch(70, beachBall()),
	},
	particles: () => ({
		kind: "firework",
		n: 4,
		colors: [
			["#e8604f", "#f0b93f"],
			["#3f8fc4", "#7cc4dc"],
			["#e39a2f", "#e8604f"],
		],
	}),
} satisfies Month;
