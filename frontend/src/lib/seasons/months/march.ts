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
	p,
	perch,
	range,
	strew,
	svg,
	type Month,
} from "../draw.ts";
import { blade, blush, eye, grass, heart } from "../things.ts";

const crocus = (c: string, d: string) =>
	line("M0 0V-10", "#6da35c", 2) +
	blade(-1.5, -8, -13, "#7fb56c", 1.4) +
	blade(1.5, 8, -12, "#7fb56c", 1.4) +
	p("M-2 -14L-4 -22Q0 -20 0 -24Q0 -20 4 -22L2 -14Z", c) +
	p("M0 -8.500C-7 -9 -8 -15 -6.500 -21.500Q-1 -18 0 -8.500Z", c) +
	p("M0 -8.500C7 -9 8 -15 6.500 -21.500Q1 -18 0 -8.500Z", c) +
	p("M0 -8.500C-5 -11 -4.500 -18 0 -23C4.500 -18 5 -11 0 -8.500Z", d) +
	line("M0 -10.500V-18", "#ffffff70", 1);
const daffodil = () =>
	line("M0 1V-16", "#6da35c", 2) +
	blade(-1.5, -6, -13, "#7fb56c") +
	blade(1.5, 7, -15, "#7fb56c") +
	at(
		0,
		-19,
		range(6, (i) =>
			p(
				"M0 0C-4 -3 -3.500 -8 0 -10C3.500 -8 4 -3 0 0Z",
				i % 2 ? "#f7d24a" : "#fbe07a",
				`transform="rotate(${i * 60 + (i % 2)})"`
			)
		) +
			dot(0, 0, 4, "#ee9f2d") +
			range(8, (i) =>
				dot(0, -3.6, 1.3, "#ee9f2d", `transform="rotate(${i * 45})"`)
			) +
			dot(0, 0, 2.6, "#c9761b") +
			dot(0, 0.5, 1.2, "#f9dc5c"),
		0.95
	);
const egg = (c: string, d: string, e: string) =>
	p(
		"M0 0C-7 0 -9 -6 -8 -10C-7 -16 -3 -20 0 -20C3 -20 7 -16 8 -10C9 -6 7 0 0 0Z",
		c
	) +
	p(
		"M-8.200 -8.800L-5.500 -11.300L-2.700 -8.300L0 -11.300L2.700 -8.300L5.500 -11.300L8.200 -8.800L8.200 -6.200L5.500 -8.700L2.700 -5.700L0 -8.700L-2.700 -5.700L-5.500 -8.700L-8.300 -6.200Z",
		d
	) +
	dot(-3.6, -14.3, 1.2, e) +
	dot(0, -15.8, 1.2, e) +
	dot(3.6, -14.3, 1.2, e) +
	dot(-3, -3.2, 1.2, e) +
	dot(0.2, -2.5, 1.2, e) +
	dot(3.4, -3.2, 1.2, e) +
	p(
		"M4 -17.700C6 -15.500 7.600 -12 8 -10C9 -6 7 0 0 0C5 -2 7 -9 4 -17.700Z",
		"#0000001a"
	) +
	line("M-5.300 -14Q-4.500 -16.300 -3 -17.600", "#fffb", 1.3);
const EGGS: [string, string, string][] = [
	["#f7b6c8", "#fff", "#e58aa8"],
	["#a9d5ee", "#fdf0b0", "#fff"],
	["#f8de7e", "#b79ade", "#fff"],
	["#c4aeea", "#fff", "#f8de7e"],
];
const FUR = "#dcc0a2",
	DARK_FUR = "#c6a583",
	PALE_FUR = "#f6e8d8";
