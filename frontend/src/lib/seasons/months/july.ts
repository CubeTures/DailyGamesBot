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
	oval,
	range,
	strew,
	svg,
	type Month,
} from "../draw.ts";
import { eye } from "../things.ts";

const starfish = () =>
	p(
		"M0 -11L3 -4L11 -3L5 2L7 10L0 6L-7 10L-5 2L-11 -3L-3 -4Z",
		"#dd7a45",
		'stroke="#dd7a45" stroke-width="5" stroke-linejoin="round"'
	) +
	p(
		"M0 -11L3 -4L11 -3L5 2L7 10L0 6L-7 10L-5 2L-11 -3L-3 -4Z",
		"#f59e67",
		'stroke="#f59e67" stroke-width="3.200" stroke-linejoin="round" transform="translate(-.4 -.5)"'
	) +
	(
		[
			[0, -9.5, 0.9],
			[0, -6.5, 0.7],
			[-9.5, -3, 0.9],
			[-6.5, -2, 0.7],
			[9.5, -3, 0.9],
			[6.5, -2, 0.7],
			[-5.8, 8, 0.9],
			[-4.2, 5.4, 0.7],
			[5.8, 8, 0.9],
			[4.2, 5.4, 0.7],
		] as const
	)
		.map(([x, y, r]) => dot(x, y, r, "#ffd9b8"))
		.join("") +
	eye(-2.3, -0.8, 1.1) +
	eye(2.3, -0.8, 1.1) +
	line("M-1.500 1.500Q0 3 1.500 1.500", "#8f4520", 0.8);
const shell = () =>
	p("M-4.500 5.500L-5.500 9Q0 11 5.500 9L4.500 5.500Z", "#e29c8c") +
	p(
		"M0 8.500C-5 7 -11.500 2 -12.500 -3Q-12 -7.500 -8.300 -7Q-7 -11 -3.200 -9.800Q0 -13 3.200 -9.800Q7 -11 8.300 -7Q12 -7.500 12.500 -3C11.500 2 5 7 0 8.500Z",
		"#f9cfc0"
	) +
	p(
		"M3.200 -9.800Q7 -11 8.300 -7Q12 -7.500 12.500 -3C11.500 2 5 7 0 8.500Q5 0 3.200 -9.800Z",
		"#efb09f"
	) +
	line(
		"M0 7L-8 -6M0 7L-3.200 -8.800M0 7L3.200 -8.800M0 7L8 -6",
		"#dd9484",
		1
	) +
	line("M-10.500 -2.500Q-9.500 0.500 -7 2.800", "#fff9", 1.1);

const popsicle = () =>
	box(-1.8, 8, 3.6, 10.5, "#e3c295", 1.7) +
	box(-1.8, 8, 3.6, 3.5, "#c49f6c") +
	p("M-7 -4H7V2H-7Z", "#fff") +
	p(
		"M-7 -3.500V-9A7 7 0 0 1 7 -9V-3.500Q5 -1.800 3.500 -3.300Q1.700 -1.300 0 -3.300Q-1.700 -1.300 -3.500 -3.300Q-5 -1.800 -7 -3.500Z",
		"#f3776d"
	) +
	p(
		"M-7 2.300Q-5 0.700 -3.500 2.200Q-1.700 0.300 0 2.200Q1.700 0.300 3.500 2.200Q5 0.700 7 2.300V8Q7 10 5 10H-5Q-7 10 -7 8Z",
		"#f8bd55"
	) +
	p(
		"M2.500 -15.500A7 7 0 0 1 7 -9V8Q7 10 5 10H2Q4.200 9 4.200 6V-9Q4.200 -13 2.500 -15.500Z",
		"#0000001c"
	) +
	line("M-3.700 -9.500V-1", "#fffa", 1.7) +
	line("M-3.700 2.500V2.600", "#fffa", 1.7);
const beachBall = () =>
	dot(0, -11, 11, "#fff") +
	p(
		"M-3 -17C-6 -18.500 -8.500 -18 -9 -17.500A11 11 0 0 1 1 -22Q-2 -20.500 -3 -17Z",
		"#f07f6b"
	) +
	p(
		"M-3 -17Q3 -20.500 8 -18.500A11 11 0 0 1 10.900 -9.500Q6 -16 -3 -17Z",
		"#f6c451"
	) +
	p(
		"M-3 -17Q5 -12 5.500 -1.500A11 11 0 0 1 -3.500 -0.600Q0 -9 -3 -17Z",
		"#58b7c6"
	) +
	p(
		"M-3 -17Q-7 -11 -8 -3.500A11 11 0 0 1 -10.900 -12Q-8 -16 -3 -17Z",
		"#94cc82"
	) +
	p(
		"M4 -21.200A11 11 0 1 1 -8.500 -4A12.500 12.500 0 0 0 4 -21.200Z",
		"#0000001a"
	) +
	dot(-3, -17, 1.7, "#fff") +
	line("M-7.300 -13.500Q-7.300 -14.800 -6.700 -15.800", "#fffa", 1.3) +
	dot(0, -11, 11, "none", 'stroke="#0000001f" stroke-width=".7"');
