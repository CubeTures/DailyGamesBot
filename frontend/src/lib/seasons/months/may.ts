// Everything in bloom: blossom overhead, with vines, daisy chains, nests and caterpillars on the cards, over a small meadow with a hive.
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
	range,
	strew,
	svg,
	type Month,
} from "../draw.ts";
import { blade, blush, eye, flower, grass, leaf } from "../things.ts";

const tulip = (c: string, d: string) =>
	line("M0 1V-20", "#6da35c", 2) +
	blade(-1, -8, -14, "#7fb56c", 1.9) +
	blade(1, 8, -12, "#7fb56c", 1.9) +
	p(
		"M0 -18C-6 -18 -8 -23 -6.500 -30L-3 -26.500L0 -31L3 -26.500L6.500 -30C8 -23 6 -18 0 -18Z",
		d
	) +
	p("M0 -18C-4 -20 -4 -26 0 -31C4 -26 4 -20 0 -18Z", c);
const lavender = () =>
	[-5, 0, 5]
		.map(
			(x) =>
				line(`M${x * 0.4} 1Q${x * 0.5} -10 ${x} -18`, "#7f9f72", 1.4) +
				at(
					x,
					-17,
					range(5, (i) =>
						[-1, 1]
							.map((s) =>
								oval(
									s * (1.7 - i * 0.2),
									-i * 2.9,
									1.5,
									2,
									i % 2 ? "#a78bd0" : "#8f72bd",
									`transform="rotate(${s * 30} ${s * 1.7} ${-i * 2.9})"`
								)
							)
							.join("")
					) + oval(0, -14.3, 1.2, 2, "#b9a1dd"),
					1,
					x * 1.6
				)
		)
		.join("");
const mushroom = () =>
	p("M-3.500 0Q-1.500 -5 -2.500 -10H2.500Q1.500 -5 3.500 0Z", "#f8eedd") +
	p("M0.500 0Q1.500 -5 0.500 -10H2.500Q1.500 -5 3.500 0Z", "#0000001a") +
	oval(0, -9, 9.5, 2.4, "#eed9c0") +
	line(
		"M-6 -9L-3 -8.500M-2 -8.500L-1 -7.500M2 -8.500L1 -7.500M6 -9L3 -8.500",
		"#cdb394",
		0.7
	) +
	p("M-11 -9Q-10 -20 0 -20Q10 -20 11 -9Q0 -12 -11 -9Z", "#dd6b5c") +
	p(
		"M3 -19.600Q10 -18 11 -9Q8.500 -10 6 -10.300Q8 -16 3 -19.600Z",
		"#0000001f"
	) +
	oval(-4.5, -14, 2.1, 1.7, "#fff") +
	oval(1.8, -17, 1.7, 1.2, "#fff") +
	oval(4, -12.7, 1.6, 1.3, "#fff") +
	oval(-8.3, -11, 1, 0.8, "#fff") +
	at(
		7,
		0,
		line("M0 0V-3", "#f8eedd", 1.6) +
			p(
				"M-3.500 -2.500Q-3 -6 0 -6Q3 -6 3.500 -2.500Q0 -3.500 -3.500 -2.500Z",
				"#dd6b5c"
			)
	);
const hive = () =>
	(
		[
			[0, 17, 8],
			[-8, 18, 9],
			[-16, 16, 9],
			[-24, 12, 8],
			[-31, 7, 6],
		] as const
	)
		.map(([y, r, h], i) =>
			box(-r, y - h, r * 2, h + 1, i % 2 ? "#e9b956" : "#dca843", 4)
		)
		.join("") +
	line(
		"M-15 -3Q-6 -1.500 -2 -2M7 -2Q12 -2 15 -3M-15 -12Q0 -9.500 15 -12M-13 -20Q0 -17.500 13 -20M-9 -28Q0 -26 9 -28",
		"#b98529",
		1
	) +
	line(
		"M-13 -14Q-12.500 -16 -10 -16M-11 -22Q-10.500 -23.500 -8 -23.500",
		"#fff7",
		1.4
	) +
	p("M-5 0V-6A5 5 0 0 1 5 -6V0Z", "#6b4820") +
	line("M-5 0V-6A5 5 0 0 1 5 -6V0", "#b98529", 1.3) +
	(
		[
			[24, -30, 0],
			[-25, -20, 1.7],
			[15, -44, 2.9],
		] as const
	)
		.map(([x, y, d]) =>
			at(x, y, anim("hover", at(0, 2, bumble(), 0.46), d))
		)
		.join("");