/** Sat in the grass, looking right. */
const bunny = () =>
	p(
		"M-16 -4C-20 -3 -22.500 -6 -21 -9C-22 -12 -18 -14.500 -15 -12.500Z",
		"#fff"
	) +
	p("M4 -29C-1 -34 -2.500 -44 1 -47C6 -46 9 -36 8.500 -28Z", DARK_FUR) +
	p(
		"M-13 0C-20 -3 -20 -14 -12 -18.500C-5 -22 4 -20 8 -15C11 -10 11.500 -4 11 0Z",
		FUR
	) +
	p("M9 -14C11.500 -9 11.500 -4 11 0H4C7 -4 7.500 -9 5 -14Z", PALE_FUR) +
	p("M-15 -4C-17 -11 -11 -15 -6 -14C0 -13 2 -7 -1 -2.500Z", "#d2b292") +
	line("M-9 -14.300C-1 -15 3 -8 -1 -2.500", DARK_FUR, 1.1) +
	p(
		"M-15 0C-16.500 -3.500 -12 -4.500 -5 -4C0 -4 1.500 0 -0.500 0Z",
		"#ead2b8"
	) +
	p("M4.500 0C3.500 -3 8 -4 11 -3.500C14 -3 14 0 12.500 0Z", "#ead2b8") +
	`<g class="a-twitch" style="transform-origin:10px -27px">${
		p(
			"M7 -27C5.500 -36 9 -47 13.500 -48.500C18 -46 17.500 -34 13.500 -26Z",
			FUR
		) +
		p(
			"M9.500 -28C8.500 -35 10.500 -43 13.300 -45C15.800 -42 15 -34 12 -28Z",
			"#f2b3bd"
		)
	}</g>` +
	p(
		"M0.500 -20.500C0 -28 6 -31.500 12 -30C18 -28.500 22.500 -23 22.500 -19C22.500 -14 16.500 -11.500 11 -11.500C5 -11.500 1 -14.500 0.500 -20.500Z",
		FUR
	) +
	p(
		"M14.500 -19.500C17 -21.500 21.500 -21 22.500 -19C22.500 -14.500 17.500 -12 14 -13C11.500 -14.500 12.500 -18 14.500 -19.500Z",
		PALE_FUR
	) +
	p(
		"M20.300 -21.300Q23.500 -21.600 23.200 -19.700Q22 -18.300 20.800 -19.500Z",
		"#e58aa8"
	) +
	line("M21.800 -18.500Q21 -16.500 18.800 -16.700", "#a98767", 0.9) +
	`<g class="a-blink">${eye(14, -22.8, 1.8)}</g>` +
	blush(11, -18, 2);

const shamrock = (c = "#5aa564") =>
	line("M0 0Q1 6 4 9", c, 2) +
	[-90, 0, 90]
		.map(
			(a) =>
				`<g transform="rotate(${a}) translate(0 -5.500) scale(.72)">${heart(c, "#4b9356")}</g>`
		)
		.join("");
/** The same bunny, looking over the edge of a card. */
const ears = () =>
	[-1, 1]
		.map((s) => {
			const ear = `<g transform="translate(${s * 4.5} -10) rotate(${s * 9})">${
				p(
					"M-3 1C-5.500 -8 -3.500 -18 0 -20C3.500 -18 5.500 -8 3 1Z",
					FUR
				) +
				p(
					"M-1.500 0C-3 -7 -2 -14.500 0 -16.500C2 -14.500 3 -7 1.500 0Z",
					"#f2b3bd"
				)
			}</g>`;
			return s > 0
				? `<g class="a-twitch" style="transform-origin:4px -10px">${ear}</g>`
				: ear;
		})
		.join("") +
	p("M-11.500 1C-12.500 -8 -7 -13 0 -13C7 -13 12.500 -8 11.500 1Z", FUR) +
	p(
		"M-5.500 1C-5.500 -3 -2.500 -4 0 -4C2.500 -4 5.500 -3 5.500 1Z",
		PALE_FUR
	) +
	`<g class="a-blink">${eye(-5, -5.3, 1.6) + eye(5, -5.3, 1.6)}</g>` +
	p(
		"M-1.500 -3Q0 -4 1.500 -3Q1 -1.200 0 -1.200Q-1 -1.200 -1.500 -3Z",
		"#e58aa8"
	) +
	blush(-7.7, -2) +
	blush(7.7, -2) +
	[-9.5, 9.5]
		.map(
			(x) =>
				box(
					x - 3,
					-2,
					6,
					5,
					PALE_FUR,
					2.5,
					`stroke="${DARK_FUR}" stroke-width=".7"`
				) +
				line(`M${x - 0.8} 1V2.500M${x + 0.9} 1V2.500`, DARK_FUR, 0.6)
		)
		.join("");