/** Four towers, a gate, and a flag on top. */
const sandcastle = () => {
	const tower = (x: number, w: number, h: number) =>
		p(
			`M${x - w} 1L${x - w + 1} ${-h}H${x + w - 1}L${x + w} 1Z`,
			"#e9c98c"
		) +
		p(
			`M${x + w * 0.3} ${-h}H${x + w - 1}L${x + w} 1H${x + w * 0.4}Z`,
			"#d9b371"
		) +
		range(3, (i) =>
			box(
				x - w + 0.2 + (i * (w * 2 - 3.4)) / 2,
				-h - 3,
				3,
				4,
				i === 2 ? "#d9b371" : "#e9c98c",
				0.6
			)
		);
	return (
		line("M0 -30V-43", "#8a6a50", 1.2) +
		p("M0 -43L9 -40L0 -37Z", "#f07f6b") +
		tower(0, 7, 28) +
		tower(-15, 6, 17) +
		tower(15, 6, 17) +
		box(-15, -11, 30, 12, "#eed29a") +
		line("M-12 -7H-8M-5 -9.500H-1M6 -6H10", "#d9b371", 1) +
		p("M-3.500 1V-4A3.500 3.500 0 0 1 3.500 -4V1Z", "#a57d45") +
		p("M-1.300 -18V-21A1.300 1.300 0 0 1 1.300 -21V-18Z", "#a57d45") +
		dot(-15, -11.5, 1.2, "#a57d45") +
		dot(15, -11.5, 1.2, "#a57d45") +
		oval(0, 1, 25, 2.2, "#e9cf97")
	);
};
const bucket = () =>
	line("M-7 -13Q0 -23 7 -13", "#3f69ad", 1.5) +
	p("M-8 -14H8L6 0H-6Z", "#5b93d6") +
	p("M3 -14H8L6 0H2.500Z", "#0000001f") +
	box(-9, -15.5, 18, 3, "#7fb0e6", 1.5) +
	at(-0.8, -6, starfish(), 0.28);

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
					p("M47 11Q46 38 47 58H17Q40 41 47 11Z", "#fff") +
					p(
						"M46.540 29.540Q46.360 45.200 47 58H33Q43 48 46.540 29.540Z",
						"#e3edf1"
					) +
					// Its seams end under its outline, which is over the shade too.
					line(
						"M42 27H46.500M34 41H46.400M47 11Q46 38 47 58H17Q40 41 47 11Z",
						"#c3d6dd",
						1
					) +
					p("M53 17Q74 38 79 58H53Q55 38 53 17Z", "#f4877a") +
					p(
						"M60.760 25.360Q75 42 79 58H69Q69 41 60.760 25.360Z",
						"#de6656"
					) +
					p(
						"M50 5Q56 4 58 7Q61 9 65 8Q62 13 57 12Q53 11 50 14Z",
						"#f6c451"
					) +
					p("M14 62H86Q81 80 69 80H32Q19 80 14 62Z", "#4674ba") +
					p(
						"M16.570 69Q50 75 83.480 69Q78.400 80 69 80H32Q21.840 80 16.570 69Z",
						"#335a99"
					) +
					p(
						"M14 62H86Q85.410 64.120 84.720 66H15.290Q14.590 64.120 14 62Z",
						"#fff"
					) +
					[36, 50, 64]
						.map(
							(x) =>
								dot(x, 70.5, 2.3, "#cfe8f3") +
								dot(x - 0.6, 69.8, 0.7, "#fff")
						)
						.join("")
			) +
				p(
					"M2 82Q10 75 18 81T34 81T50 81T66 81T82 81T98 80Q99 87 90 87H11Q2 87 2 82Z",
					"#59b9ca"
				) +
				line(
					"M2 82Q10 75 18 81T34 81T50 81T66 81T82 81T98 80",
					"#d5f0f4",
					1.6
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
				strew(w, 34, 8, (x, i, r) =>
					dot(x, 98 + r * 9, 0.7 + (i % 3) * 0.3, "#d9bd83")
				) +
				at(w * 0.47, 98, sandcastle(), w < 600 ? 0.9 : 1.05) +
				at(w * 0.47 + 38, 104, bucket(), 0.95) +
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
