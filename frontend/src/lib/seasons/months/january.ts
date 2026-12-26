// Quiet snow: caps, drifts and icicles on a few cards, with hats, mittens and cardinals on others, and a fox asleep under the pines.
import {
	anim,
	at,
	box,
	corner,
	dice,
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
import { blush, eye, leaf, pine } from "../things.ts";

const bobbleHat = (c: string, d: string) =>
	p("M-13 0Q-14 -17 0 -18Q14 -17 13 0Z", c) +
	p("M3 -17.8Q14 -16 13 0H7Q9 -12 3 -17.8Z", "#0000001a") +
	line("M-11.500 -7L-7 -11L-2.500 -7L2 -11L6.500 -7L11 -11", "#fff", 1.6) +
	line(
		"M-7 -14.500H-6.900M-2.500 -14.500H-2.400M2 -14.500H2.100",
		"#fff",
		1.6
	) +
	box(-15, -4, 30, 7, d, 3.2) +
	line(
		"M-10 -2.500V1.500M-5 -2.500V1.500M0 -2.500V1.500M5 -2.500V1.500M10 -2.500V1.500",
		"#0003",
		1
	) +
	p(
		"M-4.500 -19Q-6 -22 -3.500 -23.500Q-2.500 -26 0 -25.300Q2.800 -26 3.700 -23.500Q6 -22 4.700 -19.500Q4.500 -16.800 1.800 -16.900Q0 -15.300 -1.800 -16.700Q-4.500 -16.500 -4.500 -19Z",
		"#fff",
		'stroke="#cbd9e6" stroke-width=".8"'
	);
const cardinal = () =>
	line("M-2 -1.500L-2.500 1M2 -1.500V1", "#7a5a45", 1.2) +
	p("M-8 -9L-20 -3.500Q-21.500 -1.500 -19 -1L-6 -3Z", "#a92f2a") +
	p(
		"M5 -26C5 -22 1 -20 0 -15C-6 -14 -10 -10 -9.500 -6C-9 -1.500 -3 0 2 -1C8 -2 12 -7 11.500 -13C15 -17 11 -22 5 -26Z",
		"#d94a42"
	) +
	p(
		"M11.500 -11C11 -5 7 -1.700 2 -1C-1 -0.500 -3 -0.800 -5 -1.500C2 -3 7 -7 8 -12Z",
		"#ea7466"
	) +
	p(
		"M-10 -6C-8 -12 0 -13 3 -9C2 -4.500 -4 -3 -9 -3.500L-13 -3Q-11.500 -4.500 -10 -6Z",
		"#b8362f"
	) +
	line(
		"M-6 -6.500Q-3 -5.500 -1 -7M-3.500 -9Q-1 -8 1 -9.500",
		"#8f2723",
		0.8
	) +
	p(
		"M7.500 -19Q11 -20 13 -18L13 -13.500Q9.500 -11.500 7.500 -14Z",
		"#3a302d"
	) +
	p("M12 -18.500Q17 -17.500 18 -15Q15 -13.500 12 -13.800Z", "#f3ab45") +
	line("M12.500 -15.800L17.500 -15.200", "#c97a26", 0.7) +
	dot(8, -17.6, 1.5, "#fff") +
	dot(8.3, -17.5, 1, "#2f2620");
const mittens = () =>
	line("M-14 0Q0 9 14 0", "#b9524a", 1.3) +
	(
		[
			[-14, -8, 1],
			[14, 10, -1],
		] as const
	)
		.map(([x, a, side]) =>
			at(
				x,
				0,
				`<g transform="scale(${side} 1)">${
					p("M4 8Q8 5 10 8Q11.500 11.500 5 15Z", "#c95a43") +
					p(
						"M-5.500 4H5.500V14Q5.500 20 0 20Q-5.500 20 -5.500 14Z",
						"#dd7056"
					) +
					p(
						"M2.500 4H5.500V14Q5.500 20 0 20Q3 18 2.500 14Z",
						"#0000001a"
					) +
					p(
						"M0 15.500C-3 13.300 -2.700 10.700 -1.400 10.700C-0.500 10.700 0 11.300 0 11.900C0 11.300 0.500 10.700 1.400 10.700C2.700 10.700 3 13.300 0 15.500Z",
						"#fff"
					) +
					box(
						-6.5,
						-0.5,
						13,
						5.5,
						"#fff",
						2.5,
						'stroke="#cbd9e6" stroke-width=".7"'
					) +
					line("M-3 1V3.500M0 1V3.500M3 1V3.500", "#cbd9e6", 0.8)
				}</g>`,
				0.95,
				a
			)
		)
		.join("");
const icicles = () =>
	(
		[
			[0, 13],
			[8, 22],
			[16, 10],
			[25, 17],
		] as const
	)
		.map(
			([x, h]) =>
				p(
					`M${x - 4.5} 0H${x + 4.5}C${x + 2.5} ${h * 0.35} ${x + 1.6} ${h * 0.7} ${x} ${h}C${x - 1.6} ${h * 0.7} ${x - 2.5} ${h * 0.35} ${x - 4.5} 0Z`,
					"#b9dcf3",
					'stroke="#94bfde" stroke-width=".6"'
				) +
				line(
					`M${x - 1.6} 2Q${x - 1} ${h * 0.35} ${x - 0.5} ${h * 0.6}`,
					"#fff",
					1.1
				)
		)
		.join("");
/** Snow blown into a card's top left corner. */
const bank = () =>
	p(
		"M-2 30C-3 8 4 -4 20 -5Q44 -7 70 -2Q52 0 40 6Q26 7 20 15Q8 17 -2 30Z",
		"var(--snow)",
		'stroke="var(--snow-edge)" stroke-width="1"'
	);

/** Snow lying along a card's top edge. */
const snowCap = (w: number, place: number) => {
	const roll = dice((place + 1) * 971 + 3);
	let d = `M-1.500 13C-3 2 5 -5 18 -5Q${w * 0.3} ${-8 - roll() * 2} ${w * 0.5} -5T${w - 18} -5C${w - 5} -5 ${w + 3} 2 ${w + 1.5} 13`;
	let x = w + 1.5;
	while (x > 14) {
		const step = Math.min(x + 1.5, 16 + roll() * 26);
		const next = x - step < 12 ? -1.5 : x - step;
		d += `Q${(x + next) / 2} ${7 + roll() * 9} ${next} ${next < 0 ? 13 : 3 + roll() * 3}`;
		x = next;
	}
	return svg(
		w,
		20,
		p(d + "Z", "var(--snow)", 'stroke="var(--snow-edge)" stroke-width="1"')
	);
};

export default {
	strip: (w) => {
		const roll = dice(41);
		let lip = "M0 -2V7",
			ice = "";
		for (let x = 0; x < w;) {
			const step = 46 + roll() * 60;
			lip += `Q${x + step / 2} ${11 + roll() * 7} ${x + step} 7`;
			if (roll() < 0.55)
				for (let k = 0; k < 3; k++) {
					const h = [9, 17, 7][k]! * (0.75 + roll() * 0.5),
						cx = x + step / 2 + (k - 1) * 7;
					ice += p(
						`M${cx - 3} 8Q${cx - 1.5} ${10 + h * 0.6} ${cx} ${11 + h}Q${cx + 1.5} ${10 + h * 0.6} ${cx + 3} 8Z`,
						"url(#ice)"
					);
				}
			x += step;
		}
		return svg(
			w,
			60,
			`<defs><linearGradient id="ice" x2="0" y2="1"><stop stop-color="#a9cdea"/><stop offset="1" stop-color="#d9ecfa" stop-opacity=".55"/></linearGradient></defs>` +
				ice +
				p(
					lip + "V-2Z",
					"var(--snow)",
					'stroke="var(--snow-edge)" stroke-width=".8"'
				)
		);
	},
	symbol: () =>
		svg(
			84,
			84,
			line(
				"M24 57L8 46M13 49.500L10 55M13 49.500L12 43M60 57L75 46M70 49.500L75 54M70 49.500L70 43",
				"#7a5a45",
				2.2
			) +
				dot(42, 62, 20, "#fff", 'stroke="#c4d6e8"') +
				p(
					"M57.300 49.100A20 20 0 0 1 29.100 77.300A24 24 0 0 0 57.300 49.100Z",
					"#cbdaea"
				) +
				dot(42, 62, 20, "none", 'stroke="#bdd1e5"') +
				dot(42, 61, 1.9, "#3a3634") +
				dot(42, 69, 1.9, "#3a3634") +
				dot(41.4, 60.4, 0.6, "#fff9") +
				dot(41.4, 68.4, 0.6, "#fff9") +
				`<g class="a-tilt" style="transform-origin:42px 45px">${
					dot(42, 32, 14, "#fff", 'stroke="#c4d6e8"') +
					p(
						"M52.700 23A14 14 0 0 1 33 41.900A17 17 0 0 0 52.700 23Z",
						"#cbdaea"
					) +
					dot(42, 32, 14, "none", 'stroke="#bdd1e5"') +
					blush(33.5, 34.5, 2.4) +
					blush(51, 37.6, 1.9) +
					`<g class="a-blink">${eye(37, 28.5, 1.9) + eye(47, 28.5, 1.9)}</g>` +
					line("M36 38Q41 42 47 38.500", "#3a3634", 1.3) +
					p(
						"M42 31Q50 31.500 57 35Q49 36 42 35.500Q39.500 33 42 31Z",
						"#ef8f3c"
					) +
					line("M46 32V33.500M50 33.200V34.500", "#c96c22", 0.8) +
					p("M31 19L32.500 6Q42 3.500 51.500 6L53 19Z", "#3b4256") +
					p("M47 4.900L51.500 6L53 19H48Z", "#2d3344") +
					p("M31.600 14H52.400L53 19H31Z", "#d94a42") +
					oval(42, 19.5, 17, 2.8, "#3b4256") +
					at(48, 15.5, leaf("#5f9a62"), 0.35, -60) +
					at(48, 15.5, leaf("#5f9a62"), 0.35, 50) +
					dot(48, 16, 1.4, "#f3cf6a")
				}</g>` +
				p("M47 47L45 62L53 63.500L54 47Z", "#3f70b3") +
				line(
					"M45.600 58.500L53.400 60M46 62.500V65.500M49 63V66M52 63.500V66.500",
					"#dbe7f7",
					1.3
				) +
				p(
					"M28 41Q42 50 56 41L57.500 46.500Q42 56 26.500 46.500Z",
					"#4b7fc4"
				) +
				line(
					"M33.500 44.300L32 49.700M42 46.200V51.600M50.500 44.300L52 49.700",
					"#dbe7f7",
					1.6
				)
		),
	footer: (w) =>
		ground(
			w,
			16,
			"var(--snow)",
			strew(w, 74, 5, (x, i, r) =>
				i % 4 === 2
					? at(
							x,
							98,
							line(
								"M0 2V-34M0 -12L-11 -24M0 -17L10 -29M0 -26L-6 -35M-7 -20L-13 -20M6 -25L12 -24",
								"#8d7a70",
								2.2
							) +
								line(
									"M-10 -25L-4 -18M9 -30L3 -23",
									"var(--snow)",
									1.5
								),
							0.9 + r * 0.5
						)
					: at(
							x,
							99,
							pine(i % 2 ? "#5f8f86" : "#79a69b", true),
							0.75 + r * 0.7
						)
			) +
				at(
					w * 0.5,
					91,
					oval(
						0,
						1,
						36,
						4.5,
						"var(--snow)",
						'stroke="var(--snow-edge)" stroke-width=".8"'
					) +
						`<g class="a-breathe">${p("M-17 0C-20 -15 -4 -20 7 -16C19 -12 22 -4 17 0Z", "#dc7f43")}</g>` +
						p(
							"M18 0C28 -1 27 -12 17 -11.500C8 -11 3 -6 -5 -5.500C-13 -5 -13 0 -8 0Z",
							"#c4672f"
						) +
						p(
							"M1 -6.500C-2 -5.700 -3 -5.600 -5 -5.500C-13 -5 -13 0 -8 0H1Q3 -1.500 0.500 -2.500Q3 -4.500 1 -6.500Z",
							"#fff4e8"
						) +
						line(
							"M8 -5.500Q14 -8.500 20 -6.500M11 -2.500Q16 -4 21 -3",
							"#a9552a",
							0.9
						) +
						p(
							"M-14 -10Q-14 -16 -11 -19Q-6.500 -16 -6 -10ZM-22 -8Q-24 -14 -22 -18Q-17 -16 -15 -11Z",
							"#a9552a"
						) +
						p(
							"M-12 -11Q-12 -14 -10.500 -16Q-8.500 -14 -8.500 -11Z",
							"#f2c3a4"
						) +
						p(
							"M-28 -1C-26 -9 -20 -13 -14 -12C-7 -11 -5 -4 -9 0H-24Z",
							"#e8915a"
						) +
						p(
							"M-28 -1C-24 -5 -20 -5 -17 -2L-18 0H-25Z",
							"#fff4e8"
						) +
						dot(-28, -1.5, 1.6, "#3a2c25") +
						blush(-14.5, -3.5, 1.9) +
						line(
							"M-20.500 -6.500Q-18.500 -4.700 -16 -6.500",
							"#3a2c25",
							1.1
						),
					1.2
				)
		),
	cards: {
		5: perch(70, anim("peep", cardinal())),
		7: corner(
			"left:9px;top:3px",
			at(0, 0, bobbleHat("#4b7fc4", "#3f70b3"), 1, -24)
		),
		9: corner("right:44px;top:-1px", mittens()),
		13: corner("left:-1px;top:-1px", bank()),
		17: corner("right:52px;bottom:0", icicles()),
		3: perch(
			28,
			`<g transform="scale(-1 1)">${anim("peep", cardinal(), 3)}</g>`
		),
		10: corner("right:52px;bottom:0", icicles()),
		18: corner(
			"left:9px;top:3px",
			at(0, 0, bobbleHat("#d9694f", "#b9524a"), 1, -20)
		),
	},
	caps: { places: [1, 15], draw: snowCap },
	particles: (dark) => ({
		kind: "drift",
		n: 46,
		speed: 26,
		sway: 26,
		sprites: [1.6, 2.3, 3].map((r) =>
			svg(8, 8, dot(4, 4, r, dark ? "#a9bfd8" : "#a3c0de"))
		),
	}),
} satisfies Month;