export default {
	strip: (w) => {
		// Bands are shapes that share the cloth's edges: strokes would stick out.
		const wash: { pegs: number[]; cloth: (c: string) => string }[] = [
			{
				pegs: [-8, 8],
				cloth: (c) =>
					p(
						"M-10 0L-16 5L-13 9L-9 7V21H9V7L13 9L16 5L10 0Q0 5 -10 0Z",
						c
					) +
					p("M-10 0Q0 5 10 0L11.200 1Q0 7 -11.200 1Z", "#fff9") +
					p(
						"M-16 5L-13 9L-11.930 8.460L-15.080 4.230ZM16 5L13 9L11.930 8.460L15.080 4.230Z",
						"#fff7"
					) +
					line(
						"M-8.700 6.500Q-9.900 4.500 -9.200 2.600M8.700 6.500Q9.900 4.500 9.200 2.600",
						"#0002",
						0.8
					),
			},
			{
				pegs: [0.25],
				cloth: (c) =>
					p(
						"M-3.500 0H4V12Q10 13 9 17Q8 19 3 19H0Q-3.500 19 -3.500 15Z",
						c
					) +
					box(-3.5, 0, 7.5, 3.4, "#fff9") +
					p(
						"M6.970 12.870Q9.700 14.200 9 17Q8.400 18.200 6.360 18.680Q5 15.500 6.970 12.870ZM0 19Q-3.500 19 -3.500 15Q-0.500 15.500 0 19Z",
						"#0000001c"
					),
			},
			{
				pegs: [-6, 6],
				cloth: (c) =>
					p("M-9 0H9L10 22H2L0 8L-2 22H-10Z", c) +
					p("M-9 0H9L9.120 2.600H-9.120Z", "#0000001f") +
					box(-0.45, 2.6, 0.9, 4, "#0000001f") +
					p(
						"M-9.890 19.600H-1.660L-2 22H-10ZM1.660 19.600H9.890L10 22H2Z",
						"#fff7"
					),
			},
			{
				pegs: [-9, 9],
				cloth: (c) =>
					box(-13, 0, 26, 17, c) +
					box(-13, 3.5, 26, 2, "#fff9") +
					box(-13, 11.5, 26, 2, "#fff9"),
			},
		];
		let cord = "M0 2",
			hung = "";
		for (let x = 0, i = 0; x < w; x += 320) {
			cord += `Q${x + 160} 14 ${x + 320} 2`;
			for (let k = 0; k < 6; k++, i++) {
				const s = (k + 0.5) / 6;
				const { pegs, cloth } = wash[(i * 3 + (i >> 2)) % 4]!;
				hung += at(
					x + 320 * s,
					2 + 24 * s * (1 - s),
					cloth(
						["#8fc0dc", "#f3cf6a", "#7dba85", "#f0a28e", "#fffaf0"][
							i % 5
						]!
					) +
						pegs
							.map((x) => box(x - 1, -3, 2, 6, "#b98d5c", 0.5))
							.join(""),
					1,
					// As the line slopes there.
					(0.5 - s) * 8.6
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
			strew(w, 58, 11, (x, i, r) =>
				// Not in the bunny's way.
				Math.abs(x - w * 0.64) < 30
					? ""
					: at(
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
				strew(w, 210, 15, (x, i, r) =>
					Math.abs(x + 45 - w * 0.64) < 44
						? ""
						: at(
								x + 40,
								96,
								egg(...EGGS[i % 4]!),
								0.95,
								r * 24 - 12
							) + at(x + 51, 98, grass("#6da35c", 4))
				) +
				at(
					w * 0.64,
					98,
					at(-24, 0, grass("#7fb56c", 4)) +
						bunny() +
						at(17, 1, grass("#6da35c", 4), 0.8),
					1.1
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