const snail = () =>
	p(
		"M-19 0Q-14 -5 -8 -4H7Q11.500 -5 11.500 -12C11.500 -16.500 18.500 -17 19.500 -11.500C20 -4 17 0 11 0Z",
		"#e3c69d"
	) +
	p("M-19 0Q-14 -2 -6 -2H10Q17 -2 19.300 -8Q19 0 11 0Z", "#cda877") +
	line("M14 -14L12.500 -20M17.500 -14L19 -19.500", "#e3c69d", 1.5) +
	eye(12.3, -20.5, 1.6) +
	eye(19.2, -20, 1.6) +
	line("M15.500 -8.300Q17 -7 18.500 -8.600", "#8c6a45", 0.9) +
	blush(14.4, -9.3, 1.4) +
	dot(-1, -10, 9.5, "#cf8a66") +
	p("M4 -18A9.500 9.500 0 1 1 -9 -5A11 11 0 0 0 4 -18Z", "#0000001a") +
	line(
		"M-1 -10Q2 -13 3.500 -9.500Q3.500 -4.500 -2 -4.700Q-7.500 -6 -6.500 -12Q-4 -17.500 2.500 -16",
		"#9c5c40",
		1.4
	) +
	line("M-7 -14.500Q-5 -17.500 -2.500 -18", "#fff7", 1.2);

/** Grows out of a corner, along both its edges. */
const vine = (c: string, right: boolean) =>
	at(
		0,
		0,
		line(
			"M2 2Q-16 4 -34 -1Q-46 -3 -54 1M2 2Q4 -14 -1 -30Q-3 -38 1 -44",
			"#7dab62",
			2
		) +
			(
				[
					[-14, 3, 200],
					[-28, 0, 20],
					[-44, -2, 170],
					[3, -14, 95],
					[-1, -28, -70],
				] as const
			)
				.map(([x, y, a]) => at(x, y, leaf("#92bf76"), 0.55, a))
				.join("") +
			at(0, 0, flower(c), 1.15) +
			at(-22, 2, flower("#fbd9e4"), 0.7) +
			at(1, -36, flower("#fff"), 0.7),
		0.85,
		right ? 0 : 180
	);
const nest = () =>
	(
		[
			[-7, -9, -14],
			[1, -11, 4],
			[8.5, -9.5, 16],
		] as const
	)
		.map(([x, y, a], i) =>
			at(
				x - 0.5,
				y,
				p(
					"M0 5.500C-4.500 5.500 -5 1 -4.300 -1.500C-3.500 -4.500 -1.500 -6.500 0 -6.500C1.500 -6.500 3.500 -4.500 4.300 -1.500C5 1 4.500 5.500 0 5.500Z",
					["#a6d6de", "#bde3e8", "#a6d6de"][i]!
				) +
					dot(1.5, -2, 0.5, "#6fa3ad") +
					dot(-0.3, 0, 0.5, "#6fa3ad") +
					dot(2.4, 0.4, 0.4, "#6fa3ad") +
					line("M-2.400 -1.500Q-2 -3.700 -0.900 -4.600", "#fffc", 1),
				1,
				a
			)
		)
		.join("") +
	p("M-17 -8.500Q0 -4 17 -8.500Q16 1 0 1Q-16 1 -17 -8.500Z", "#a87b52") +
	p("M-15.500 -4Q0 1 15.500 -4Q13 1 0 1Q-13 1 -15.500 -4Z", "#8b6240") +
	line(
		"M-17.500 -8.500Q-6 -4.500 3 -6M-6 -6.700Q6 -4 17 -8.500M-15.500 -4.500Q-6 -1.500 2 -3.500M-4 -1Q6 -0.500 14.500 -4.500",
		"#c79a6d",
		1.1
	) +
	line(
		"M-19.500 -10.500L-11 -6M19 -11L10 -5.500M-9 -3L-2 -7M4 -1.500L10 -7.500M-12 -0.500L-8 -5",
		"#7a5333",
		1
	);
