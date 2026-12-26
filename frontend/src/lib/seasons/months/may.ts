// Everything in bloom: blossom overhead, with vines, daisy chains, nests and caterpillars on the cards, over a small meadow with a hive.
import {
	anim,
	at,
	box,
	dot,
	ground,
	line,
	mist,
	oval,
	p,
	range,
	strew,
	svg,
	type Month,
} from "../draw.ts";
import { flower, grass, leaf } from "../things.ts";

const tulip = (c: string, d: string) =>
	line("M0 1V-20", "#6da35c", 2) +
	line("M0 0Q-6 -6 -6 -13M0 0Q6 -5 7 -11", "#7fb56c", 2.4) +
	p("M-6 -30Q-7 -19 0 -18Q7 -19 6 -30L3 -26L0 -31L-3 -26Z", c) +
	p("M-3 -26L0 -31L3 -26Q3 -20 0 -18Q-3 -20 -3 -26Z", d);
const lavender = () =>
	[-5, 0, 5]
		.map(
			(x) =>
				line(`M${x * 0.4} 1Q${x * 0.5} -10 ${x} -18`, "#7f9f72", 1.5) +
				range(5, (i) =>
					oval(
						x + (i % 2 ? 1 : -1),
						-17 - i * 2.8,
						2.1,
						1.9,
						i % 2 ? "#a78bd0" : "#8f72bd"
					)
				)
		)
		.join("");
const mushroom = () =>
	p("M-3 0L-2 -9H2L3 0Z", "#f6ead8") +
	p("M-10 -8Q-9 -18 0 -18Q9 -18 10 -8Q0 -5 -10 -8Z", "#d9695a") +
	dot(-4, -12, 1.7, "#fff") +
	dot(2, -14.5, 1.4, "#fff") +
	dot(5, -10, 1.5, "#fff");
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
	dot(0, -7, 4, "#7a5426") +
	(
		[
			[24, -30, 0],
			[-25, -20, 1.7],
			[15, -44, 2.9],
		] as const
	)
		.map(([x, y, d]) =>
			at(
				x,
				y,
				anim(
					"hover",
					oval(-1, -3, 1.8, 2.8, "#d5e6f0") +
						oval(0, 0, 3.8, 2.8, "#f5c23e") +
						line("M-0.500 -2.500V2.500M1.600 -2V2", "#4a3b2c", 1),
					d
				)
			)
		)
		.join("");
const snail = () =>
	p("M-16 0Q-14 -5 -8 -4H8Q12 -5 12 -12Q17 -14 18 -9Q18 0 10 0Z", "#d9b98f") +
	line("M14 -12L12 -18M17 -12L19 -17", "#d9b98f", 1.4) +
	dot(0, -9, 8.5, "#c98563") +
	line(
		"M0 -9Q3 -12 4 -8Q4 -4 -1 -4Q-6 -5 -5 -11Q-3 -16 3 -15",
		"#a5664a",
		1.5
	);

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
			) +
				at(
					97,
					30,
					anim(
						"bob",
						oval(
							-3,
							-11,
							6,
							8.5,
							"#cfe4f2",
							'transform="rotate(-18)" opacity=".9"'
						) +
							oval(
								5,
								-11,
								5,
								8,
								"#dcecf7",
								'transform="rotate(14)" opacity=".9"'
							) +
							oval(0, 0, 13, 9.5, "#f5c23e") +
							p(
								"M-5 -8.800Q-3 0 -5 8.800L-1 9.500Q1 0 -1 -9.500ZM4 -9Q6 0 4 9L7.500 8Q9 0 7.500 -8Z",
								"#4a3b2c"
							) +
							dot(9.5, -2, 1.3, "#333") +
							line("M10 -7Q12 -12 15 -12", "#4a3b2c", 1.3)
					)
				)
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
					Math.abs(x - w * 0.74) < 38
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
} satisfies Month;