const caterpillar = () =>
	range(5, (i) =>
		line(
			`M${-15 + i * 6.5} -1V0.800M${-12.5 + i * 6.5} -1V0.800`,
			"#5d8440",
			1.4
		)
	) +
	range(5, (i) => {
		const [x, y] = [-14 + i * 6.5, i % 2 ? -7 : -5.5];
		return (
			dot(x, y, 5.2, i % 2 ? "#a4d672" : "#86bf57") +
			p(
				`M${x - 4.6} ${y + 2.4}A5.200 5.200 0 0 0 ${x + 4.6} ${y + 2.4}Q${x} ${y + 4} ${x - 4.6} ${y + 2.4}Z`,
				"#0000001c"
			) +
			oval(x - 1, y - 3, 1.8, 0.9, "#fff5")
		);
	}) +
	line(
		"M14.500 -15Q14.500 -19 12 -20.500M18.500 -15.500Q19 -19 21.500 -20",
		"#5d8440",
		1.2
	) +
	dot(11.8, -20.8, 1.5, "#e2655a") +
	dot(21.8, -20.3, 1.5, "#e2655a") +
	dot(17, -10, 6.4, "#a4d672") +
	eye(15, -11, 1.4) +
	eye(20, -11, 1.4) +
	line("M15.800 -7.700Q17.500 -6 19.300 -7.700", "#4d7033", 1) +
	blush(13.2, -8.2, 1.4) +
	blush(21.4, -8.2, 1.3);
/** Hangs across a card's top right corner. */
const daisyChain = () =>
	line("M-62 0Q-44 22 -20 13Q-4 22 1 46", "#8dbb74", 1.6) +
	(
		[
			[-62, 0],
			[-51, 11],
			[-37, 15.5],
			[-21, 13.5],
			[-8, 19],
			[-1, 32],
			[1, 46],
		] as const
	)
		.map(([x, y], i) =>
			at(
				x,
				y,
				flower(
					["#f7bcd0", "#d3c0ef", "#f9dc7c"][i % 3]!,
					i % 3 === 2 ? "#e39a3b" : "#f6c343",
					6
				),
				i % 2 ? 0.68 : 0.82,
				i * 20
			)
		)
		.join("");
/** Heading right, its middle at 0,-5. */
const bumble = () =>
	p("M-8 -5L-11.500 -4.300L-8 -3.300Z", "var(--bug)") +
	`<g class="a-buzz" style="transform-origin:0 -9px">${
		p(
			"M0 -9C-7 -11 -9 -18 -5 -19C-1 -19.500 1.500 -14 0 -9Z",
			"#cfe4f2",
			'stroke="#a9c8dc" stroke-width=".6"'
		) +
		p(
			"M1 -9C1 -15 4.500 -20 7.500 -18C10 -15.500 6 -10 1 -9Z",
			"#e4f1fa",
			'stroke="#a9c8dc" stroke-width=".6"'
		)
	}</g>` +
	oval(0, -5, 9.2, 6.6, "#f7c945") +
	p(
		"M-9 -3.800Q0 1 9 -3.800Q8 1.600 0 1.600Q-8 1.600 -9 -3.800Z",
		"#d99f28"
	) +
	p(
		"M-5 -10.500Q-6.500 -5 -5 0.500Q-3.500 1.300 -2 1.500Q-3.500 -5 -2 -11.500Q-3.500 -11.300 -5 -10.500ZM1 -11.600Q-0.500 -5 1 1.600Q2.500 1.500 4 1Q2.500 -5 4 -11Q2.500 -11.500 1 -11.600Z",
		"var(--bug)"
	) +
	line(
		"M5.500 -10.500Q6 -13.500 8.500 -14M7 -9.800Q8.500 -12 10.800 -11.700",
		"var(--bug)",
		0.9
	) +
	eye(6.6, -6.3, 1.2) +
	line("M6.200 -3Q7.200 -2.200 8.200 -3.200", "var(--bug)", 0.7) +
	blush(5.4, -4, 1);

export default {
	strip: (w) => {
		const branch =
			line(
				"M-6 -2Q60 12 128 10Q160 9 188 20M70 9Q88 22 108 26",
				"#94705a",
				3.5
			) +
			(
				[
					[22, 6],
					[48, 11],
					[84, 17],
					[106, 26],
					[122, 9],
					[150, 12],
					[186, 20],
					[66, 5],
				] as const
			)
				.map(([x, y], i) =>
					at(
						x,
						y,
						flower(i % 2 ? "#f7bcd0" : "#fbd9e4", "#e58aa8"),
						1.15,
						i * 31
					)
				)
				.join("") +
			(
				[
					[36, 10],
					[97, 12],
					[138, 14],
					[170, 13],
				] as const
			)
				.map(([x, y], i) =>
					at(x, y, leaf("#8fbe74"), 0.7, 130 + i * 37)
				)
				.join("");
		return svg(
			w,
			60,
			branch +
				`<g transform="translate(${w} 0) scale(-1 1)">${branch}</g>`
		);
	},
	symbol: () =>
		svg(
			120,
			76,
			line(
				"M2 62Q30 74 44 50T28 34Q18 52 52 46Q74 42 82 34",
				mist,
				1.5,
				'stroke-dasharray="1 6"'
			) + at(97, 30, anim("bob", at(0, 7, bumble(), 1.5)))
		),
	footer: (w) => {
		const small = w < 600;
		return ground(
			w,
			14,
			"#a9cd8a",
			strew(w, small ? 62 : 54, 57, (x, i, r) =>
				at(
					x,
					101,
					grass(i % 2 ? "#8fbf76" : "#7dab62", 3),
					0.8 + r * 0.5
				)
			) +
				strew(w, small ? 78 : 60, 21, (x, i, r) =>
					Math.abs(x - w * 0.74) < 38 ||
					(!small &&
						(Math.abs(x - w * 0.27) < 20 ||
							Math.abs(x - w * 0.47) < 30))
						? ""
						: at(
								x,
								102,
								anim(
									"sway",
									i % 5 === 1
										? tulip("#f0857a", "#e26a62")
										: i % 5 === 3
											? lavender()
											: line(
													`M0 1V${-18 - r * 22}`,
													"#7dab62",
													2
												) +
												at(
													0,
													-20 - r * 22,
													flower(
														[
															"#f4a9c4",
															"#fff",
															"#c7b0ea",
															"#f8d46a",
														][i % 4]!,
														"#f6c343",
														5 + (i % 2)
													),
													1.2
												) +
												at(
													0,
													-6,
													leaf("#92bf76"),
													0.6,
													i % 2 ? 50 : -50
												),
									r * 4
								)
							)
				) +
				at(w * 0.74, 99, hive(), small ? 0.9 : 1.1) +
				(small
					? ""
					: at(w * 0.27, 97, mushroom(), 1.05) +
						at(w * 0.47, 96, snail(), 0.9))
		);
	},
	cards: {
		1: perch(30, nest()),
		3: corner("left:2px;top:2px", vine("#f4a9c4", false)),
		8: corner("right:2px;top:1px", daisyChain()),
		10: perch(66, caterpillar()),
		14: perch(74, anim("bob", bumble())),
		16: corner("right:2px;bottom:2px", vine("#c7b0ea", true)),
		5: perch(28, anim("bob", bumble(), 2)),
		11: corner("left:2px;top:2px", vine("#fff", false)),
		12: corner("right:2px;top:1px", daisyChain()),
		18: perch(66, nest()),
	},
	particles: () => ({
		kind: "drift",
		n: 14,
		speed: 17,
		sway: 46,
		spin: 0.7,
		flutter: true,
		sprites: ["#f7bcd0", "#f0c3d2", "#f4a9c4"].map((c) =>
			svg(14, 12, p("M7 11C1 9 0 3 4 1L7 3L10 1C14 3 13 9 7 11Z", c))
		),
	}),
} satisfies Month;
